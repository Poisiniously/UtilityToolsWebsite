import { $ } from '../../src/shared/js/dom.js';

let timerInterval = null;
let alarmInterval = null;

let totalSeconds = 0;
let isRunning = false;
let isPaused = false;
let stopwatchMode = false;

let audioCtx = null;

const startStopBtn = $('#startStopBtn');
const resetBtn = $('#resetBtn');
const inputsDiv = $('#inputs');
const displayDiv = $('#display');
const timerBox = $('#timerBox');
const hrsInput = $('#hrs');
const minsInput = $('#mins');
const secsInput = $('#secs');

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function playZenChime() {
  ensureAudioContext();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const notes = [329.63, 440.0, 493.88, 659.25]; // Harmonic E-minor chord

  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    gain.gain.setValueAtTime(0, now + i * 0.12);
    gain.gain.linearRampToValueAtTime(0.15, now + i * 0.12 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 1.5);

    osc.start(now + i * 0.12);
    osc.stop(now + i * 0.12 + 1.5);
  });
}

function startAlarm() {
  timerBox.classList.add('alarm');
  playZenChime();
  alarmInterval = window.setInterval(playZenChime, 3000);
}

function stopAlarm() {
  window.clearInterval(alarmInterval);
  alarmInterval = null;
  timerBox.classList.remove('alarm');
}

function updateDisplay() {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;

  displayDiv.textContent =
    `${String(h).padStart(2, '0')}:` +
    `${String(m).padStart(2, '0')}:` +
    `${String(s).padStart(2, '0')}`;
}

function sanitizeInput(input, max) {
  const digits = input.value.replace(/\D/g, '').slice(0, 2);
  if (digits === '') {
    input.value = '';
    return;
  }
  const num = Math.min(max, Math.max(0, parseInt(digits, 10)));
  input.value = String(num);
}

function startTimer() {
  if (isRunning) return;
  ensureAudioContext();

  if (!isPaused) {
    const h = Math.max(0, parseInt(hrsInput.value, 10) || 0);
    const m = Math.max(0, parseInt(minsInput.value, 10) || 0);
    const s = Math.max(0, parseInt(secsInput.value, 10) || 0);

    totalSeconds = h * 3600 + m * 60 + s;
    stopwatchMode = totalSeconds === 0;
  }

  inputsDiv.hidden = true;
  displayDiv.hidden = false;
  updateDisplay();

  isRunning = true;
  isPaused = false;

  startStopBtn.textContent = 'Pause';
  startStopBtn.classList.add('running');

  timerInterval = window.setInterval(() => {
    if (stopwatchMode) {
      totalSeconds++;
      updateDisplay();
      return;
    }

    totalSeconds--;
    updateDisplay();

    if (totalSeconds <= 0) {
      window.clearInterval(timerInterval);
      timerInterval = null;
      isRunning = false;
      startStopBtn.hidden = true;
      startAlarm();
    }
  }, 1000);
}

function pauseTimer() {
  window.clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  isPaused = true;

  startStopBtn.textContent = 'Resume';
  startStopBtn.classList.remove('running');
}

function resetTimer() {
  window.clearInterval(timerInterval);
  timerInterval = null;
  stopAlarm();

  totalSeconds = 0;
  isRunning = false;
  isPaused = false;
  stopwatchMode = false;

  hrsInput.value = '';
  minsInput.value = '';
  secsInput.value = '';

  inputsDiv.hidden = false;
  displayDiv.hidden = true;

  startStopBtn.hidden = false;
  startStopBtn.textContent = 'Start';
  startStopBtn.classList.remove('running');
}

hrsInput.addEventListener('input', () => sanitizeInput(hrsInput, 99));
minsInput.addEventListener('input', () => sanitizeInput(minsInput, 59));
secsInput.addEventListener('input', () => sanitizeInput(secsInput, 59));

startStopBtn.addEventListener('click', () => {
  if (!isRunning) {
    startTimer();
  } else {
    pauseTimer();
  }
});

resetBtn.addEventListener('click', resetTimer);
