import { useEffect, useRef, useState } from 'react';
import { useGestureRecognition } from '../hooks/useGestureRecognition';
import { Box, CircularProgress, Typography, Alert } from '@mui/material';
import HandLandmarkOverlay from './HandLandmarkOverlay';

interface GestureRecognizerProps {
  onGestureDetected: (gesture: string, confidence: number) => void;
  videoElement: HTMLVideoElement;
}

const GestureRecognizer = ({ onGestureDetected, videoElement }: GestureRecognizerProps) => {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [handLandmarks, setHandLandmarks] = useState<any[] | null>(null);
  const recognitionActive = useRef(true);
  const { recognizeGesture } = useGestureRecognition();

  useEffect(() => {
    let isMounted = true;
    console.log('GestureRecognizer - video ricevuto', videoElement);
    
    const loadModel = async () => {
      try {
        const tf = await import('@tensorflow/tfjs');
        await tf.ready();

        const handpose = await import('@tensorflow-models/handpose');
        const model = await handpose.load();

        if (!isMounted) return;
        setLoading(false);
        recognitionActive.current = true;

        const runDetection = async () => {
          if (!recognitionActive.current || !isMounted) return;

          const predictions = await model.estimateHands(videoElement);

          if (predictions.length > 0) {
            setHandLandmarks(predictions[0].landmarks);
            const { gesture, confidence } = recognizeGesture(predictions[0].landmarks);
            onGestureDetected(gesture, confidence);
          } else {
            setHandLandmarks(null);
            onGestureDetected('Nessun gesto rilevato', 0);
          }

          requestAnimationFrame(runDetection);
        };

        runDetection();
      } catch (err) {
        console.error('Errore nel caricamento del modello:', err);
        if (isMounted) {
          setError('Errore nel caricamento del modello di riconoscimento');
          setLoading(false);
        }
      }
    };
    
    const timer = setTimeout(() => {
      loadModel();
    }, 1000);
    
    return () => {
      isMounted = false;
      clearTimeout(timer);
      recognitionActive.current = false;
      console.log('GestureRecognizer - cleanup');
    };
  }, [videoElement, onGestureDetected, recognizeGesture]);
  
  if (error) {
    return (
      <Box sx={{ 
        position: 'absolute', 
        top: 0, 
        left: 0, 
        right: 0, 
        bottom: 0, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.7)'
      }}>
        <Alert severity="error" sx={{ maxWidth: '80%' }}>
          {error}
        </Alert>
      </Box>
    );
  }
  
  if (loading) {
    return (
      <Box sx={{ 
        position: 'absolute', 
        top: 0, 
        left: 0, 
        right: 0, 
        bottom: 0, 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.7)'
      }}>
        <CircularProgress color="primary" sx={{ mb: 2 }} />
        <Typography color="white" variant="body1">
          Caricamento modello IA...
        </Typography>
      </Box>
    );
  }
  
  return (
    <HandLandmarkOverlay videoElement={videoElement} landmarks={handLandmarks} />
  );
};

export default GestureRecognizer;
