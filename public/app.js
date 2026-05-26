const audioCtx = new AudioContext();

let audio = new Audio();
let source = null;

const selectedSong = localStorage.getItem("selectedSong");

// Create a bass boost filter
const bassFilter =
  audioCtx.createBiquadFilter();

bassFilter.type = "lowshelf";
bassFilter.frequency.value = 200;
bassFilter.gain.value = 0;

//Create a treble boost filter
const trebleFilter =
  audioCtx.createBiquadFilter();

trebleFilter.type = "highshelf";
trebleFilter.frequency.value = 2000;
trebleFilter.gain.value = 0;

//create fake reverb effect
const delay = audioCtx.createDelay();
delay.delayTime.value = 0.07;

const feedback = audioCtx.createGain();
feedback.gain.value = 0.35;

delay.connect(feedback);
feedback.connect(delay);

const dryGain = audioCtx.createGain();
const wetGain = audioCtx.createGain();

dryGain.gain.value = 0.7;
wetGain.gain.value = 0.3;

//compression
const compressor = audioCtx.createDynamicsCompressor();
compressor.threshold.value = -24;   // when compression starts
compressor.knee.value = 30;        // smoothness of compression
compressor.ratio.value = 12;       // strength
compressor.attack.value = 0.003;   // how fast it reacts
compressor.release.value = 0.25;   // how fast it stops


//analyzer
const analyser =
  audioCtx.createAnalyser();


// Set FFT size for better resolution
analyser.fftSize = 2048;

const canvas =
  document.getElementById("visualizer");

const ctx = canvas.getContext("2d");

const bufferLength = 256;
  //analyser.frequencyBinCount;

const dataArray =
  new Uint8Array(bufferLength);


// store previous frame values outside the function
const smoothedData = new Uint8Array(bufferLength);

function drawVisualizer() {
  requestAnimationFrame(drawVisualizer);

  analyser.getByteFrequencyData(dataArray);

  // slightly darker fade = smoother motion
  ctx.fillStyle = "rgba(5, 5, 10, 0.4)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // IMPORTANT: force fill regardless of buffer length
  const step = canvas.width / bufferLength;

  for (let i = 0; i < bufferLength; i++) {

    smoothedData[i] += (dataArray[i] - smoothedData[i]) * 0.2;

    const value = smoothedData[i];
    const barHeight = value * 1.6;

    const x = i * step;

    // muted palette (non-neon, slightly warm/dark)
    ctx.fillStyle = `rgb(
      ${30 + value * 0.9},
      ${25 + value * 0.5},
      ${35 + value * 0.8}
    )`;

    ctx.fillRect(
      x,
      canvas.height - barHeight,
      step + 1, 
      barHeight
    );
  }
}

//load song
function loadSong(url) {
  audio.src = url;

  audio.play();
  audioCtx.resume();

  initAudioGraph();

  drawVisualizer();
}
let isGraphInitialized = false;

function initAudioGraph() {
  if (isGraphInitialized) return;

  source = audioCtx.createMediaElementSource(audio);

  // --------------------
  // SOURCE → EQ → ANALYSER
  // --------------------
  source.connect(bassFilter);
  source.connect(trebleFilter);

  bassFilter.connect(analyser);
  trebleFilter.connect(analyser);

  // --------------------
  // ANALYSER → SPLIT
  // --------------------
  analyser.connect(dryGain);
  analyser.connect(delay);

  // --------------------
  // REVERB CHAIN (WET)
  // --------------------
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wetGain);

  // --------------------
  // MIX → COMPRESSOR
  // --------------------
  dryGain.connect(compressor);
  wetGain.connect(compressor);

  // --------------------
  // OUTPUT
  // --------------------
  compressor.connect(audioCtx.destination);

  isGraphInitialized = true;
}

// Event Listeners
document
  .getElementById("fileInput")
  .addEventListener("change", (e) => {

    const file = e.target.files[0];
    if (!file) return;

    const url = URL.createObjectURL(file);

    audio.src = url;

    audio.play();
    audioCtx.resume();

    initAudioGraph();

    drawVisualizer();
});

document
  .getElementById("playBtn")
  .addEventListener("click", async () => {

    await audioCtx.resume();

    audio.play();
    drawVisualizer();

    console.log("Playing");
});

document
  .getElementById("bassSlider")
  .addEventListener("input", (e) => {

    bassFilter.gain.value = e.target.value;
});

document
    .getElementById("trebleSlider")
    .addEventListener("input", (e) => {

      trebleFilter.gain.value = e.target.value;
});

document
  .getElementById("stopBtn")
  .addEventListener("click", () => {
    audio.pause();
    audio.currentTime = 0;
    console.log("Stopped");});


document
  .getElementById("reverbSlider")
  .addEventListener("input", (e) => {

    const value = e.target.value / 100;

    // dry/wet balance
    dryGain.gain.value = 1 - value;
    wetGain.gain.value = value;
  });

window.addEventListener("load", () => {
  if (selectedSong) {
    loadSong(selectedSong);
  }
});

document.getElementById("compressorSlider").addEventListener("input", (e) => {
  const v = e.target.value / 100;

  compressor.ratio.value = 1 + v * 19; // 1 → 20
});


//canvas scaling
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = 300; // or window.innerHeight * 0.4
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();