import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { Box, Typography, CircularProgress, Button } from '@mui/material';
import { VideocamOff, Refresh } from '@mui/icons-material';

export interface WebcamHandle {
  getVideo: () => HTMLVideoElement | null;
}

interface WebcamCaptureProps {
  onVideoReady?: (video: HTMLVideoElement) => void;
}

const WebcamCapture = forwardRef<WebcamHandle, WebcamCaptureProps>(({ onVideoReady }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useImperativeHandle(ref, () => ({ getVideo: () => videoRef.current }));

  const startCamera = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadeddata = () => {
          setIsLoading(false);
          onVideoReady?.(videoRef.current!);
        };
      }
    } catch (err) {
      setError('Accesso alla webcam negato o non disponibile.');
      setIsLoading(false);
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      (videoRef.current?.srcObject as MediaStream)?.getTracks().forEach(track => track.stop());
    };
  }, []);

  if (isLoading) {
    return <CircularProgress />;
  }

  if (error) {
    return (
      <Box>
        <Typography color="error">{error}</Typography>
        <Button startIcon={<Refresh />} onClick={startCamera}>Riprova</Button>
      </Box>
    );
  }

  return <video ref={videoRef} autoPlay playsInline style={{ width: '100%' }} />;
});

export default WebcamCapture;
