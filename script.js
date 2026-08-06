/* ==========================================================================
   Motor de la Presentación & Sintetizador Web Audio API - script.js
   ========================================================================== */

let currentSlide = 1;
const totalSlides = 7;

// Web Audio Context Singleton
let audioCtx = null;
let masterGain = null;
let isAudioEnabled = true;

// Active noise source reference for toggle
let activeNoiseNode = null;
let activeSynthOsc = null;
let activeSynthGain = null;
let activeSynthFilter = null;
let synthAnalyser = null;
let isSynthOn = false;
let currentSynthWave = 'sine';

// Quiz State
let quizIndex = 0;
const quizData = [
  {
    q: "¿Cómo se define físicamente la Frecuencia de una onda sonora?",
    opts: [
      "La intensidad o volumen en decibelios del sonido.",
      "El número de ciclos completos de la onda que ocurren en un segundo (Hz).",
      "El timbre particular producido por las cuerdas vocales.",
      "La velocidad a la que viaja la onda en el aire."
    ],
    answer: 1,
    explain: "¡Correcto! La frecuencia es el número de ciclos completos por segundo y se mide en Hercios (Hz)."
  },
  {
    q: "¿Cuál es la relación entre Frecuencia (fenómeno físico) y Tono (percepción)?",
    opts: [
      "La frecuencia es la medida objetiva; el tono es la percepción auditiva de grave/agudo.",
      "Son exactamente la misma propiedad física medida de forma distinta.",
      "El tono se mide en Hercios y la frecuencia en notas musicales.",
      "La frecuencia determina la amplitud y el tono la longitud de onda."
    ],
    answer: 0,
    explain: "¡Excelente! La frecuencia es el hecho físico; el tono es la percepción auditiva en el cerebro."
  },
  {
    q: "¿Qué caracteriza a un Tono Puro?",
    opts: [
      "Contiene una frecuencia fundamental y miles de armónicos impares.",
      "Es un ruido aleatorio que abarca todas las frecuencias por igual.",
      "Está compuesto por una sola frecuencia senoidal sin armónicos.",
      "Es un sonido imposible de reproducir sintéticamente."
    ],
    answer: 2,
    explain: "¡Muy bien! El tono puro se genera por una sola senoidal sin armónicos adicionales."
  },
  {
    q: "¿Cuál es el rango medio de frecuencias audibles para un ser humano sano?",
    opts: [
      "0 Hz a 1.000 Hz",
      "20 Hz a 20.000 Hz (20 kHz)",
      "100 Hz a 500.000 Hz",
      "20.000 Hz a 100.000 Hz"
    ],
    answer: 1,
    explain: "¡Correcto! El espectro humano audible va de los 20 Hz (graves) a los 20 kHz (agudos)."
  }
];

// Initialize application on DOM content loaded
document.addEventListener('DOMContentLoaded', () => {
  initSlidesNav();
  initOverviewGrid();
  initStaticWaveCanvas();
  initDynamicWaveSim();
  initQuiz();
  setupKeyboardControls();
});

// Initialize Audio Context on demand (user interaction safe)
function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.5;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// Slide Navigation Functions
function updateSlideState() {
  document.querySelectorAll('.slide').forEach((slide, idx) => {
    slide.classList.toggle('active', (idx + 1) === currentSlide);
  });

  document.getElementById('current-slide-num').textContent = currentSlide < 10 ? `0${currentSlide}` : currentSlide;
  document.getElementById('total-slides-num').textContent = totalSlides < 10 ? `0${totalSlides}` : totalSlides;
  
  const progressPercent = (currentSlide / totalSlides) * 100;
  document.getElementById('progress-bar').style.width = `${progressPercent}%`;

  // Stop any active continuous synth/noise when moving slides
  if (isSynthOn) toggleSynthMaster();
  stopNoise();
}

function goToSlide(slideNum) {
  if (slideNum >= 1 && slideNum <= totalSlides) {
    currentSlide = slideNum;
    updateSlideState();
    closeOverviewModal();
  }
}

function nextSlide() {
  if (currentSlide < totalSlides) {
    currentSlide++;
    updateSlideState();
  }
}

function prevSlide() {
  if (currentSlide > 1) {
    currentSlide--;
    updateSlideState();
  }
}

