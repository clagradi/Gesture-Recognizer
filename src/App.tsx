import { useState, useRef, useCallback } from 'react'
import { useTheme } from './hooks/useTheme';
import { 
  Container, 
  Box, 
  Typography, 
  AppBar, 
  Toolbar, 
  IconButton,
  Card,
  CardContent,
  Chip,
  Divider,
  LinearProgress,
  Paper
} from '@mui/material'
import { Brightness4, Brightness7, Gesture } from '@mui/icons-material'
import BasicWebcam from './components/BasicWebcam'
import GestureRecognizer from './components/GestureRecognizer'

function App() {
  const [detectedGesture, setDetectedGesture] = useState('Nessun gesto rilevato');
  const [recognitionPercentage, setRecognitionPercentage] = useState(0);
  const { darkMode, toggleTheme } = useTheme();
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const handleVideoReady = useCallback((video: HTMLVideoElement) => {
    console.log('Video pronto in App:', video);
    setVideoElement(video);
  }, []);
  
  const handleGestureDetected = useCallback((gesture: string, confidence: number) => {
    console.log(`Gesto rilevato: ${gesture} (${confidence.toFixed(2)})`);
    setDetectedGesture(gesture);
    setRecognitionPercentage(confidence * 100);
  }, []);
  
  const getConfidenceColor = (value: number) => {
    if (value < 30) return 'error';
    if (value < 70) return 'warning';
    return 'success';
  };

  const confidenceColor = getConfidenceColor(recognitionPercentage) as any;

  return (
    <Box sx={{ bgcolor: 'background.default', color: 'text.primary', minHeight: '100vh' }}>
      <AppBar position="static" color="primary" elevation={0}>
        <Toolbar>
          <Gesture sx={{ mr: 2 }} />
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Riconoscitore di Gesti
          </Typography>
          <IconButton onClick={toggleTheme} color="inherit">
            {darkMode ? <Brightness7 /> : <Brightness4 />}
          </IconButton>
        </Toolbar>
      </AppBar>
      
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" align="center" gutterBottom>
          Riconoscimento Gesti
        </Typography>
        <Typography variant="body1" align="center" sx={{ mb: 4 }}>
          Usa la webcam per rilevare gesti in tempo reale
        </Typography>
        
        <Paper 
          elevation={3} 
          sx={{ 
            borderRadius: 2, 
            overflow: 'hidden', 
            position: 'relative', 
            mb: 4 
          }}
        >
          <BasicWebcam ref={videoRef} onReady={handleVideoReady} />
          {videoElement && (
            <GestureRecognizer 
              onGestureDetected={handleGestureDetected} 
              videoElement={videoElement}
            />
          )}
        </Paper>
        
        <Card elevation={2}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Risultato Rilevamento</Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="body1"><strong>Gesto rilevato:</strong></Typography>
              <Chip 
                label={detectedGesture} 
                color={confidenceColor} 
                variant="filled" 
                sx={{ fontWeight: 'bold' }}
              />
            </Box>
            
            <Box sx={{ width: '100%' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography>Precisione:</Typography>
                <Typography fontWeight="bold">{recognitionPercentage.toFixed(1)}%</Typography>
              </Box>
              <LinearProgress 
                variant="determinate" 
                value={recognitionPercentage} 
                color={confidenceColor}
                sx={{ height: 10, borderRadius: 5 }}
              />
            </Box>
            
            <Box sx={{ mt: 2, pt: 2, borderTop: '1px dashed #ccc' }}>
              <Typography variant="body2" color="text.secondary">
                <strong>Gesti supportati:</strong> Palmo Aperto, Pugno, Indicare, Vittoria, Pollice su
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}

export default App
