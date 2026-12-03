import { $ } from '../../src/shared/js/dom.js';

const categoryEl = $('#category');
const fromEl = $('#fromUnit');
const toEl = $('#toUnit');
const valueEl = $('#value');
const swapBtn = $('#swapBtn');
const resultValueEl = $('#resultValue');
const resultDetailEl = $('#resultDetail');
const precisionEl = $('#precision');
const historyEl = $('#history');
const loadErrorEl = $('#loadError');

let unitsData = {};
let historyData = [];
let isRestoring = false;

async function loadUnits() {
  try {
    const response = await fetch('units.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    unitsData = await response.json();
    init();
  } catch (err) {
    console.error('Error loading units.json:', err);
    loadErrorEl.hidden = false;
    loadErrorEl.textContent =
      'Could not load units.json. Please ensure the file is in the same directory and served over HTTP.';
  }
}

function init() {
  categoryEl.innerHTML = '';
  const categories = Object.keys(unitsData);

  categories.forEach((key) => {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = key;
    categoryEl.appendChild(opt);
  });

  if (categories.length > 0) {
    categoryEl.value = categories[0];
    populateUnits(categories[0]);
  }

  resultValueEl.textContent = '—';
  resultDetailEl.textContent = 'Ready to convert';
}

function populateUnits(cat) {
  fromEl.innerHTML = '';
  toEl.innerHTML = '';
  const currentCategory = unitsData[cat];
  if (!currentCategory) return;

  Object.keys(currentCategory).forEach((unit) => {
    if (unit === 'special') return;
    const opt1 = document.createElement('option');
    opt1.value = unit;
    opt1.textContent = unit;
    fromEl.appendChild(opt1);

    toEl.appendChild(opt1.cloneNode(true));
  });

  fromEl.value = fromEl.options[0]?.value || '';
  toEl.value = toEl.options[1]?.value || fromEl.value;
}

function tempToK(v, unit) {
  const n = Number(v);
  if (unit === 'K') return n;
  if (unit === '°C') return n + 273.15;
  if (unit === '°F') return ((n - 32) * 5) / 9 + 273.15;
  return n;
}

function kToTemp(k, unit) {
  if (unit === 'K') return k;
  if (unit === '°C') return k - 273.15;
  if (unit === '°F') return ((k - 273.15) * 9) / 5 + 32;
  return k;
}

function convert(cat, from, to, val) {
  const currentCategory = unitsData[cat];
  if (!currentCategory) return NaN;

  if (currentCategory.special) {
    return kToTemp(tempToK(val, from), to);
  }
  return (Number(val) * currentCategory[from]) / currentCategory[to];
}

function showResult(rawVal, val, from, to) {
  const prec = Number(precisionEl.value);
  const formatted = Number(rawVal).toLocaleString('en-US', {
    maximumFractionDigits: prec,
  });

  resultValueEl.style.opacity = '0';
  window.setTimeout(() => {
    resultValueEl.textContent = formatted;
    resultValueEl.style.opacity = '1';
  }, 50);

  resultDetailEl.textContent = `${val} ${from} → ${to}`;
  return formatted;
}

function doConvert(skipHistory = false) {
  const cat = categoryEl.value;
  const from = fromEl.value;
  const to = toEl.value;

  const trimmed = valueEl.value.trim();
  const val = trimmed === '' ? 1 : Number(trimmed);

  if (Number.isNaN(val)) {
    resultValueEl.textContent = '—';
    resultDetailEl.textContent = 'Ready to convert';
    return;
  }

  const rawResult = convert(cat, from, to, val);
  const displayVal = trimmed === '' ? '1' : val;
  const formattedStr = showResult(rawResult, displayVal, from, to);

  if (!skipHistory && !isRestoring && trimmed !== '') {
    pushHistory({ cat, from, to, input: displayVal, output: formattedStr });
  }
}

function pushHistory(item) {
  const latest = historyData[0];
  if (
    latest &&
    latest.cat === item.cat &&
    latest.from === item.from &&
    latest.to === item.to &&
    latest.input === item.input
  ) {
    return;
  }

  historyData.unshift(item);
  if (historyData.length > 8) historyData.pop();
  renderHistory();
}

function renderHistory() {
  historyEl.innerHTML = '';

  historyData.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'hist-item';
    row.title = `${item.cat} • Click to restore`;

    const inputEl = document.createElement('strong');
    inputEl.textContent = `${item.input} ${item.from}`;

    const outputEl = document.createElement('span');
    outputEl.className = 'hist-output';
    outputEl.textContent = `→ ${item.output} ${item.to}`;

    row.append(inputEl, outputEl);

    row.addEventListener('click', () => {
      isRestoring = true;
      categoryEl.value = item.cat;
      populateUnits(item.cat);
      fromEl.value = item.from;
      toEl.value = item.to;
      valueEl.value = item.input;
      doConvert(true);
      isRestoring = false;
    });

    historyEl.appendChild(row);
  });
}

swapBtn.addEventListener('click', () => {
  const temp = fromEl.value;
  fromEl.value = toEl.value;
  toEl.value = temp;
  doConvert(false);
});

categoryEl.addEventListener('change', () => {
  populateUnits(categoryEl.value);
  doConvert(true);
});

precisionEl.addEventListener('change', () => doConvert(true));
valueEl.addEventListener('input', () => doConvert(true));
fromEl.addEventListener('change', () => doConvert(false));
toEl.addEventListener('change', () => doConvert(false));

loadUnits();
