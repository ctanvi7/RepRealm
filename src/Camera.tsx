import React, { useEffect, useRef, useState } from 'react';
import { createMotionAnalyzer, MOTION_CONFIG } from './motion/engine.mjs';

type CameraProps = {
  activate: (event?: any) => void;
  pause?: () => void;
  exercise?: string;
  showPreview?: boolean;
  onStatus?: (status: string) => void;
  onFeedback?: (feedback: string) => void;
};

/**
 * Camera-consented, on-device pose analysis. Inference runs at a capped cadence
 * independent of the R3F render loop; a lost pose pauses counting, not progress.
 */
export default function Camera({
  activate,
  pause,
  exercise = 'squat',
  showPreview = true,
  onStatus,
  onFeedback,
}: CameraProps) {
  const video = useRef<HTMLVideoElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const callbacks = useRef({ activate, pause, onStatus, onFeedback });
  callbacks.current = { activate, pause, onStatus, onFeedback };
  const [status, setStatus] = useState('Requesting camera permission…');
  const [cameraRevision, setCameraRevision] = useState(0);
  const [previewVisible, setPreviewVisible] = useState(showPreview);
  useEffect(() => setPreviewVisible(showPreview), [showPreview]);

  useEffect(() => {
    let closed = false;
    let stream: MediaStream | undefined;
    let pose: any;
    let frame = 0;
    let lastInference = 0;
    let inferenceInterval = MOTION_CONFIG.inferenceIntervalMs;
    let lastVideoTime = -1;
    let lastFeedback = '';
    let lastFeedbackAt = 0;
    let lastStatus = '';
    let analyzer: ReturnType<typeof createMotionAnalyzer>;
    try {
      analyzer = createMotionAnalyzer(exercise);
    } catch {
      setStatus('This exercise does not have a camera analyzer yet. Use an accessible alternative.');
      return;
    }
    const report = (next: string) => {
      if (closed || next === lastStatus) return;
      lastStatus = next;
      setStatus(next);
      callbacks.current.onStatus?.(next);
    };

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access is not available in this browser.');
        // Permission is requested only after the player explicitly enables camera mode.
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (closed) { stream.getTracks().forEach(track => track.stop()); return; }
        const v = video.current;
        if (!v) throw new Error('Camera preview could not be initialized.');
        v.srcObject = stream;
        await v.play();

        const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
        const wasm = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm',
        );
        if (closed) return;
        const options = {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.55,
          minPosePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        };
        try {
          pose = await PoseLandmarker.createFromOptions(wasm, {
            ...options, baseOptions: { ...options.baseOptions, delegate: 'GPU' },
          });
        } catch {
          // Fall back for devices/browsers without a compatible WebGL delegate.
          pose = await PoseLandmarker.createFromOptions(wasm, options);
        }
        if (closed) { pose.close(); return; }
        report('Calibrating your comfortable starting position…');

        const draw = (points: any[]) => {
          const canvas = overlay.current;
          const ctx = canvas?.getContext('2d');
          if (!ctx || !canvas) return;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.strokeStyle = '#e9cf88';
          ctx.lineWidth = 2.4;
          const links = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
          for (const [a,b] of links) {
            if ((points[a]?.visibility ?? 0) < 0.68 || (points[b]?.visibility ?? 0) < 0.68) continue;
            ctx.beginPath();
            ctx.moveTo(points[a].x * canvas.width, points[a].y * canvas.height);
            ctx.lineTo(points[b].x * canvas.width, points[b].y * canvas.height);
            ctx.stroke();
          }
        };

        const loop = (time: number) => {
          if (closed) return;
          if (v.readyState >= 2 && v.currentTime !== lastVideoTime && time - lastInference >= inferenceInterval) {
            lastInference = time;
            lastVideoTime = v.currentTime;
            try {
              const inferenceStarted = performance.now();
              const result = pose.detectForVideo(v, time);
              const inferenceMs = performance.now() - inferenceStarted;
              if (inferenceMs > 70) inferenceInterval = Math.min(150, inferenceInterval + 15);
              else if (inferenceMs < 32) inferenceInterval = Math.max(65, inferenceInterval - 5);
              const points = result.landmarks?.[0] ?? [];
              draw(points);
              const analysis = analyzer.push(points, time);
              if (analysis.status === 'lost') {
                report(analysis.feedback || 'Tracking paused. Keep the required joints in view.');
              } else if (analysis.status === 'recovering') {
                report('Tracking is recovering. Return to your starting position.');
              } else if (analysis.status === 'calibrating') {
                report(analysis.feedback);
              } else {
                const visibility = analysis.quality === 'good' ? 'good visibility' : 'fair visibility';
                const instruction = analysis.phase === 'peak' ? 'Return to your starting position'
                  : analysis.phase === 'active' || analysis.phase === 'moving' ? 'Keep moving at a comfortable pace'
                    : 'Ready to count';
                report(`Tracking · ${visibility} · ${instruction}`);
              }
              if (analysis.event?.type === 'rep') callbacks.current.activate(analysis.event);
              else if (analysis.feedback && (analysis.feedback !== lastFeedback || time - lastFeedbackAt > 5000)) {
                lastFeedback = analysis.feedback;
                lastFeedbackAt = time;
                callbacks.current.onFeedback?.(analysis.feedback);
              }
            } catch {
              analyzer.push([], time);
              report('Pose analysis paused. Keep your progress and retry camera setup.');
            }
          }
          frame = requestAnimationFrame(loop);
        };
        frame = requestAnimationFrame(loop);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Camera unavailable.';
        report(`${message} Camera-verified counting is off; choose manual or timer-based completion.`);
        callbacks.current.pause?.();
      }
    }

    void start();
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(track => track.stop());
      pose?.close();
    };
  }, [exercise, cameraRevision]);

  return (
    <section className="motion-camera" aria-label="On-device motion tracking">
      <div className="motion-camera-status" role="status" aria-live="polite">
        <span className={status.startsWith('Tracking · good') ? 'tracking-good' : status.startsWith('Tracking') ? 'tracking-fair' : 'tracking-neutral'} />
        <strong>{status}</strong>
      </div>
      <button className="workout-hud-link" onClick={() => setCameraRevision(revision => revision + 1)}>
        Recalibrate camera
      </button>
      <div className="motion-position-guide" aria-label="Camera positioning guide">
        <svg viewBox="0 0 72 112" role="img" aria-label="Full-body positioning silhouette">
          <circle cx="36" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2.5"/>
          <path d="M36 23 L36 60 M36 32 L19 49 M36 32 L53 49 M36 60 L21 91 M36 60 L51 91" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round"/>
          <path d="M10 102 H62" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" opacity=".6"/>
        </svg>
        <span>{exercise === 'squat' ? 'Use a front or slight oblique view to show both knees and ankles. A single view cannot verify every alignment detail.' : exercise === 'seated_knee_extension' ? 'Sit side-on so your hip, knee and ankle are visible. Begin with your foot resting.' : exercise === 'sit_to_stand' ? 'Use a slight angle with both hips, knees and ankles in frame. Start seated.' : exercise === 'wall_press' ? 'Use a side or slight oblique view so shoulders, elbows and wrists remain visible.' : exercise.includes('march') ? 'Use a front or slight oblique view with hips, knees and ankles visible.' : 'Use a front view with shoulders, elbows and wrists visible. Avoid strong backlight.'} Keep your full movement area in frame.</span>
      </div>
      <div className="motion-camera-preview" hidden={!previewVisible}>
        <video ref={video} muted playsInline />
        <canvas ref={overlay} width="640" height="480" />
      </div>
    </section>
  );
}
