import { useEffect, useRef, useState } from 'react';
import { Box, Typography, Button } from '@mui/material';

const SimpleWebcamTest = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
  };

  const startCamera = async () => {
    setError(null); // reset error state
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        addLog("Stream assegnato e video avviato correttamente.");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Errore sconosciuto durante l'accesso alla webcam";
      setError(message);
      addLog(`Errore: ${message}`);
    }
  };

  useEffect(() => {
    startCamera();
    
    return () => {
      if (videoRef.current?.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
        addLog("Stream fermato e webcam disattivata.");
      }
    };
  }, []);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>Test Webcam</Typography>
      
      <Box sx={{ mb: 2, border: '1px solid #ccc', borderRadius: 2, overflow: 'hidden' }}>
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          style={{ width: '100%', maxHeight: '400px' }} 
        />
      </Box>
      
      {error && (
        <Typography color="error" sx={{ mb: 2 }}>
          Errore: {error}
        </Typography>
      )}
      
      <Button 
        variant="contained" 
        onClick={startCamera} 
        sx={{ mb: 2 }}
      >
        Riprova
      </Button>
      
      <Box sx={{ 
        mt: 2, 
        p: 2, 
        bgcolor: '#f5f5f5', 
        borderRadius: 1,
        maxHeight: '200px',
        overflow: 'auto'
      }}>
        <Typography variant="subtitle2" gutterBottom>Log:</Typography>
        {logs.map((log, i) => (
          <Typography key={i} variant="body2" sx={{ fontFamily: 'monospace' }}>
            {log}
          </Typography>
        ))}
      </Box>
    </Box>
  );
};

export default SimpleWebcamTest;
