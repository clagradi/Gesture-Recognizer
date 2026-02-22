import { useEffect, useRef, forwardRef } from 'react';

// Un componente estremamente semplificato per mostrare la webcam
const BasicWebcam = forwardRef<HTMLVideoElement, { onReady?: (video: HTMLVideoElement) => void }>(({ onReady }, ref) => {
  const localRef = useRef<HTMLVideoElement>(null);
  
  // Colleghiamo la ref esterna a quella interna
  useEffect(() => {
    if (ref && 'current' in ref) {
      ref.current = localRef.current;
    }
  }, [ref]);
  
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (localRef.current) {
        localRef.current.srcObject = stream;
        localRef.current.onloadeddata = () => {
          console.log("Video ready");
          if (onReady && localRef.current) {
            onReady(localRef.current);
          }
        };
      }
    } catch (error) {
      console.error("Error accessing camera:", error);
    }
  };
  
  useEffect(() => {
    startCamera();
    
    // Cleanup alla disattivazione
    return () => {
      if (localRef.current?.srcObject) {
        const stream = localRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [onReady]);
  
  return (
    <div style={{ 
      width: '100%', 
      height: '400px', 
      backgroundColor: '#000',
      overflow: 'hidden',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      border: '4px solid red' // Bordo rosso per evidenziarlo
    }}>
      <video 
        ref={localRef}
        autoPlay 
        playsInline 
        muted
        style={{
          minWidth: '100%',
          minHeight: '100%',
          width: 'auto',
          height: 'auto',
          objectFit: 'cover'
        }}
      />
    </div>
  );
});

export default BasicWebcam;