function setupKeyboardControls() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
      nextSlide();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      prevSlide();
    } else if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
    }
  });

  // Fullscreen button setup
  document.getElementById('btn-fullscreen').addEventListener('click', toggleFullscreen);
  document.getElementById('btn-overview').addEventListener('click', toggleOverviewModal);
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(err => {
      console.log(`Error al intentar pantalla completa: ${err.message}`);
    });
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }
}

function toggleOverviewModal() {
  const modal = document.getElementById('overview-modal');
  modal.classList.toggle('open');
}

function closeOverviewModal() {
  const modal = document.getElementById('overview-modal');
  modal.classList.remove('open');
}

function initSlidesNav() {
  updateSlideState();
}

function initOverviewGrid() {
  const gridNav = document.getElementById('slides-grid-nav');
  const slideTitles = [
    "Portada & Presentación",
    "¿Qué es la Frecuencia? (Hz)",
    "¿Qué es el Tono? (Graves vs Agudos)",
    "La Octava y Percepción Logarítmica",
    "Rango Auditivo Humano (20Hz - 20kHz)",
    "Laboratorio Sintetizador en Vivo",
    "Evaluación Interactiva & Conclusiones"
  ];

  gridNav.innerHTML = '';
  slideTitles.forEach((title, idx) => {
    const card = document.createElement('div');
    card.className = `thumb-card ${idx + 1 === currentSlide ? 'active-thumb' : ''}`;
    card.onclick = () => goToSlide(idx + 1);
    card.innerHTML = `
      <div class="thumb-num">Diapositiva ${idx + 1}</div>
      <div class="thumb-title">${title}</div>
    `;
    gridNav.appendChild(card);
  });
}

/* ==========================================================================
   Canvas Animation: Dynamic Frequency Simulator (Slide 2)
   ========================================================================== */
