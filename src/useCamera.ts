import { useCallback, useEffect, useRef, useState } from 'react';
import type { GestureRecognizer, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { cameraError, gestures, GestureGate } from './gestures';

export function useCamera(applyGesture: (name: string) => void) {
  const onGesture = useRef(applyGesture);
  useEffect(() => {
    onGesture.current = applyGesture;
  }, [applyGesture]);
  const [aspectRatio, setAspectRatio] = useState(4 / 3);
  const [mode, setMode] = useState<'demo' | 'loading' | 'camera'>('demo');
  const [label, setLabel] = useState('Pronto per la demo');
  const [score, setScore] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [landmarks, setLandmarks] = useState<NormalizedLandmark[]>([]);
  const video = useRef<HTMLVideoElement>(null);
  const session = useRef(0);
  const stream = useRef<MediaStream | null>(null);
  const model = useRef<GestureRecognizer | null>(null);
  const frame = useRef(0);
  const gate = useRef(new GestureGate());
  const dispose = useCallback(() => {
    session.current++;
    cancelAnimationFrame(frame.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    model.current?.close();
    model.current = null;
    if (video.current) video.current.srcObject = null;
    gate.current = new GestureGate();
  }, []);
  const stop = useCallback(() => {
    dispose();
    setMode('demo');
    setScore(null);
    setProgress(0);
    setLandmarks([]);
    setLabel('Fotocamera spenta');
    setError('');
  }, [dispose]);
  useEffect(() => {
    const visibility = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', stop);
    return () => {
      dispose();
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', stop);
    };
  }, [dispose, stop]);
  const start = async () => {
    dispose();
    const token = session.current;
    setError('');
    setMode('loading');
    setLabel('Preparazione della fotocamera…');
    setScore(null);
    let pendingStream: MediaStream | null = null;
    let pendingModel: GestureRecognizer | null = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        stop();
        setError("Apri l'app su HTTPS o localhost per usare la fotocamera.");
        return;
      }
      pendingStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false,
      });
      if (token !== session.current) {
        pendingStream.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = pendingStream;
      for (const track of pendingStream.getVideoTracks()) {
        track.addEventListener(
          'ended',
          () => {
            if (token !== session.current) return;
            stop();
            setError('La fotocamera è stata scollegata. Ricollegala e riprova.');
          },
          { once: true },
        );
      }
      const el = video.current!;
      el.srcObject = pendingStream;
      await el.play();
      if (token !== session.current) return;
      if (el.videoWidth && el.videoHeight) setAspectRatio(el.videoWidth / el.videoHeight);
      const { FilesetResolver, GestureRecognizer: Recognizer } = await import('@mediapipe/tasks-vision');
      if (token !== session.current) return;
      setLabel('Caricamento del modello…');
      const fileset = await FilesetResolver.forVisionTasks(import.meta.env.BASE_URL + 'wasm');
      if (token !== session.current) return;
      pendingModel = await Recognizer.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: import.meta.env.BASE_URL + 'models/gesture_recognizer.task',
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
      });
      if (token !== session.current) {
        pendingModel.close();
        return;
      }
      model.current = pendingModel;
      setMode('camera');
      let lastTime = -1;
      let lastInference = -1;
      const tick = (now: number) => {
        if (token !== session.current) return;
        try {
          if (el.readyState >= 2 && el.currentTime !== lastTime && now - lastInference >= 65) {
            lastTime = el.currentTime;
            lastInference = now;
            const result = pendingModel!.recognizeForVideo(el, now);
            const category = result.gestures[0]?.[0];
            const item = gestures.find((g) => g.id === category?.categoryName);
            setLandmarks(result.landmarks[0] ?? []);
            setScore(item ? category.score : null);
            setLabel(
              item?.name ?? (result.landmarks.length ? 'Gesto non riconosciuto' : 'Inquadra una mano'),
            );
            const state = gate.current.update(category?.categoryName ?? '', category?.score ?? 0, now);
            setProgress(state.progress);
            if (state.fired) onGesture.current(category.categoryName);
          }
          frame.current = requestAnimationFrame(tick);
        } catch (e) {
          stop();
          setError(cameraError(e));
        }
      };
      frame.current = requestAnimationFrame(tick);
    } catch (e) {
      pendingStream?.getTracks().forEach((t) => t.stop());
      if (token !== session.current) return;
      stop();
      setError(cameraError(e));
    }
  };

  return {
    mode,
    video,
    start,
    stop,
    label,
    setLabel,
    score,
    progress,
    landmarks,
    error,
    setError,
    aspectRatio,
  };
}
