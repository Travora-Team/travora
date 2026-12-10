const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const ffmpegPath = require('ffmpeg-static');
const ApiError = require('../../shared/utils/ApiError');

const STORAGE_ROOT = path.resolve(__dirname, '../../../storage/reels');
const RAW_DIR = path.join(STORAGE_ROOT, 'raw');
const HLS_DIR = path.join(STORAGE_ROOT, 'hls');
const MAX_UPLOAD_BYTES = 150 * 1024 * 1024; // 150 MB local limit

const RENDITIONS = [
  { name: '360p', height: 360, videoBitrate: '800k', maxrate: '856k', bufsize: '1200k', audioBitrate: '96k', bandwidth: 900000, resolution: '640x360' },
  { name: '480p', height: 480, videoBitrate: '1400k', maxrate: '1498k', bufsize: '2100k', audioBitrate: '128k', bandwidth: 1550000, resolution: '854x480' },
  { name: '720p', height: 720, videoBitrate: '2800k', maxrate: '2996k', bufsize: '4200k', audioBitrate: '128k', bandwidth: 2950000, resolution: '1280x720' },
];

function ensureDirs() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.mkdirSync(HLS_DIR, { recursive: true });
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const bin = ffmpegPath || 'ffmpeg';
    const proc = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    proc.on('error', (err) => reject(err));
    proc.on('close', (code) => {
      if (code === 0) resolve(stderr);
      else reject(new Error(`FFmpeg exited with code ${code}: ${stderr.slice(-400)}`));
    });
  });
}