let simAnimId = null;
function initDynamicWaveSim() {
  const canvas = document.getElementById('canvas-wave-sim');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const slider = document.getElementById('slider-freq-sim');
  const label = document.getElementById('val-freq-sim');
  const btnPlay = document.getElementById('btn-play-sim-tone');

  let time = 0;

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const freq = parseFloat(slider.value);
    const actualPitch = Math.round(220 + freq * 20);
    label.textContent = `${freq} Hz (simulados)`;
    if (btnPlay) {
      btnPlay.textContent = `🔊 Escuchar Tono (${actualPitch} Hz)`;
    }

    // Draw background grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();

    // Draw Sine Wave
    ctx.beginPath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#00f2fe';
    
    for (let x = 0; x < canvas.width; x++) {
      const angle = (x / canvas.width) * Math.PI * 2 * freq + time;
      const y = (canvas.height / 2) + Math.sin(angle) * 55;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Draw compression dots preview at the bottom
    const dotsY = canvas.height - 25;
    for (let i = 0; i < 40; i++) {
      const posX = (i / 40) * canvas.width;
      const density = Math.sin((posX / canvas.width) * Math.PI * 2 * freq + time);
      const offsetX = density * 12;
      ctx.fillStyle = `rgba(0, 242, 254, ${0.4 + density * 0.4})`;
      ctx.beginPath();
      ctx.arc(posX + offsetX, dotsY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    time += 0.05 * (freq / 5);
    simAnimId = requestAnimationFrame(render);
  }

  render();

  btnPlay.onclick = () => {
    const val = parseFloat(slider.value);
    const actualPitch = 220 + val * 20; // Map slider value to audible frequency
    playSineTone(actualPitch, 1.2);
  };
}

/* Static Wave Shape Drawers (Slide 4) */
function initStaticWaveCanvas() {
  drawStaticWave('canvas-sine-shape', 'sine');
  drawStaticWave('canvas-square-shape', 'square');
}

function drawStaticWave(canvasId, type) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = type === 'sine' ? '#00f2fe' : '#ffb703';
  ctx.beginPath();

  const midY = canvas.height / 2;
  const amp = 30;

  for (let x = 0; x < canvas.width; x++) {
    let y = midY;
    const t = (x / canvas.width) * Math.PI * 4;
    if (type === 'sine') {
      y = midY + Math.sin(t) * amp;
    } else {
      y = midY + (Math.sin(t) >= 0 ? -amp : amp);
    }

    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

/* ==========================================================================
   Web Audio API Sound Engine Functions
   ========================================================================== */

function playSineTone(freq, duration = 1.0) {
  if (!isAudioEnabled) return;
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);

  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function playWaveType(type) {
  if (!isAudioEnabled) return;
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(440, ctx.currentTime);

  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.5);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start();
  osc.stop(ctx.currentTime + 1.5);
}

function playSingleFreq(freq) {
  playSineTone(freq, 0.8);
}

function playHarmonicChord() {
  if (!isAudioEnabled) return;
  const freqs = [220, 440, 660, 880];
  freqs.forEach(f => playSineTone(f, 2.0));
}

function playOctaveNote(freq, noteName) {
  playSineTone(freq, 1.2);
}

function playOctaveSequence() {
  if (!isAudioEnabled) return;
  const notes = [110, 220, 440, 880, 1760];
  notes.forEach((f, idx) => {
    setTimeout(() => playSineTone(f, 0.8), idx * 400);
  });
}

/* Noise Generators (Slide 8) */
function toggleNoise(type) {
  if (activeNoiseNode) {
    stopNoise();
    return;
  }
  if (!isAudioEnabled) return;

  const ctx = getAudioContext();
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  if (type === 'white') {
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  } else if (type === 'pink') {
    // Paul Kellet's 7-stage filter algorithm for accurate pink noise (-3dB/octave)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      let white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      data[i] *= 0.11; // scale volume
      b6 = white * 0.115926;
    }
  }

  const noiseNode = ctx.createBufferSource();
  noiseNode.buffer = buffer;
  noiseNode.loop = true;

  const gain = ctx.createGain();
  gain.gain.value = 0.2;

  noiseNode.connect(gain);
  gain.connect(masterGain);
  noiseNode.start();

  activeNoiseNode = { source: noiseNode, gain: gain };

  // Update button states
  const btnWhite = document.getElementById('btn-white-noise');
  const btnPink = document.getElementById('btn-pink-noise');
  if (type === 'white') btnWhite.querySelector('span').textContent = '⏹ Detener Ruido Blanco';
  if (type === 'pink') btnPink.querySelector('span').textContent = '⏹ Detener Ruido Rosa';
}

function stopNoise() {
  if (activeNoiseNode) {
    try {
      activeNoiseNode.source.stop();
      activeNoiseNode.source.disconnect();
    } catch(e) {}
    activeNoiseNode = null;
  }
  const btnWhite = document.getElementById('btn-white-noise');
  const btnPink = document.getElementById('btn-pink-noise');
  if (btnWhite) btnWhite.querySelector('span').textContent = '▶ Reproducir Ruido Blanco';
  if (btnPink) btnPink.querySelector('span').textContent = '▶ Reproducir Ruido Rosa';
}

/* Synth Lab Master (Slide 9) */
function toggleSynthMaster() {
  if (isSynthOn) {
    // Turn off
    if (activeSynthOsc) {
      activeSynthOsc.stop();
      activeSynthOsc.disconnect();
      activeSynthOsc = null;
    }
    isSynthOn = false;
    document.getElementById('synth-led').classList.remove('on');
    document.getElementById('synth-status-msg').textContent = 'Sintetizador apagado';
    document.getElementById('btn-synth-toggle').querySelector('span').textContent = '⚡ Encender Sintetizador';
  } else {
    // Turn on
    const ctx = getAudioContext();
    activeSynthOsc = ctx.createOscillator();
    activeSynthGain = ctx.createGain();
    activeSynthFilter = ctx.createBiquadFilter();
    synthAnalyser = ctx.createAnalyser();

    const freqInput = parseFloat(document.getElementById('synth-freq').value);
    const filterInput = parseFloat(document.getElementById('synth-filter').value);

    activeSynthOsc.type = currentSynthWave;
    activeSynthOsc.frequency.setValueAtTime(freqInput, ctx.currentTime);

    activeSynthFilter.type = 'lowpass';
    activeSynthFilter.frequency.setValueAtTime(filterInput, ctx.currentTime);

    activeSynthGain.gain.value = 0.3;

    activeSynthOsc.connect(activeSynthFilter);
    activeSynthFilter.connect(synthAnalyser);
    synthAnalyser.connect(masterGain);

    activeSynthOsc.start();
    isSynthOn = true;

    document.getElementById('synth-led').classList.add('on');
    document.getElementById('synth-status-msg').textContent = 'Sintetizador transmitiendo audio';
    document.getElementById('btn-synth-toggle').querySelector('span').textContent = '⏹ Apagar Sintetizador';

    // Start oscilloscope render loop
    renderSynthOscilloscope();
  }
}

function setSynthWave(waveType, btnElement) {
  currentSynthWave = waveType;
  document.querySelectorAll('.btn-toggle').forEach(b => b.classList.remove('active'));
  btnElement.classList.add('active');

  if (activeSynthOsc) {
    activeSynthOsc.type = waveType;
  }
}

// Update slider values dynamically
document.addEventListener('input', (e) => {
  if (e.target.id === 'synth-freq') {
    const val = e.target.value;
    document.getElementById('synth-freq-val').textContent = `${val} Hz`;
    if (activeSynthOsc && audioCtx) {
      activeSynthOsc.frequency.setValueAtTime(parseFloat(val), audioCtx.currentTime);
    }
  } else if (e.target.id === 'synth-filter') {
    const val = e.target.value;
    document.getElementById('synth-filter-val').textContent = `${val} Hz`;
    if (activeSynthFilter && audioCtx) {
      activeSynthFilter.frequency.setValueAtTime(parseFloat(val), audioCtx.currentTime);
    }
  }
});

function renderSynthOscilloscope() {
  const canvas = document.getElementById('canvas-synth-scope');
  if (!canvas || !synthAnalyser || !isSynthOn) return;

  const ctx = canvas.getContext('2d');
  const bufferLength = synthAnalyser.fftSize;
  const dataArray = new Uint8Array(bufferLength);

  function draw() {
    if (!isSynthOn) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    requestAnimationFrame(draw);

    synthAnalyser.getByteTimeDomainData(dataArray);
    ctx.fillStyle = 'rgba(9, 13, 22, 0.4)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#00f2fe';
    ctx.beginPath();

    const sliceWidth = canvas.width * 1.0 / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      const v = dataArray[i] / 128.0;
      const y = v * canvas.height / 2;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);

      x += sliceWidth;
    }

    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
  }

  draw();
}

