'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Download,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { formatUZS } from '../lib/api';

const POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const SEGMENTER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

/**
 * Removes near-white studio backgrounds from a loaded garment image onto an offscreen canvas.
 * Returns { source, usedChromaKey } where source is either a transparent offscreen canvas or the original img.
 */
function createTransparentCutout(img) {
  try {
    const offscreen = document.createElement('canvas');
    offscreen.width = img.naturalWidth || img.width || 512;
    offscreen.height = img.naturalHeight || img.height || 512;
    const octx = offscreen.getContext('2d');
    octx.drawImage(img, 0, 0, offscreen.width, offscreen.height);

    const imgData = octx.getImageData(0, 0, offscreen.width, offscreen.height);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const minChannel = Math.min(r, g, b);
      const maxChannel = Math.max(r, g, b);
      const saturation = maxChannel - minChannel;

      // Remove bright neutral / near-white background pixels with soft edge feathering
      if (minChannel > 232 && saturation < 24) {
        data[i + 3] = 0;
      } else if (minChannel > 205 && saturation < 28) {
        const factor = (232 - minChannel) / (232 - 205);
        data[i + 3] = Math.round(data[i + 3] * Math.max(0, Math.min(1, factor)));
      }
    }

    octx.putImageData(imgData, 0, 0);
    return { source: offscreen, usedChromaKey: true };
  } catch {
    // CORS tainted canvas fallback: render with multiply blend mode
    return { source: img, usedChromaKey: false };
  }
}

