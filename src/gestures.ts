export const gestures = [
  { id: 'Open_Palm', name: 'Palmo aperto', action: 'Mostra la presentazione' },
  { id: 'Closed_Fist', name: 'Pugno chiuso', action: 'Oscura lo schermo' },
  { id: 'Pointing_Up', name: 'Indice alzato', action: 'Torna all’inizio' },
  { id: 'Thumb_Up', name: 'Pollice su', action: 'Diapositiva successiva' },
  { id: 'Thumb_Down', name: 'Pollice giù', action: 'Diapositiva precedente' },
  { id: 'Victory', name: 'Vittoria', action: 'Attiva o sospendi i comandi' },
  { id: 'ILoveYou', name: 'Ti voglio bene', action: 'Vai all’ultima diapositiva' },
] as const;
export type Gesture = (typeof gestures)[number]['id'];
export type Deck = { index: number; hidden: boolean; paused: boolean };
export const initialDeck: Deck = { index: 0, hidden: false, paused: false };
export function command(deck: Deck, gesture: string, count: number): Deck {
  if (gesture === 'Victory') return { ...deck, paused: !deck.paused };
  if (deck.paused) return deck;
  switch (gesture) {
    case 'Open_Palm':
      return { ...deck, hidden: false };
    case 'Closed_Fist':
      return { ...deck, hidden: true };
    case 'Thumb_Up':
      return { ...deck, index: Math.min(count - 1, deck.index + 1) };
    case 'Thumb_Down':
      return { ...deck, index: Math.max(0, deck.index - 1) };
    case 'Pointing_Up':
      return { ...deck, index: 0 };
    case 'ILoveYou':
      return { ...deck, index: count - 1 };
    default:
      return deck;
  }
}
// Fire once after a stable hold. Release for 250 ms before repeating a command.
export class GestureGate {
  private candidate = '';
  private since = 0;
  private fired = false;
  private releasedAt: number | null = null;
  update(name: string, score: number, now: number): { progress: number; fired: boolean } {
    if (!gestures.some((g) => g.id === name) || score < 0.65 || score > 1 || !Number.isFinite(score)) {
      this.releasedAt ??= now;
      if (now - this.releasedAt >= 250) {
        this.candidate = '';
        this.fired = false;
      }
      return { progress: 0, fired: false };
    }
    // On slow cameras there may be no intermediate frame during a release.
    if (this.releasedAt !== null && (now - this.releasedAt >= 250 || !this.fired)) {
      this.candidate = '';
      this.fired = false;
    }
    this.releasedAt = null;
    if (name !== this.candidate) {
      this.candidate = name;
      this.since = now;
      this.fired = false;
    }
    const progress = Math.min(1, (now - this.since) / 650);
    if (progress === 1 && !this.fired) {
      this.fired = true;
      return { progress, fired: true };
    }
    return { progress, fired: false };
  }
}
export function cameraError(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError')
    return 'Accesso alla fotocamera negato. Consenti l’accesso nelle impostazioni del browser, poi riprova.';
  if (name === 'NotFoundError') return 'Nessuna fotocamera trovata. Collega una webcam oppure usa la demo.';
  if (name === 'NotReadableError')
    return 'La fotocamera è occupata. Chiudi le altre applicazioni che la usano e riprova.';
  return 'Avvio non riuscito. Controlla la connessione per il modello e riprova, oppure usa la demo.';
}

export const acceptedImage = (file: Pick<File, 'name' | 'type'>) =>
  ['image/png', 'image/jpeg', 'image/webp'].includes(file.type) && /\.(png|jpe?g|webp)$/i.test(file.name);
export function orderSlides<T extends { name: string }>(files: T[]): T[] {
  return [...files].sort((a, b) =>
    a.name.localeCompare(b.name, 'it', { numeric: true, sensitivity: 'base' }),
  );
}
// Illustrations, not detector predictions. All seven poses use the same 21-point topology.
export function demoLandmarks(gesture: string): { x: number; y: number }[] {
  const extended =
    gesture === 'Open_Palm'
      ? [1, 1, 1, 1]
      : gesture === 'Victory'
        ? [1, 1, 0, 0]
        : gesture === 'Pointing_Up'
          ? [1, 0, 0, 0]
          : gesture === 'ILoveYou'
            ? [1, 0, 0, 1]
            : [0, 0, 0, 0];
  const points = [
    { x: 0.49, y: 0.85 },
    { x: 0.36, y: 0.73 },
    { x: 0.28, y: 0.64 },
    { x: 0.2, y: 0.55 },
    { x: 0.13, y: 0.46 },
  ];
  for (let f = 0; f < 4; f++) {
    const x = 0.38 + f * 0.115;
    const top = [0.2, 0.12, 0.19, 0.32][f];
    points.push(
      { x, y: 0.59 },
      { x: x + (f - 1.5) * 0.014, y: extended[f] ? 0.44 : 0.53 },
      { x: x + (f - 1.5) * 0.022, y: extended[f] ? (top + 0.44) / 2 : 0.64 },
      { x: x + (f - 1.5) * 0.03, y: extended[f] ? top : 0.69 },
    );
  }
  if (gesture === 'Closed_Fist' || gesture === 'Pointing_Up' || gesture === 'Victory') {
    points[3] = { x: 0.4, y: 0.63 };
    points[4] = { x: 0.47, y: 0.65 };
  }
  if (gesture === 'Thumb_Up' || gesture === 'Thumb_Down') {
    points[2] = { x: 0.27, y: 0.61 };
    points[3] = { x: 0.27, y: 0.4 };
    points[4] = { x: 0.27, y: 0.2 };
    if (gesture === 'Thumb_Down') return points.map((p) => ({ x: p.x, y: 1 - p.y }));
  }
  return points;
}
