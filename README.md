# Gesture Recognizer

Un'applicazione web per il riconoscimento dei gesti delle mani in tempo reale utilizzando machine learning e la webcam.

## 🎯 Caratteristiche

- **Riconoscimento gesti in tempo reale**: Riconosce i gesti delle mani utilizzando TensorFlow.js e Handpose
- **Interfaccia responsiva**: Costruita con React e Material-UI
- **Dark Mode**: Tema scuro per una migliore esperienza visiva
- **Webcam integration**: Accesso alla webcam del dispositivo per l'analisi video
- **Indicatore di confidenza**: Mostra la percentuale di affidabilità del gesto riconosciuto

## 🚀 Tecnologie utilizzate

- **React 18**: Framework UI
- **TypeScript**: Type-safe development
- **TensorFlow.js**: Libreria ML per il browser
- **Handpose**: Modello pre-trained per il riconoscimento delle mani
- **Material-UI (MUI)**: Componenti UI professionali
- **Vite**: Fast build tool
- **Emotion**: CSS-in-JS styling

## 📦 Installazione

### Prerequisiti
- Node.js >= 16.x
- npm o yarn

### Passi di installazione

```bash
# Clone il repository
git clone <repository-url>
cd Gesture-Recognizer

# Installa le dipendenze
npm install

# Avvia il server di sviluppo
npm run dev
```

L'applicazione sarà disponibile su `http://localhost:5173`

## 🏗️ Struttura del Progetto

```
src/
├── components/
│   ├── BasicWebcam.tsx          # Componente webcam base
│   ├── GestureRecognizer.tsx     # Logica riconoscimento gesti
│   ├── HandLandmarkOverlay.tsx   # Overlay dei punti della mano
│   ├── SimpleWebcamTest.tsx      # Test webcam semplificato
│   ├── WebcamCapture.tsx         # Cattura video
│   └── WorkingWebcamCapture.tsx  # Versione funzionante
├── hooks/
│   ├── useGestureRecognition.ts  # Hook per il riconoscimento
│   └── useTheme.ts               # Hook per il tema scuro
├── App.tsx                       # Componente principale
└── main.tsx                      # Entry point
```

## 💻 Comandi disponibili

```bash
# Sviluppo
npm run dev          # Avvia server di sviluppo

# Build
npm run build        # Build per la produzione

# Linting
npm run lint         # Verifica il codice con ESLint

# Preview
npm run preview      # Anteprima della build di produzione
```

## 🎮 Utilizzo

1. Apri l'applicazione nel browser
2. Consenti l'accesso alla webcam
3. Posiziona la tua mano di fronte alla webcam
4. L'app rileverà e mostrerà i gesti riconosciuti in tempo reale

## 📝 Componenti Principali

### GestureRecognizer
Componente principale che gestisce il riconoscimento dei gesti della mano utilizzando il modello Handpose di TensorFlow.js

### HandLandmarkOverlay
Mostra graficamente i punti di riferimento della mano rilevati

### BasicWebcam
Componente per l'accesso e la visualizzazione del flusso video della webcam

## 🔧 Hook personalizzati

### useGestureRecognition
Hook che incapsula la logica del riconoscimento dei gesti

### useTheme
Hook per gestire il tema scuro/chiaro dell'applicazione

## 📄 Licenza

Questo progetto è disponibile sotto licenza MIT.

## 👨‍💻 Autore

Claudio

---

**Nota**: Per il corretto funzionamento, l'applicazione richiede HTTPS in produzione (necessario per accedere alla webcam).