export default function CameraTryOn({ selectedGarment }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const poseRef = useRef(null);
  const segmenterRef = useRef(null);
  const garmentCutoutRef = useRef(null);
  const smoothRef = useRef(null);
  const lastSeenPoseRef = useRef(0);
  const overlayAlphaRef = useRef(0);

  const [status, setStatus] = useState('initializing'); // initializing | ready | error
  const [errorMsg, setErrorMsg] = useState('');
  const [poseDetected, setPoseDetected] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState('');

  // Load selected garment & strip white background into a transparent cutout
  useEffect(() => {
    garmentCutoutRef.current = null;
    if (!selectedGarment?.image_url) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      garmentCutoutRef.current = createTransparentCutout(img);
    };
    img.onerror = () => {
      // Retry without crossOrigin so multiply blend fallback can still work
      const fallbackImg = new Image();
      fallbackImg.onload = () => {
        garmentCutoutRef.current = { source: fallbackImg, usedChromaKey: false };
      };
      fallbackImg.src = selectedGarment.image_url;
    };
    img.src = selectedGarment.image_url;
  }, [selectedGarment]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCameraAndAI = useCallback(async () => {
    stopCamera();
    setStatus('initializing');
    setErrorMsg('');
    smoothRef.current = null;
    overlayAlphaRef.current = 0;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setStatus('error');
      setErrorMsg(
        'Brauzeringiz kamera funksiyasini qo‘llab-quvvatlamaydi yoki HTTPS ulanish talab qilinadi.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const visionModule = await import('@mediapipe/tasks-vision');
      const { FilesetResolver, PoseLandmarker, ImageSegmenter } = visionModule;

      const wasmFileset = await FilesetResolver.forVisionTasks('/mediapipe/wasm');

      if (!poseRef.current) {
        try {
          poseRef.current = await PoseLandmarker.createFromOptions(wasmFileset, {
            baseOptions: {
              modelAssetPath: POSE_MODEL_URL,
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numPoses: 1,
          });
        } catch {
          poseRef.current = await PoseLandmarker.createFromOptions(wasmFileset, {
            baseOptions: {
              modelAssetPath: POSE_MODEL_URL,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numPoses: 1,
          });
        }
      }

      if (!segmenterRef.current) {
        try {
          segmenterRef.current = await ImageSegmenter.createFromOptions(
            wasmFileset,
            {
              baseOptions: {
                modelAssetPath: SEGMENTER_MODEL_URL,
                delegate: 'GPU',
              },
              runningMode: 'VIDEO',
              outputCategoryMask: true,
            }
          );
        } catch {
          segmenterRef.current = null;
        }
      }

      setStatus('ready');

      let lastVideoTime = -1;
      const renderLoop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.readyState < 2) {
          rafRef.current = requestAnimationFrame(renderLoop);
          return;
        }

        if (
          canvas.width !== video.videoWidth ||
          canvas.height !== video.videoHeight
        ) {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
        }

        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;

        // Draw mirrored webcam feed
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, w, h);
        ctx.restore();

        const nowMs = performance.now();
        let confidentPoseThisFrame = false;

        if (video.currentTime !== lastVideoTime && poseRef.current) {
          lastVideoTime = video.currentTime;

          if (segmenterRef.current) {
            try {
              const segResult = segmenterRef.current.segmentForVideo(video, nowMs);
              segResult?.close?.();
            } catch {
              // Ignore transient segmentation errors
            }
          }

          try {
            const poseResult = poseRef.current.detectForVideo(video, nowMs);
            const landmarks = poseResult?.landmarks?.[0];

            if (landmarks && landmarks.length > 24) {
              const ls = landmarks[11]; // left shoulder
              const rs = landmarks[12]; // right shoulder
              const lh = landmarks[23]; // left hip
              const rh = landmarks[24]; // right hip

              const lsVis = ls.visibility ?? 1;
              const rsVis = rs.visibility ?? 1;

              const lsX = (1 - ls.x) * w;
              const lsY = ls.y * h;
              const rsX = (1 - rs.x) * w;
              const rsY = rs.y * h;

              const dx = lsX - rsX;
              const dy = lsY - rsY;
              const shoulderWidth = Math.hypot(dx, dy);

              if (lsVis > 0.45 && rsVis > 0.45 && shoulderWidth > w * 0.08) {
                confidentPoseThisFrame = true;
                lastSeenPoseRef.current = nowMs;

                const hipMidY = ((lh.y + rh.y) / 2) * h;
                const shoulderMidX = (lsX + rsX) / 2;
                const shoulderMidY = (lsY + rsY) / 2;

                const isOuterwear = selectedGarment?.category === 'Outerwear';
                const widthMultiplier = isOuterwear ? 1.6 : 1.45;

                // Strictly clamp overlay dimensions so it never covers the whole screen
                const rawWidth = shoulderWidth * widthMultiplier;
                const overlayWidth = Math.max(w * 0.18, Math.min(w * 0.56, rawWidth));

                const rawTorsoH = Math.max(
                  shoulderWidth * 1.15,
                  Math.abs(hipMidY - shoulderMidY) * 1.12
                );
                const overlayHeight = Math.max(h * 0.22, Math.min(h * 0.65, rawTorsoH));

                const angle = Math.atan2(dy, dx);
                const target = {
                  cx: shoulderMidX,
                  cy: shoulderMidY + overlayHeight * 0.38,
                  width: overlayWidth,
                  height: overlayHeight,
                  angle,
                };

                if (!smoothRef.current) {
                  smoothRef.current = target;
                } else {
                  const alpha = 0.26;
                  smoothRef.current = {
                    cx:
                      smoothRef.current.cx +
                      (target.cx - smoothRef.current.cx) * alpha,
                    cy:
                      smoothRef.current.cy +
                      (target.cy - smoothRef.current.cy) * alpha,
                    width:
                      smoothRef.current.width +
                      (target.width - smoothRef.current.width) * alpha,
                    height:
                      smoothRef.current.height +
                      (target.height - smoothRef.current.height) * alpha,
                    angle:
                      smoothRef.current.angle +
                      (target.angle - smoothRef.current.angle) * alpha,
                  };
                }
              }
            }
          } catch {
            // Ignore transient pose frame errors
          }
        } else if (nowMs - lastSeenPoseRef.current < 350) {
          confidentPoseThisFrame = true;
        }

        const isTracking =
          confidentPoseThisFrame || nowMs - lastSeenPoseRef.current < 350;
        setPoseDetected(isTracking);

        // Smoothly fade in when pose is confidently tracked, fade out when lost
        overlayAlphaRef.current +=
          ((isTracking ? 1 : 0) - overlayAlphaRef.current) * 0.18;

        if (!isTracking && overlayAlphaRef.current < 0.03) {
          smoothRef.current = null;
        }

        if (
          smoothRef.current &&
          garmentCutoutRef.current &&
          overlayAlphaRef.current > 0.03
        ) {
          const { cx, cy, width, height, angle } = smoothRef.current;
          const { source, usedChromaKey } = garmentCutoutRef.current;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(angle);
          ctx.globalAlpha = 0.94 * overlayAlphaRef.current;

          if (!usedChromaKey) {
            ctx.globalCompositeOperation = 'multiply';
          }

          ctx.drawImage(source, -width / 2, -height / 2, width, height);
          ctx.restore();
        }

        rafRef.current = requestAnimationFrame(renderLoop);
      };

      rafRef.current = requestAnimationFrame(renderLoop);
    } catch (err) {
      setStatus('error');
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setErrorMsg(
          'Kamera ruxsati rad etildi. Brauzer sozlamalaridan kameraga ruxsat bering va qayta urinib ko‘ring.'
        );
      } else if (err?.name === 'NotFoundError') {
        setErrorMsg('Qurilmada kamera topilmadi.');
      } else {
        setErrorMsg(
          err?.message || 'Kamerani yoki AI modelni ishga tushirishda xatolik yuz berdi.'
        );
      }
    }
  }, [selectedGarment, stopCamera]);

  useEffect(() => {
    startCameraAndAI();
    return () => {
      stopCamera();
    };
  }, [startCameraAndAI, stopCamera]);

  const handleSnapshot = () => {
    if (!canvasRef.current) return;
    try {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      setSnapshotUrl(dataUrl);
    } catch {
      setErrorMsg('Rasmga olishda brauzer xavfsizlik cheklovi yuz berdi.');
    }
  };

  return (
    <div className="relative flex h-full min-h-[480px] flex-col justify-between bg-obsidian-bg sm:min-h-[540px]">
      <video ref={videoRef} playsInline muted className="hidden" />

      {status === 'initializing' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-obsidian-bg/90 text-cream">
          <Loader2 className="h-7 w-7 animate-spin text-champagne-dark" />
          <p className="text-sm font-medium">
            Kamera va MediaPipe AI kuzatuv moduli yuklanmoqda...
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-obsidian-bg p-6 text-center text-cream">
          <CameraOff className="h-10 w-10 text-red-400" />
          <p className="max-w-md text-sm text-cream/80">{errorMsg}</p>
          <button
            type="button"
            onClick={startCameraAndAI}
            className="flex items-center gap-2 rounded-full bg-champagne-dark px-5 py-2.5 text-xs font-semibold text-obsidian-bg transition hover:bg-champagne"
          >
            <RefreshCw className="h-4 w-4" />
            Qayta urinish
          </button>
        </div>
      )}

      <canvas
        ref={canvasRef}
        className="h-[480px] w-full object-cover sm:h-[540px]"
      />

      {/* Top status badge */}
      <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-3.5 py-1.5 text-xs text-white backdrop-blur-md">
          <span
            className={`h-2 w-2 rounded-full ${
              poseDetected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
            }`}
          />
          <span>
            {poseDetected
              ? 'Yelka va tana aniqlandi'
              : 'Kameraga qarab turing...'}
          </span>
        </div>

        {selectedGarment && (
          <div className="flex items-center gap-2 rounded-full border border-champagne/40 bg-black/60 px-3.5 py-1.5 text-xs text-white backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-champagne-dark" />
            <span className="max-w-[180px] truncate font-medium">
              {selectedGarment.name}
            </span>
            <span className="text-champagne-dark">
              {formatUZS(selectedGarment.price)}
            </span>
          </div>
        )}
      </div>

      {/* Bottom capture button */}
      {status === 'ready' && (
        <div className="absolute bottom-4 left-0 right-0 flex justify-center">
          <button
            type="button"
            onClick={handleSnapshot}
            className="flex items-center gap-2 rounded-full bg-champagne-dark px-6 py-3 text-xs font-semibold uppercase tracking-wider text-obsidian-bg shadow-lg transition hover:bg-champagne"
          >
            <Camera className="h-4 w-4" />
            Rasmga olish
          </button>
        </div>
      )}

      {/* Snapshot preview modal */}
      {snapshotUrl && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <img
            src={snapshotUrl}
            alt="LookLab Try-On natijasi"
            className="max-h-[380px] rounded-2xl border border-champagne/40 object-contain shadow-2xl"
          />
          <div className="mt-4 flex items-center gap-3">
            <a
              href={snapshotUrl}
              download="looklab-tryon.png"
              className="flex items-center gap-2 rounded-full bg-champagne-dark px-5 py-2.5 text-xs font-semibold text-obsidian-bg transition hover:bg-champagne"
            >
              <Download className="h-4 w-4" />
              Yuklab olish
            </a>
            <button
              type="button"
              onClick={() => setSnapshotUrl('')}
              className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Trash2 className="h-4 w-4" />
              Qayta olish
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