/* ==========================================================================
   Quiz Logic (Slide 10)
   ========================================================================== */
function initQuiz() {
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const qData = quizData[quizIndex];
  const titleEl = document.getElementById('quiz-q-title');
  const textEl = document.getElementById('quiz-q-text');
  const optsEl = document.getElementById('quiz-options');
  const feedbackEl = document.getElementById('quiz-feedback');

  if (!titleEl) return;

  titleEl.textContent = `Pregunta ${quizIndex + 1} de ${quizData.length}`;
  textEl.textContent = qData.q;
  feedbackEl.textContent = '';
  optsEl.innerHTML = '';

  qData.opts.forEach((optText, idx) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-opt-btn';
    btn.textContent = `${String.fromCharCode(65 + idx)}) ${optText}`;
    btn.onclick = () => checkQuizAnswer(idx, btn);
    optsEl.appendChild(btn);
  });
}

function checkQuizAnswer(selectedIdx, btnElement) {
  const qData = quizData[quizIndex];
  const feedbackEl = document.getElementById('quiz-feedback');
  const allBtns = document.querySelectorAll('.quiz-opt-btn');

  allBtns.forEach(b => b.disabled = true);

  if (selectedIdx === qData.answer) {
    btnElement.classList.add('correct');
    feedbackEl.style.color = '#00e676';
    feedbackEl.textContent = qData.explain;
  } else {
    btnElement.classList.add('incorrect');
    allBtns[qData.answer].classList.add('correct');
    feedbackEl.style.color = '#ff007f';
    feedbackEl.textContent = `❌ Respuesta incorrecta. La respuesta correcta era la opción ${String.fromCharCode(65 + qData.answer)}.`;
  }

  // Next question button after 2.5s
  setTimeout(() => {
    quizIndex = (quizIndex + 1) % quizData.length;
    renderQuizQuestion();
  }, 3500);
}
