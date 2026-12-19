import { useCallback, useEffect, useRef, useState } from 'react';
import { useCamera } from './useCamera';
import { command, gestures, initialDeck, acceptedImage, orderSlides, demoLandmarks } from './gestures';
const slides = [
  {
    kicker: 'Una prova pratica',
    title: 'Pollice su per avanzare.',
    body: 'In demo, scegli «Pollice su» qui sotto. Con la webcam, alza il pollice e tienilo fermo per un istante.',
  },
  {
    kicker: 'Avanti e indietro',
    title: 'Pollice giù per tornare.',
    body: 'Abbassa la mano tra due comandi uguali. Per tornare alla prima slide, alza l’indice.',
  },
  {
    kicker: 'Prenditi una pausa',
    title: 'Oscura lo schermo con un pugno.',
    body: 'Apri il palmo per mostrare di nuovo la slide. Il segno di vittoria sospende i comandi.',
  },
  {
    kicker: 'Tutto qui',
    title: 'Prova con le tue slide.',
    body: 'Importa le tue slide come immagini. Passa a schermo intero con F e torna ai controlli con Esc.',
  },
];
const connections = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
];
function HandPose({ id }: { id: string }) {
  const pose = demoLandmarks(id);
  return (
    <svg className="demo-hand" viewBox="0 0 1 1" aria-hidden="true">
      <polygon points={[0, 1, 5, 9, 13, 17].map((i) => pose[i].x + ',' + pose[i].y).join(' ')} />
      {connections.map(([a, b]) => (
        <line key={a + '-' + b} x1={pose[a].x} y1={pose[a].y} x2={pose[b].x} y2={pose[b].y} />
      ))}
      {pose.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r=".012" />
      ))}
    </svg>
  );
}

