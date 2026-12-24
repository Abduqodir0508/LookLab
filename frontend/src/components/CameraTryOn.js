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

export default function CameraTryOn({ selectedGarment }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const poseRef = useRef(null);
  const segmenterRef = useRef(null);
  const garmentImgRef = useRef(null);
  const smoothRef = useRef(null);

  const [status, setStatus] = useState('initializing'); // initializing | ready | error
  const [errorMsg, setErrorMsg] = useState('');
  const [poseDetected, setPoseDetected] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState('');
  const [garmentImgLoaded, setGarmentImgLoaded] = useState(false);

  // Load selected garment image with crossOrigin anonymous for canvas snapshot
  useEffect(() => {
    setGarmentImgLoaded(false);
    garmentImgRef.current = null;
    if (!selectedGarment?.image_url) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      garmentImgRef.current = img;
      setGarmentImgLoaded(true);
    };
    img.onerror = () => {
      garmentImgRef.current = null;
      setGarmentImgLoaded(false);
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

      // Load MediaPipe Tasks Vision locally from /mediapipe/wasm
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
          // Selfie segmentation optional; pose tracking works independently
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
        if (video.currentTime !== lastVideoTime && poseRef.current) {
          lastVideoTime = video.currentTime;

          // Optional segmentation subtle outline/mask check
          if (segmenterRef.current) {
            try {
              const segResult = segmenterRef.current.segmentForVideo(video, nowMs);
              segResult?.close?.();
            } catch {
              // Ignore transient frame segmentation errors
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

              // Mirror X coordinates to match mirrored canvas
              const lsX = (1 - ls.x) * w;
              const lsY = ls.y * h;
              const rsX = (1 - rs.x) * w;
              const rsY = rs.y * h;

              const hipMidY = ((lh.y + rh.y) / 2) * h;
              const shoulderMidX = (lsX + rsX) / 2;
              const shoulderMidY = (lsY + rsY) / 2;

              const dx = lsX - rsX;
              const dy = lsY - rsY;
              const shoulderWidth = Math.hypot(dx, dy);
              const torsoHeight = Math.max(
                shoulderWidth * 1.15,
                Math.abs(hipMidY - shoulderMidY) * 1.18
              );
              const angle = Math.atan2(dy, dx);

              const target = {
                cx: shoulderMidX,
                cy: shoulderMidY + torsoHeight * 0.42,
                width: shoulderWidth * 1.55,
                height: torsoHeight * 1.15,
                angle,
              };

              if (!smoothRef.current) {
                smoothRef.current = target;
              } else {
                const alpha = 0.28;
                smoothRef.current = {
                  cx: smoothRef.current.cx + (target.cx - smoothRef.current.cx) * alpha,
                  cy: smoothRef.current.cy + (target.cy - smoothRef.current.cy) * alpha,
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

              setPoseDetected(true);
            } else {
              setPoseDetected(false);
            }
          } catch {
            // Ignore transient pose frame errors
          }
        }

        // Draw tracked garment overlay
        if (smoothRef.current && selectedGarment) {
          const { cx, cy, width, height, angle } = smoothRef.current;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(angle);

          if (garmentImgRef.current && garmentImgLoaded) {
            ctx.globalAlpha = 0.9;
            ctx.drawImage(
              garmentImgRef.current,
              -width / 2,
              -height / 2,
              width,
              height
            );
          } else {
            // Clean silhouette fallback when external image blocks CORS
            ctx.globalAlpha = 0.78;
            ctx.fillStyle = selectedGarment.color_hex || '#1C1917';
            ctx.beginPath();
            ctx.roundRect(-width / 2, -height / 2, width, height, 24);
            ctx.fill();
            ctx.strokeStyle = '#C8A97E';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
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
  }, [garmentImgLoaded, selectedGarment, stopCamera]);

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
    <div className="relative flex h-full min-h-[470px] flex-col justify-between bg-obsidian-bg sm:min-h-[540px]">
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
        className="h-[470px] w-full object-cover sm:h-[540px]"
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
