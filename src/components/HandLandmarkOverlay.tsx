import { useRef, useEffect } from 'react';

// Definizione della struttura dei punti della mano
interface Landmark {
  x: number;
  y: number;
  z: number;
}

// Connessioni tra i punti per disegnare lo scheletro della mano
const HAND_CONNECTIONS = [
  // Pollice
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Indice
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Medio
  [0, 9], [9, 10], [10, 11], [11, 12],
  // Anulare
  [0, 13], [13, 14], [14, 15], [15, 16],
  // Mignolo
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palmo
  [5, 9], [9, 13], [13, 17]
];

interface HandLandmarkOverlayProps {
  videoElement: HTMLVideoElement;
  landmarks?: Landmark[] | null;
}

const HandLandmarkOverlay = ({ videoElement, landmarks }: HandLandmarkOverlayProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Funzione per disegnare i punti e le linee
  const drawHandLandmarks = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx || !landmarks) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const { width, height } = canvas;

    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0, 255, 0, 0.8)';
    ctx.fillStyle = 'rgba(255, 0, 0, 0.8)';

    HAND_CONNECTIONS.forEach(([index1, index2]) => {
      const point1 = landmarks[index1];
      const point2 = landmarks[index2];

      if (point1 && point2) {
        ctx.beginPath();
        ctx.moveTo(point1.x * width, point1.y * height);
        ctx.lineTo(point2.x * width, point2.y * height);
        ctx.stroke();
      }
    });

    landmarks.forEach((point: Landmark) => {
      ctx.beginPath();
      ctx.arc(point.x * width, point.y * height, 4, 0, 2 * Math.PI);
      ctx.fill();
    });
  };

  // Effetto per gestire il ridimensionamento e impostare le dimensioni iniziali
  useEffect(() => {
    if (!canvasRef.current || !videoElement) return;
    
    // Imposta le dimensioni iniziali
    const updateCanvasSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      // Ottieni le dimensioni correnti del container video
      const rect = videoElement.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };
    
    // Aggiorna le dimensioni inizialmente
    updateCanvasSize();
    
    // Aggiorna le dimensioni quando la finestra viene ridimensionata
    window.addEventListener('resize', updateCanvasSize);
    
    return () => {
      window.removeEventListener('resize', updateCanvasSize);
    };
  }, [videoElement]);
  
  // Effetto per disegnare i landmarks quando cambiano
  useEffect(() => {
    if (landmarks && canvasRef.current) {
      drawHandLandmarks();
    }
  }, [landmarks, videoElement]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
};

export default HandLandmarkOverlay;