export default function App() {
  const [images, setImages] = useState<{ name: string; url: string }[]>([]);
  const imageUrls = useRef<string[]>([]);
  const presentation = useRef<HTMLElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [fallback, setFallback] = useState(false);
  const count = images.length || slides.length;
  const countRef = useRef(count);
  countRef.current = count;
  const [deck, setDeck] = useState(initialDeck);
  const [selected, setSelected] = useState<string>('Open_Palm');
  const {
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
  } = useCamera((id) => setDeck((previous) => command(previous, id, count)));
  const clearImages = useCallback(() => {
    imageUrls.current.forEach((url) => URL.revokeObjectURL(url));
    imageUrls.current = [];
  }, []);
  useEffect(() => () => clearImages(), [clearImages]);
  const loadImages = (files: FileList | null) => {
    if (!files?.length) return;
    const valid = Array.from(files).filter(acceptedImage);
    if (!valid.length) {
      setError('Scegli immagini PNG, JPEG o WebP.');
      return;
    }
    if (valid.length > 100) {
      setError('Importa al massimo 100 immagini alla volta.');
      return;
    }
    const items = orderSlides(valid).map((file) => ({ name: file.name, url: URL.createObjectURL(file) }));
    clearImages();
    imageUrls.current = items.map((i) => i.url);
    setImages(items);
    setDeck(initialDeck);
    setError(
      valid.length < files.length ? 'Alcuni file sono stati ignorati. Sono ammessi PNG, JPEG e WebP.' : '',
    );
  };
  const toggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if (fallback) {
      setFallback(false);
      setExpanded(false);
      return;
    }
    if (presentation.current?.requestFullscreen) {
      try {
        await presentation.current.requestFullscreen();
        return;
      } catch {
        /* Embedded browsers may deny native fullscreen. */
      }
    }
    setFallback(true);
    setExpanded(true);
  }, [fallback]);
  useEffect(() => {
    const change = () => setExpanded(document.fullscreenElement === presentation.current);
    document.addEventListener('fullscreenchange', change);
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (e.repeat && ['f', 'b'].includes(e.key.toLowerCase())) return;
      if (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName))
        return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDeck((d) => ({ ...d, index: Math.min(countRef.current - 1, d.index + 1) }));
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDeck((d) => ({ ...d, index: Math.max(0, d.index - 1) }));
      }
      if (e.key === 'Home') {
        e.preventDefault();
        setDeck((d) => ({ ...d, index: 0 }));
      }
      if (e.key.toLowerCase() === 'b') setDeck((d) => ({ ...d, hidden: !d.hidden }));
      if (e.key.toLowerCase() === 'f') void toggleFullscreen();
      if (e.key === 'Escape') {
        setFallback(false);
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('fullscreenchange', change);
      window.removeEventListener('keydown', key);
    };
  }, [toggleFullscreen]);
  const simulate = (id: string) => {
    setSelected(id);
    setDeck((d) => command(d, id, count));
    setLabel(gestures.find((g) => g.id === id)!.name + ' · demo');
  };
  const slide = slides[deck.index] ?? slides[0];
  return (
    <div className="app">
      <header>
        <a className="brand" href="./" aria-label="Gesture Recognizer, inizio">
          <span className="brand-mark">g.</span> Gesture Recognizer
        </a>
        <span className="local">
          <i /> Sul tuo dispositivo
        </span>
        <a className="source" href="https://github.com/clagradi/Gesture-Recognizer">
          GitHub ↗
        </a>
      </header>
      <main>
        <div className="intro">
          <div>
            <p className="eyebrow">Presentazioni a mani libere</p>
            <h1>Parla con le mani.</h1>
            <p>
              Le tue slide. Sette gesti per guidarle.
              <br />
              Prova subito, oppure accendi la fotocamera.
            </p>
          </div>
          <div className="mode-switch" aria-label="Modalità">
            <button
              className={mode === 'demo' ? 'active' : ''}
              aria-pressed={mode === 'demo'}
              onClick={stop}
            >
              Demo
            </button>
            <button
              className={mode !== 'demo' ? 'active' : ''}
              aria-pressed={mode !== 'demo'}
              onClick={() => {
                if (mode === 'demo') void start();
              }}
            >
              Webcam
            </button>
          </div>
        </div>
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
        <div className="workspace">
          <section className="input-panel" aria-label="Riconoscimento">
            <div className="panel-top">
              <span>{mode === 'demo' ? 'Prova senza fotocamera' : 'Fotocamera'}</span>
              <span className="status">
                {mode === 'loading' ? 'Preparazione' : mode === 'camera' ? 'In diretta' : 'Demo'}
              </span>
            </div>
            <div className={'viewfinder ' + (mode === 'demo' ? 'is-demo' : '')}>
              <div
                className="camera-frame"
                style={
                  mode === 'camera'
                    ? { aspectRatio, width: 'min(100%, ' + aspectRatio * 100 + 'cqh)' }
                    : undefined
                }
              >
                <video
                  ref={video}
                  muted
                  playsInline
                  aria-label="Anteprima fotocamera"
                  hidden={mode === 'demo'}
                />
                {mode === 'demo' ? (
                  <HandPose id={selected} />
                ) : (
                  <svg className="skeleton" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
                    {connections.map(
                      ([a, b]) =>
                        landmarks[a] &&
                        landmarks[b] && (
                          <line
                            key={a + '-' + b}
                            x1={landmarks[a].x}
                            y1={landmarks[a].y}
                            x2={landmarks[b].x}
                            y2={landmarks[b].y}
                          />
                        ),
                    )}
                    {landmarks.map((p, i) => (
                      <circle key={i} cx={p.x} cy={p.y} r=".008" />
                    ))}
                  </svg>
                )}
              </div>
              {mode === 'loading' && <div className="loading">{label}</div>}
              <div className="finder-corner" />
              {mode === 'camera' && !landmarks.length && (
                <span className="view-caption">Inquadra la mano intera</span>
              )}
            </div>
            <div className="reading">
              <span aria-live="polite">{label}</span>
              {score !== null && <span className="score">Modello {Math.round(score * 100)}%</span>}
            </div>
            {mode === 'camera' && (
              <>
                <progress max="1" value={progress} aria-label="Mantieni il gesto per confermare" />
                <p className="hold">Mantieni il gesto per 0,65 s. Abbassa la mano prima di ripeterlo.</p>
              </>
            )}
            {mode === 'demo' ? (
              <p className="hint">Seleziona un gesto qui sotto per provarlo a fotocamera spenta.</p>
            ) : (
              <button className="stop" onClick={stop}>
                {mode === 'loading' ? 'Annulla avvio' : 'Spegni fotocamera'}
              </button>
            )}
          </section>
          <section
            ref={presentation}
            className={'deck-panel' + (fallback ? ' expanded' : '')}
            aria-label="Presentazione"
          >
            <div className="panel-top">
              <span>Presentazione</span>
              <span>{deck.paused ? 'Comandi sospesi' : 'Comandi attivi'}</span>
            </div>
            <div
              className={'slide ' + (images.length ? 'image-slide ' : '') + (deck.hidden ? 'blank' : '')}
              aria-live="polite"
            >
              {deck.hidden ? (
                <p>
                  Schermo oscurato
                  <br />
                  <small>
                    {deck.paused ? 'Riattiva i comandi o premi B.' : 'Apri il palmo per tornare.'}
                  </small>
                </p>
              ) : images.length ? (
                <img
                  src={images[deck.index]?.url}
                  alt={expanded ? 'Diapositiva ' + (deck.index + 1) : images[deck.index]?.name}
                  onError={() => setError('Impossibile leggere questa immagine. Scegli un altro file.')}
                />
              ) : (
                <>
                  <span className="slide-kicker">{slide.kicker}</span>
                  <h2>{slide.title}</h2>
                  <p>{slide.body}</p>
                  <div className="slide-shape" aria-hidden="true">
                    {['↗', '↔', '◒', '✳'][deck.index]}
                  </div>
                </>
              )}
            </div>
            <div className="deck-controls">
              <button
                aria-label="Diapositiva precedente"
                disabled={deck.index === 0}
                onClick={() => setDeck((d) => ({ ...d, index: Math.max(0, d.index - 1) }))}
              >
                ←
              </button>
              <span>
                Diapositiva {deck.index + 1} di {count}
              </span>
              <button
                aria-label="Diapositiva successiva"
                disabled={deck.index >= count - 1}
                onClick={() => setDeck((d) => ({ ...d, index: Math.min(count - 1, d.index + 1) }))}
              >
                →
              </button>
              <button className="reset" onClick={() => setDeck(initialDeck)}>
                Ricomincia
              </button>
              <button
                className="fullscreen"
                aria-label={expanded ? 'Esci dallo schermo intero' : 'Schermo intero'}
                onClick={() => void toggleFullscreen()}
              >
                {expanded ? '↙' : '⛶'}
              </button>
            </div>
            <div className="import-controls">
              <input
                ref={fileInput}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                aria-label="Scegli immagini delle slide"
                hidden
                onChange={(e) => {
                  loadImages(e.currentTarget.files);
                  e.currentTarget.value = '';
                }}
              />
              <button onClick={() => fileInput.current?.click()}>Importa slide</button>
              {images.length > 0 ? (
                <>
                  <span className="filename" title={images[deck.index]?.name}>
                    {images[deck.index]?.name}
                  </span>
                  <button
                    onClick={() => {
                      clearImages();
                      setImages([]);
                      setDeck(initialDeck);
                    }}
                  >
                    Torna alla demo
                  </button>
                </>
              ) : (
                <span>PNG, JPEG o WebP · ordine per nome</span>
              )}
            </div>
            <p className="keyboard-hint">← → naviga · B oscura · F schermo intero · Esc esci</p>
          </section>
        </div>
        <section className="gesture-list" aria-label="Sette gesti e comandi">
          <div className="section-heading">
            <h2>Il vocabolario della mano</h2>
            <p>
              {mode === 'demo'
                ? 'Tocca un gesto per provarne il comando.'
                : 'Usa la destra o la sinistra. Il modello riconosce entrambe.'}
            </p>
          </div>
          <div className="gestures">
            {gestures.map((g) => (
              <button
                key={g.id}
                disabled={mode !== 'demo'}
                aria-pressed={mode === 'demo' && selected === g.id}
                onClick={() => simulate(g.id)}
              >
                <span className="gesture-sign" aria-hidden="true">
                  <HandPose id={g.id} />
                </span>
                <strong>{g.name}</strong>
                <span>{g.action}</span>
              </button>
            ))}
          </div>
        </section>
        <footer>
          <p>Il video resta nel browser. Nessuna registrazione, nessun upload.</p>
          <p>MediaPipe riconosce una mano alla volta. Inquadrala per intero, con una buona luce.</p>
        </footer>
      </main>
    </div>
  );
}
