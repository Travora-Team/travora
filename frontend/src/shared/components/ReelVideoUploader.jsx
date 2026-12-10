import { useEffect, useRef, useState } from 'react';
import { reelsApi } from '../../pages/Reels/api/reelsApi';

export function ReelVideoUploader({ isAr = true, providerId = null, onAssetReady }) {
  const [stage, setStage] = useState('idle'); // idle | session | uploading | processing | ready | error
  const [uploadPct, setUploadPct] = useState(0);
  const [processPct, setProcessPct] = useState(0);
  const [asset, setAsset] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [fileName, setFileName] = useState('');
  const pollRef = useRef(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (pollRef.current) window.clearInterval(pollRef.current);

    setErrorMsg('');
    setFileName(file.name);
    setUploadPct(0);
    setProcessPct(0);
    setAsset(null);

    try {
      setStage('session');
      const session = await reelsApi.createUploadSession({
        filename: file.name,
        mimeType: file.type || 'video/mp4',
        fileSize: file.size,
        providerId,
      });

      setStage('uploading');
      await reelsApi.uploadVideoDirect(session.uploadUrl, file, (pct) => setUploadPct(pct));
      setUploadPct(100);

      setStage('processing');
      setProcessPct(15);

      pollRef.current = window.setInterval(async () => {
        try {
          const current = await reelsApi.getAssetStatus(session.assetId);
          setProcessPct(current.progress_percent || 25);
          if (current.status === 'ready') {
            window.clearInterval(pollRef.current);
            pollRef.current = null;
            setAsset(current);
            setProcessPct(100);
            setStage('ready');
            onAssetReady?.(current);
          } else if (current.status === 'failed') {
            window.clearInterval(pollRef.current);
            pollRef.current = null;
            setStage('error');
            setErrorMsg(current.error_message || (isAr ? 'تعذر تجهيز الفيديو، يرجى المحاولة مرة أخرى.' : 'Video processing failed.'));
          }
        } catch {
          // keep polling briefly
        }
      }, 1500);
    } catch (err) {
      setStage('error');
      setErrorMsg(err.message || (isAr ? 'حدث خطأ أثناء رفع الفيديو.' : 'Upload failed.'));
    }
  };

  const steps = [
    { id: 'session', ar: '1. تجهيز الرفع', en: '1. Preparing' },
    { id: 'uploading', ar: `2. رفع الفيديو (${uploadPct}%)`, en: `2. Uploading (${uploadPct}%)` },
    { id: 'processing', ar: `3. تحسين الجودة (${processPct}%)`, en: `3. Optimizing (${processPct}%)` },
    { id: 'ready', ar: '4. جاهز للنشر', en: '4. Ready' },
  ];

  const stageOrder = { idle: -1, session: 0, uploading: 1, processing: 2, ready: 3, error: -1 };
  const currentIdx = stageOrder[stage] ?? -1;

  return (
    <div className="rounded-2xl border border-dashed border-[#7CC8FF] bg-[#F4FAFF] p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-black text-[#0D2447]">
            🎥 {isAr ? 'اختر فيديو الريل من جهازك' : 'Upload Reel Video'}
          </div>
          <div className="text-[10.5px] font-semibold text-[#64748B]">
            {isAr
              ? 'يُجهّز الفيديو تلقائياً بجودات متعددة ليعمل بسلاسة مع جميع سرعات الإنترنت'
              : 'Automatically optimized for smooth playback on any connection'}
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-3.5 py-1.5 text-[11px] font-black text-white shadow-xs hover:opacity-95">
          <span>⬆</span>
          <span>{stage === 'idle' || stage === 'ready' || stage === 'error' ? (isAr ? 'اختر فيديو' : 'Choose Video') : '...'}</span>
          <input
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            onChange={handleFileChange}
            disabled={stage === 'session' || stage === 'uploading' || stage === 'processing'}
            className="hidden"
          />
        </label>
      </div>

      {fileName && (
        <div className="text-[11px] font-bold text-[#0077CC] truncate">
          📎 {fileName}
        </div>
      )}

      {stage !== 'idle' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {steps.map((s, idx) => {
              const done = currentIdx > idx || stage === 'ready';
              const active = currentIdx === idx && stage !== 'ready';
              return (
                <div
                  key={s.id}
                  className={`rounded-xl px-2 py-1.5 text-center text-[10px] font-extrabold border ${
                    done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : active
                        ? 'border-[#0099FF] bg-white text-[#0077CC] animate-pulse'
                        : 'border-[#E3EEF8] bg-white/70 text-[#94A3B8]'
                  }`}
                >
                  {done ? '✓ ' : ''}{isAr ? s.ar : s.en}
                </div>
              );
            })}
          </div>

          {(stage === 'uploading' || stage === 'processing') && (
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCEBFA]">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] transition-all duration-300"
                style={{ width: `${stage === 'uploading' ? uploadPct : processPct}%` }}
              />
            </div>
          )}
        </>
      )}

      {stage === 'ready' && asset && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-extrabold text-emerald-800">
          <span>✓ {isAr ? 'الفيديو جاهز للنشر الآن بجودة عالية!' : 'Video is ready to publish!'}</span>
          <span>⏱ {asset.duration_seconds} {isAr ? 'ثانية' : 'sec'}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-extrabold text-rose-700">
          ✕ {errorMsg}
        </div>
      )}
    </div>
  );
}
