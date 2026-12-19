# Gesture Recognizer

**[Prova Gesture Recognizer senza webcam](https://gesture-recognizer-five.vercel.app/)**

Scegli **Pollice su** per passare alla seconda slide. Puoi provare tutti e sette i gesti nella demo, poi importare le tue slide e attivare la webcam. Il video e le immagini restano nel browser.

![Demo di Gesture Recognizer con la mano articolata, la presentazione e i sette comandi](docs/gesture-recognizer.png)

## Avvio

Richiede Node.js 22.12 o successivo. Consigliato Node.js 24.

```sh
npm ci
npm run dev
```

Al primo avvio o alla prima build, `scripts/assets.mjs` scarica il [modello Google MediaPipe](https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task) da 8 MB e ne verifica l’hash SHA-256. Conserva una copia locale fuori da Git. Le build successive riusano il modello verificato.

Apri l'indirizzo mostrato da Vite. Per accedere alla fotocamera servono HTTPS o localhost. La versione statica si genera con `npm run build` in `dist/` e si prova con `npm run preview`.

## Come usarlo

Seleziona un gesto nella demo per provarne il comando. Seleziona **Webcam** per concedere il permesso e caricare il modello. Mantieni il gesto per 650 ms con un punteggio del modello di almeno 0,65. Ogni posa produce un solo comando. Abbassa la mano per almeno 250 ms prima di ripetere lo stesso comando.

| Gesto | Comando |
| --- | --- |
| Palmo aperto | Mostra la presentazione |
| Pugno chiuso | Oscura lo schermo |
| Indice alzato | Torna alla prima slide |
| Pollice su | Slide successiva |
| Pollice giù | Slide precedente |
| Vittoria | Sospende o riattiva i comandi |
| Ti voglio bene | Va all'ultima slide |

**Importa slide** apre immagini PNG, JPEG o WebP locali, fino a 100 per volta. Vengono ordinate per nome naturale (`slide2` precede `slide10`). Nessun file viene caricato online. Il nome corrente resta visibile, i gesti guidano anche le slide importate e **Torna alla demo** rilascia gli URL temporanei.

Usa **Schermo intero** per espandere soltanto la presentazione. Premi Esc per uscire. Quando il browser non offre l’API fullscreen, viene usata una vista espansa nella pagina. Le frecce navigano, Home torna all’inizio, B oscura o mostra e F attiva lo schermo intero. I controlli della presentazione rimangono a portata della slide anche su mobile.

I pulsanti della presentazione permettono di navigare anche da tastiera o senza riconoscimento. La demo simula i comandi, non esegue inferenza e non mostra punteggi inventati.

## Riconoscimento e privacy

Usa il modello Gesture Recognizer di Google MediaPipe, con categorie e 21 landmark, per una mano destra o sinistra. Il video è specchiato insieme allo scheletro. Le coordinate del modello sono normalizzate. Il punteggio mostrato è quello del modello, non una misura di precisione validata.

Il browser carica il modello e WebAssembly dallo stesso sito solo quando avvii la webcam. L’SDK MediaPipe prova a inviare metriche di utilizzo a Google. La regola `connect-src 'self'` blocca le connessioni esterne, incluse quelle metriche. Il test video verifica che nessuna richiesta di rete esca dal sito. Mantieni questa regola quando pubblichi l’app. Il runtime include i file LICENSE e NOTICE in `dist/wasm/`.

La fotocamera si spegne quando la scheda passa in background. Annullamento, chiusura e avvii superati rilasciano le tracce video e le risorse del modello.

L'inferenza usa la CPU, fino a circa 15 fotogrammi al secondo, saltando i frame duplicati. Richiede un browser moderno con WebAssembly. Luce scarsa, occlusioni e mani fuori dall'inquadratura riducono la qualità. Questa è una demo interattiva, non un sistema per operazioni critiche o una libreria di accessibilità validata.

## Verifiche

```sh
npm run check
npx playwright install chromium
npm run test:browser
npm run test:model
```

`check` esegue lint, test unitari del filtro temporale e dei comandi, TypeScript e build. Il test browser avvia un server locale isolato, verifica la demo, i comandi, l'import e l'ordinamento dei file, la pulizia URL, schermo intero nativo e fallback con Esc, tastiera, il permesso negato, l'annullamento mentre il permesso è pendente e l'assenza di overflow su mobile. Non accede a una fotocamera reale. Screenshot generati in `.test-output/`.

`test:model` avvia la build compilata in Chromium. Scarica una [foto di riferimento di Google](https://storage.googleapis.com/mediapipe-assets/thumb_up.jpg), ne verifica l’hash e ne ricava due flussi video di prova, uno specchiato. Usa il modello reale per controllare i 21 punti, il gesto «Pollice su», l’avanzamento della slide e il rilascio del video sia allo spegnimento che alla disconnessione. Nessun dispositivo fisico viene aperto. La prova verifica questa posa specifica, senza misurare l’accuratezza sulle altre sei.

La CI esegue i controlli locali ed entrambe le prove in Chromium su Node.js 24. Dipendenze e artefatti generati sono esclusi da Git.

## Struttura

- `src/App.tsx` gestisce la presentazione, le immagini e i controlli.
- `src/useCamera.ts` gestisce il consenso, la sessione video e il riconoscimento.
- `src/gestures.ts` contiene comandi, filtro temporale e messaggi per gli errori.
- `src/gestures.test.ts` verifica comandi, soglia e rilascio del gesto.
- `scripts/browser-check.mjs` verifica i flussi nel browser.

Modello e documentazione di riferimento — [Google MediaPipe Gesture Recognizer](https://ai.google.dev/edge/mediapipe/solutions/vision/gesture_recognizer/web_js).
