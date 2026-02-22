import { useImperativeHandle, useEffect, useRef, useState, forwardRef } from 'react';
import { Box, Typography, CircularProgress, Button, Paper } from '@mui/material';
import { Refresh } from '@mui/icons-material';

// Definisci un'interfaccia per l'handle
export interface WebcamHandle {
  getVideo: () => HTMLVideoElement | null;
}

interface WebcamCaptureProps {
  onVideoReady?: (video: HTMLVideoElement) => void;
}

const WorkingWebcamCapture = forwardRef<WebcamHandle, WebcamCaptureProps>(({ onVideoReady }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  
  // Esponi il metodo getVideo tramite ref
  useImperativeHandle(ref, () => ({
    getVideo: () => videoRef.current
  }));

  const startCamera = async () => {
    try {
      setError(null);
      setIsActive(false);
      
      // Pulisci lo stream precedente se esiste
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        
        // Quando il video è pronto, rimuovi il loader
        videoRef.current.onloadeddata = () => {
          setIsLoading(false);
          setIsActive(true);
          
          // Notifica che il video è pronto
          if (onVideoReady && videoRef.current) {
            onVideoReady(videoRef.current);
          }
        };
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Errore sconosciuto";
      setError(message);
      setIsLoading(false);
      setIsActive(false);
    }
  };

  useEffect(() => {
    startCamera();
    
    return () => {
      if (videoRef.current?.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <Paper elevation={4} sx={{ position: 'relative', overflow: 'hidden', width: '100%', height: 400 }}>
      {isLoading && (
        <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
          <Typography color="error">Errore: {error}</Typography>
          <Button variant="contained" startIcon={<Refresh />} onClick={startCamera}>Riprova</Button>
        </Box>
      )}

      <video ref={videoRef} autoPlay playsInline style={{ width: '100%', height: '100%', display: isLoading || error ? 'none' : 'block' }} />
    </Paper>
  );
});

export default WorkingWebcamCapture;
