import { useCallback } from 'react';

type Landmark = [number, number, number]; // [x, y, z]
type HandLandmarks = Landmark[];

// Gesti supportati
const GESTURES = {
  OPEN_HAND: 'Palmo Aperto',
  CLOSED_FIST: 'Pugno Chiuso',
  POINTING: 'Indice Puntato',
  THUMBS_UP: 'Pollice in su',
  THUMBS_DOWN: 'Pollice in giù',
  VICTORY: 'V di Vittoria',
  OK_SIGN: 'Segno OK',
  CALL_ME: 'Segno Chiamami',
  ROCK_SIGN: 'Segno Rock',
};

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Pollice
  [0, 5], [5, 9], [9, 13], [13, 17], [17, 0], // Palmo
  [1, 2], [2, 3], [3, 4],               // Pollice
  [5, 6], [6, 7], [7, 8],               // Indice
  [9, 10], [10, 11], [11, 12],          // Medio
  [13, 14], [14, 15], [15, 16],         // Anulare
  [17, 18], [18, 19], [19, 20],         // Mignolo
];

export const drawHandSkeleton = (ctx: CanvasRenderingContext2D, landmarks: HandLandmarks, width: number, height: number) => {
  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#00FF00'; // Linee verdi
  ctx.fillStyle = '#FF0000'; // Puntini rossi

  // Disegna linee delle connessioni
  HAND_CONNECTIONS.forEach(([start, end]) => {
    const [x1, y1] = landmarks[start];
    const [x2, y2] = landmarks[end];

    ctx.beginPath();
    ctx.moveTo(x1 * width, y1 * height);
    ctx.lineTo(x2 * width, y2 * height);
    ctx.stroke();
  });

  // Disegna landmark come punti
  landmarks.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x * width, y * height, 3, 0, 2 * Math.PI);
    ctx.fillStyle = '#FF0000';
    ctx.fill();
  });
};

export const useGestureRecognition = () => {
  // Calcola distanza tra due punti
  const calculateDistance = (p1: Landmark, p2: Landmark) => {
    return Math.sqrt(
      (p1[0] - p2[0]) ** 2 + 
      (p1[1] - p2[1]) ** 2 + 
      (p1[2] - p2[2]) ** 2
    );
  };

  const tipDistance = (tip: Landmark, base: Landmark) => {
    return calculateDistance(tip, base);
  };

  // Controlla se un dito è esteso
  const isFingerExtended = (tip: Landmark, pip: Landmark, mcp: Landmark, wrist: Landmark) => {
    const tipToWristDist = calculateDistance(tip, wrist);
    const pipToWristDist = calculateDistance(pip, wrist);
    const mcpToWristDist = calculateDistance(mcp, wrist);
    
    return tipToWristDist > pipToWristDist
      && pipToWristDist > mcpToWristDist
      && tip[1] < pip[1] && pip[1] < mcp[1]; // Coordinate Y decrescenti confermano dito rivolto verso l'alto
  };

  const isThumbUpward = (thumbTip: Landmark, thumbIP: Landmark, wrist: Landmark) => {
    return thumbTip[1] < thumbIP[1] && thumbIP[1] < wrist[1];
  };

  const isThumbDownward = (thumbTip: Landmark, thumbIP: Landmark, wrist: Landmark) => {
    return thumbTip[1] > thumbIP[1] && thumbIP[1] > wrist[1];
  };

  const isPalmFacingCamera = (landmarks: HandLandmarks) => {
    const wrist = landmarks[0];
    const indexMCP = landmarks[5];
    const pinkyMCP = landmarks[17];

    return indexMCP[0] < wrist[0] && pinkyMCP[0] > wrist[0];
  };

  // Funzione principale di riconoscimento
  const recognizeGesture = useCallback((landmarks: HandLandmarks) => {
    if (!landmarks || landmarks.length < 21) return { gesture: 'Nessun gesto', confidence: 0 };

    const [wrist, , , thumbIP, thumbTip, indexBase, , indexPIP, indexTip, middleBase, , middlePIP, middleTip, ringBase, , ringPIP, ringTip, pinkyBase, , pinkyPIP, pinkyTip] = landmarks;

    const fingerUp = (tip: Landmark, pip: Landmark, base: Landmark) =>
      tip[1] < pip[1] && pip[1] < base[1];

    const fingers = {
      thumb: fingerUp(thumbTip, thumbIP, wrist),
      index: fingerUp(indexTip, indexPIP, indexBase),
      middle: fingerUp(middleTip, middlePIP, middleBase),
      ring: fingerUp(ringTip, ringPIP, ringBase),
      pinky: fingerUp(pinkyTip, pinkyPIP, pinkyBase),
    };

    const gestureKey = `${fingers.thumb}-${fingers.index}-${fingers.middle}-${fingers.ring}-${fingers.pinky}`;

    let gesture = 'Gesto non riconosciuto';
    let confidence = 0.5;

    switch (gestureKey) {
      case 'true-true-false-false-true':
        gesture = GESTURES.ROCK_SIGN;
        confidence = 0.9;
        break;
      case 'true-false-false-false-true':
        gesture = GESTURES.CALL_ME;
        confidence = 0.9;
        break;
      case 'false-true-true-false-false':
        gesture = GESTURES.VICTORY;
        confidence = 0.9;
        break;
      case 'true-true-true-true-true':
        gesture = GESTURES.OPEN_HAND;
        confidence = 0.9;
        break;
      case 'false-false-false-false-false':
        gesture = GESTURES.CLOSED_FIST;
        confidence = 0.9;
        break;
      case 'false-true-false-false-false':
        gesture = GESTURES.POINTING;
        confidence = 0.9;
        break;
    }

    return { gesture, confidence };
  }, []);
  
  return { recognizeGesture };
};