function parseDurationFromFfmpegLog(logText) {
  const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(logText || '');
  if (!m) return 18;
  const seconds = Math.round(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  return Math.max(3, Math.min(300, seconds || 18));
}

function createReelsMediaService(pool, config = {}) {
  const secret = String(config.sessionSecret || process.env.SESSION_SECRET || 'travora-local-media-secret');
  let schemaReady = false;

  async function ensureMediaSchema() {
    if (schemaReady) return;
    ensureDirs();

    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.reel_media_assets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        reel_id UUID NULL,
        provider_id UUID NULL,
        original_filename TEXT NOT NULL DEFAULT 'video.mp4',
        mime_type TEXT NOT NULL DEFAULT 'video/mp4',
        file_size_bytes BIGINT NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'awaiting_upload',
        progress_percent INT NOT NULL DEFAULT 0,
        raw_path TEXT NULL,
        hls_master_url TEXT NULL,
        stream_fallback_url TEXT NULL,
        thumbnail_url TEXT NULL,
        duration_seconds INT NOT NULL DEFAULT 18,
        qualities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        error_message TEXT NULL,
        upload_expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '15 minutes'),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await pool.query(`
      ALTER TABLE travora.travel_reels
      ADD COLUMN IF NOT EXISTS asset_id UUID NULL,
      ADD COLUMN IF NOT EXISTS hls_url TEXT NULL,
      ADD COLUMN IF NOT EXISTS thumbnail_url TEXT NULL,
      ADD COLUMN IF NOT EXISTS processing_status TEXT NOT NULL DEFAULT 'ready',
      ADD COLUMN IF NOT EXISTS qualities_json JSONB NOT NULL DEFAULT '[]'::jsonb
    `);

    schemaReady = true;
  }

  function signUploadToken(assetId, expiresEpoch) {
    return crypto
      .createHmac('sha256', secret)
      .update(`upload:${assetId}:${expiresEpoch}`)
      .digest('hex');
  }

  function signWebhookPayload(payloadObj) {
    return crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payloadObj))
      .digest('hex');
  }

  function verifyUploadToken(assetId, expiresEpoch, token) {
    if (!token || !expiresEpoch) return false;
    if (Date.now() > Number(expiresEpoch)) return false;
    const expected = signUploadToken(assetId, expiresEpoch);
    if (expected.length !== String(token).length) return false;
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(token)));
  }

  // Stage 1: Request Temporary Signed Upload URL
  async function createUploadSession({ filename = 'reel.mp4', mimeType = 'video/mp4', fileSize = 0, providerId = null } = {}) {
    await ensureMediaSchema();

    if (Number(fileSize) > MAX_UPLOAD_BYTES) {
      throw new ApiError(413, 'FILE_TOO_LARGE', 'الحد الأقصى لحجم فيديو الريل هو 150 ميجابايت.');
    }

    const expiresEpoch = Date.now() + 15 * 60 * 1000;
    const res = await pool.query(
      `INSERT INTO travora.reel_media_assets
         (provider_id, original_filename, mime_type, file_size_bytes, status, progress_percent, upload_expires_at)
       VALUES ($1, $2, $3, $4, 'awaiting_upload', 0, to_timestamp($5 / 1000.0))
       RETURNING *`,
      [providerId || null, String(filename).slice(0, 180), String(mimeType).slice(0, 80), Number(fileSize) || 0, expiresEpoch]
    );

    const asset = res.rows[0];
    const token = signUploadToken(asset.id, expiresEpoch);
    const uploadUrl = `/api/reels/media/upload/${asset.id}?expires=${expiresEpoch}&token=${token}`;

    return {
      assetId: asset.id,
      uploadUrl,
      expiresAt: new Date(expiresEpoch).toISOString(),
      maxBytes: MAX_UPLOAD_BYTES,
      status: asset.status,
    };
  }

  // Stage 4: Local Webhook Handler (verifies HMAC signature & updates DB)
  async function handleWebhook(payload, signatureHeader) {
    await ensureMediaSchema();
    const expectedSig = signWebhookPayload(payload);
    if (!signatureHeader || expectedSig.length !== String(signatureHeader).length ||
        !crypto.timingSafeEqual(Buffer.from(expectedSig), Buffer.from(String(signatureHeader)))) {
      throw new ApiError(401, 'INVALID_WEBHOOK_SIGNATURE', 'توقيع Webhook غير صالح.');
    }

    const {
      assetId,
      status,
      hlsMasterUrl = null,
      streamFallbackUrl = null,
      thumbnailUrl = null,
      durationSeconds = 18,
      qualities = [],
      errorMessage = null,
    } = payload;

    const assetRes = await pool.query(
      `UPDATE travora.reel_media_assets
       SET status = $2,
           progress_percent = CASE WHEN $2 = 'ready' THEN 100 ELSE progress_percent END,
           hls_master_url = COALESCE($3, hls_master_url),
           stream_fallback_url = COALESCE($4, stream_fallback_url),
           thumbnail_url = COALESCE($5, thumbnail_url),
           duration_seconds = COALESCE($6, duration_seconds),
           qualities_json = $7::jsonb,
           error_message = $8,
           updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [
        assetId,
        status,
        hlsMasterUrl,
        streamFallbackUrl,
        thumbnailUrl,
        durationSeconds,
        JSON.stringify(qualities),
        errorMessage,
      ]
    );

    const updatedAsset = assetRes.rows[0];
    if (updatedAsset) {
      await pool.query(
        `UPDATE travora.travel_reels
         SET hls_url = COALESCE($2, hls_url),
             video_url = COALESCE($3, video_url),
             thumbnail_url = COALESCE($4, thumbnail_url),
             duration_seconds = COALESCE($5, duration_seconds),
             qualities_json = $6::jsonb,
             processing_status = $7
         WHERE asset_id = $1`,
        [
          assetId,
          hlsMasterUrl,
          streamFallbackUrl,
          thumbnailUrl,
          durationSeconds,
          JSON.stringify(qualities),
          status,
        ]
      );
    }

    return updatedAsset;
  }

  // Stage 3: Local Background Transcoding Worker (FFmpeg H.264 -> Multi-Bitrate HLS 360p/480p/720p)
  async function transcodeToHlsWorker(assetId, rawFilePath) {
    const outDir = path.join(HLS_DIR, assetId);
    fs.mkdirSync(outDir, { recursive: true });
    const streamFallbackUrl = `/api/reels/media/stream/${assetId}`;

    try {
      await pool.query(
        `UPDATE travora.reel_media_assets SET status = 'processing', progress_percent = 15, updated_at = now() WHERE id = $1`,
        [assetId]
      );

      // 1. Extract poster thumbnail + probe duration from FFmpeg stderr
      const thumbPath = path.join(outDir, 'thumb.jpg');
      let durationSeconds = 18;
      try {
        const thumbLog = await runFfmpeg([
          '-y',
          '-i', rawFilePath,
          '-ss', '00:00:01',
          '-vframes', '1',
          '-vf', 'scale=720:-2',
          '-q:v', '3',
          thumbPath,
        ]);
        durationSeconds = parseDurationFromFfmpegLog(thumbLog);
      } catch {
        // Retry thumbnail at 0s for very short clips (< 1s)
        try {
          const fallbackLog = await runFfmpeg([
            '-y',
            '-i', rawFilePath,
            '-vframes', '1',
            '-vf', 'scale=720:-2',
            thumbPath,
          ]);
          durationSeconds = parseDurationFromFfmpegLog(fallbackLog);
        } catch {
          // ignore if video has no decodable frame
        }
      }

      const thumbnailUrl = fs.existsSync(thumbPath)
        ? `/api/reels/media/hls/${assetId}/thumb.jpg`
        : null;

      // 2. Transcode each adaptive quality rendition (360p, 480p, 720p) with H.264 + HLS 4s chunks
      const readyQualities = [];
      const masterLines = ['#EXTM3U', '#EXT-X-VERSION:3'];

      for (let i = 0; i < RENDITIONS.length; i += 1) {
        const r = RENDITIONS[i];
        const rDir = path.join(outDir, r.name);
        fs.mkdirSync(rDir, { recursive: true });
        const playlistPath = path.join(rDir, 'index.m3u8');
        const segmentPattern = path.join(rDir, 'seg_%03d.ts');

        await runFfmpeg([
          '-y',
          '-i', rawFilePath,
          '-vf', `scale=-2:${r.height}`,
          '-c:v', 'libx264',
          '-preset', 'veryfast',
          '-profile:v', 'main',
          '-pix_fmt', 'yuv420p',
          '-b:v', r.videoBitrate,
          '-maxrate', r.maxrate,
          '-bufsize', r.bufsize,
          '-g', '48',
          '-sc_threshold', '0',
          '-c:a', 'aac',
          '-b:a', r.audioBitrate,
          '-ac', '2',
          '-hls_time', '4',
          '-hls_playlist_type', 'vod',
          '-hls_segment_filename', segmentPattern,
          playlistPath,
        ]);

        readyQualities.push(r.name);
        masterLines.push(`#EXT-X-STREAM-INF:BANDWIDTH=${r.bandwidth},RESOLUTION=${r.resolution}`);
        masterLines.push(`${r.name}/index.m3u8`);

        const progress = 30 + Math.round(((i + 1) / RENDITIONS.length) * 60);
        await pool.query(
          `UPDATE travora.reel_media_assets SET progress_percent = $2, updated_at = now() WHERE id = $1`,
          [assetId, progress]
        );
      }

      // 3. Write Master HLS Playlist
      const masterPath = path.join(outDir, 'master.m3u8');
      fs.writeFileSync(masterPath, `${masterLines.join('\n')}\n`, 'utf8');
      const hlsMasterUrl = `/api/reels/media/hls/${assetId}/master.m3u8`;

      // 4. Fire Signed Local Webhook to confirm readiness in PostgreSQL
      const webhookPayload = {
        assetId,
        status: 'ready',
        hlsMasterUrl,
        streamFallbackUrl,
        thumbnailUrl,
        durationSeconds,
        qualities: readyQualities,
      };
      const sig = signWebhookPayload(webhookPayload);
      await handleWebhook(webhookPayload, sig);
    } catch (err) {
      // Even if FFmpeg fails on an exotic codec, mark ready with direct HTTP 206 Range fallback
      const fallbackPayload = {
        assetId,
        status: fs.existsSync(rawFilePath) ? 'ready' : 'failed',
        hlsMasterUrl: null,
        streamFallbackUrl: fs.existsSync(rawFilePath) ? streamFallbackUrl : null,
        thumbnailUrl: null,
        durationSeconds: 18,
        qualities: fs.existsSync(rawFilePath) ? ['original'] : [],
        errorMessage: err.message,
      };
      const sig = signWebhookPayload(fallbackPayload);
      await handleWebhook(fallbackPayload, sig).catch(() => {});
    }
  }

  // Stage 2: Direct Streaming Upload to Local Storage
  async function handleDirectUpload(req, assetId, { expires, token }) {
    await ensureMediaSchema();

    if (!verifyUploadToken(assetId, expires, token)) {
      throw new ApiError(403, 'INVALID_UPLOAD_TOKEN', 'رابط الرفع المؤقت غير صالح أو منتهي الصلاحية.');
    }

    const assetRes = await pool.query(`SELECT * FROM travora.reel_media_assets WHERE id = $1 LIMIT 1`, [assetId]);
    const asset = assetRes.rows[0];
    if (!asset) {
      throw new ApiError(404, 'ASSET_NOT_FOUND', 'جلسة الرفع غير موجودة.');
    }

    const ext = path.extname(asset.original_filename || '.mp4').toLowerCase() || '.mp4';
    const safeExt = ['.mp4', '.mov', '.webm', '.m4v'].includes(ext) ? ext : '.mp4';
    const rawFilePath = path.join(RAW_DIR, `${assetId}${safeExt}`);

    await pool.query(
      `UPDATE travora.reel_media_assets SET status = 'uploading', progress_percent = 5, raw_path = $2, updated_at = now() WHERE id = $1`,
      [assetId, rawFilePath]
    );

    let receivedBytes = 0;
    await new Promise((resolve, reject) => {
      const writeStream = fs.createWriteStream(rawFilePath);
      req.on('data', (chunk) => {
        receivedBytes += chunk.length;
        if (receivedBytes > MAX_UPLOAD_BYTES) {
          req.destroy();
          writeStream.destroy();
          fs.rmSync(rawFilePath, { force: true });
          reject(new ApiError(413, 'FILE_TOO_LARGE', 'تجاوز الملف الحد الأقصى 150 ميجابايت.'));
        }
      });
      req.on('error', (err) => {
        writeStream.destroy();
        reject(err);
      });
      writeStream.on('error', (err) => reject(err));
      writeStream.on('finish', () => resolve());
      req.pipe(writeStream);
    });

    if (receivedBytes === 0) {
      fs.rmSync(rawFilePath, { force: true });
      throw new ApiError(400, 'EMPTY_UPLOAD', 'لم يتم استقبال أي بيانات فيديو.');
    }

    await pool.query(
      `UPDATE travora.reel_media_assets
       SET status = 'processing', file_size_bytes = $2, progress_percent = 10,
           stream_fallback_url = $3, updated_at = now()
       WHERE id = $1`,
      [assetId, receivedBytes, `/api/reels/media/stream/${assetId}`]
    );

    // Kick off Stage 3 local FFmpeg HLS transcoding worker asynchronously
    setImmediate(() => {
      transcodeToHlsWorker(assetId, rawFilePath);
    });

    return {
      assetId,
      status: 'processing',
      bytesReceived: receivedBytes,
      message: 'تم رفع الفيديو بنجاح وجارٍ الآن ضغطه وتحويله لبث HLS متعدد الجودات (360p / 480p / 720p).',
    };
  }

  async function getAssetStatus(assetId) {
    await ensureMediaSchema();
    const res = await pool.query(`SELECT * FROM travora.reel_media_assets WHERE id = $1 LIMIT 1`, [assetId]);
    if (!res.rows[0]) throw new ApiError(404, 'ASSET_NOT_FOUND', 'ملف الفيديو غير موجود.');
    return res.rows[0];
  }

  // Stage 6A: Serve HLS Playlists (.m3u8), Chunks (.ts), and Thumbnail (.jpg)
  function resolveHlsFilePath(assetId, subPath) {
    if (!/^[0-9a-f-]{36}$/i.test(assetId)) {
      throw new ApiError(400, 'INVALID_ASSET_ID', 'معرف الفيديو غير صالح.');
    }
    const baseDir = path.resolve(HLS_DIR, assetId);
    const targetPath = path.resolve(baseDir, subPath);
    if (!targetPath.startsWith(baseDir + path.sep)) {
      throw new ApiError(403, 'FORBIDDEN_PATH', 'مسار غير مصرح به.');
    }
    if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
      throw new ApiError(404, 'MEDIA_NOT_FOUND', 'ملف البث غير موجود.');
    }
    return targetPath;
  }

  // Stage 6B: HTTP 206 Partial Content Byte-Range Streaming Fallback
  async function getRawFilePathForStream(assetId) {
    await ensureMediaSchema();
    const res = await pool.query(`SELECT raw_path, mime_type FROM travora.reel_media_assets WHERE id = $1 LIMIT 1`, [assetId]);
    const row = res.rows[0];
    if (!row?.raw_path || !fs.existsSync(row.raw_path)) {
      throw new ApiError(404, 'VIDEO_NOT_FOUND', 'ملف الفيديو غير متاح.');
    }
    return row;
  }

  return {
    ensureMediaSchema,
    createUploadSession,
    handleDirectUpload,
    handleWebhook,
    getAssetStatus,
    resolveHlsFilePath,
    getRawFilePathForStream,
  };
}

module.exports = createReelsMediaService;
