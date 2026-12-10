const fs = require('fs');
const path = require('path');

function createReelsController(reelsService, reelsMediaService) {
  return {
    getFeed: async (req, res, next) => {
      try {
        const data = await reelsService.getFeed({
          visitorId: req.query.visitorId,
          userId: req.auth?.user?.id || null,
          focusReelId: req.query.focusReelId || null,
          limit: req.query.limit,
          offset: req.query.offset,
        });
        res.json({ status: 'success', data });
      } catch (err) {
        next(err);
      }
    },

    recordInteraction: async (req, res, next) => {
      try {
        const data = await reelsService.recordInteraction(req.params.id, {
          visitorId: req.body.visitorId,
          userId: req.auth?.user?.id || null,
          action: req.body.action,
          watchSeconds: req.body.watchSeconds,
        });
        res.json({ status: 'success', data });
      } catch (err) {
        next(err);
      }
    },

    recordInteractionsBatch: async (req, res, next) => {
      try {
        const data = await reelsService.recordInteractionsBatch({
          visitorId: req.body.visitorId,
          userId: req.auth?.user?.id || null,
          events: req.body.events || [],
          focusReelId: req.body.focusReelId || null,
        });
        res.json({ status: 'success', data });
      } catch (err) {
        next(err);
      }
    },

    buildTripPlan: async (req, res, next) => {
      try {
        const plan = await reelsService.buildTripPlanFromReel(req.params.id, {
          visitorId: req.body.visitorId,
          userId: req.auth?.user?.id || null,
          days: req.body.days,
        });
        res.json({
          status: 'success',
          message: 'تم بناء خطة الرحلة الكاملة باستخدام متجهات TF-IDF Cosine Similarity بنجاح.',
          data: { plan },
        });
      } catch (err) {
        next(err);
      }
    },

    createReel: async (req, res, next) => {
      try {
        const reel = await reelsService.createReel(req.body, req.auth?.user || null);
        res.status(201).json({
          status: 'success',
          message: 'تم نشر الريل السياحي وفهرسته تلقائياً في محرك الترشيح TF-IDF بنجاح!',
          data: { reel },
        });
      } catch (err) {
        next(err);
      }
    },

    // =========================================================================
    // Local Video Lifecycle Pipeline (Stages 1 - 6)
    // =========================================================================
    createUploadSession: async (req, res, next) => {
      try {
        const session = await reelsMediaService.createUploadSession({
          filename: req.body?.filename,
          mimeType: req.body?.mimeType,
          fileSize: req.body?.fileSize,
          providerId: req.body?.providerId || req.auth?.user?.providerId || null,
        });
        res.status(201).json({ status: 'success', data: session });
      } catch (err) {
        next(err);
      }
    },

    handleDirectUpload: async (req, res, next) => {
      try {
        const result = await reelsMediaService.handleDirectUpload(req, req.params.assetId, {
          expires: req.query.expires,
          token: req.query.token,
        });
        res.status(202).json({ status: 'success', data: result });
      } catch (err) {
        next(err);
      }
    },

    handleWebhook: async (req, res, next) => {
      try {
        const sig = req.get('X-Travora-Webhook-Signature');
        const asset = await reelsMediaService.handleWebhook(req.body, sig);
        res.json({ status: 'success', data: { asset } });
      } catch (err) {
        next(err);
      }
    },

    getAssetStatus: async (req, res, next) => {
      try {
        const asset = await reelsMediaService.getAssetStatus(req.params.assetId);
        res.json({ status: 'success', data: { asset } });
      } catch (err) {
        next(err);
      }
    },

    serveHlsFile: (req, res, next) => {
      try {
        const { assetId, quality, file } = req.params;
        const subPath = quality ? `${quality}/${file}` : file || 'master.m3u8';
        const filePath = reelsMediaService.resolveHlsFilePath(assetId, subPath);
        const ext = path.extname(filePath).toLowerCase();

        if (ext === '.m3u8') {
          res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
          res.setHeader('Cache-Control', 'no-cache');
        } else if (ext === '.ts') {
          res.setHeader('Content-Type', 'video/mp2t');
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (ext === '.jpg' || ext === '.jpeg') {
          res.setHeader('Content-Type', 'image/jpeg');
          res.setHeader('Cache-Control', 'public, max-age=86400');
        }

        res.sendFile(filePath);
      } catch (err) {
        next(err);
      }
    },

    streamRawWithRange: async (req, res, next) => {
      try {
        const { raw_path: filePath, mime_type: mimeType } =
          await reelsMediaService.getRawFilePathForStream(req.params.assetId);
        const stat = fs.statSync(filePath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
          const parts = range.replace(/bytes=/, '').split('-');
          const start = parseInt(parts[0], 10);
          const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 2 * 1024 * 1024, fileSize - 1);
          const chunkSize = end - start + 1;

          res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunkSize,
            'Content-Type': mimeType || 'video/mp4',
          });
          fs.createReadStream(filePath, { start, end }).pipe(res);
        } else {
          res.writeHead(200, {
            'Content-Length': fileSize,
            'Accept-Ranges': 'bytes',
            'Content-Type': mimeType || 'video/mp4',
          });
          fs.createReadStream(filePath).pipe(res);
        }
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = createReelsController;
