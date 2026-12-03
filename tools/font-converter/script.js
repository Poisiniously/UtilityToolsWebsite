import { $, $$ } from '../../src/shared/js/dom.js';
import { copyToClipboard } from '../../src/shared/js/clipboard.js';
import { ALPHABET, fontMap, specialTransforms } from './fonts.js';

const textInput = $('#textInput');
const outputList = $('#outputList');
const filterBtns = $$('.filter-btn');

let activeFilter = 'all';

function convertText(input, mapString) {
  const mapArray = Array.from(mapString);
  return Array.from(input)
    .map((char) => {
      const idx = ALPHABET.indexOf(char);
      return idx !== -1 && mapArray[idx] ? mapArray[idx] : char;
    })
    .join('');
}

function createRow(name, content) {
  const row = document.createElement('div');
  row.className = 'font-row';

  const info = document.createElement('div');
  info.className = 'font-info';

  const nameEl = document.createElement('div');
  nameEl.className = 'font-name';
  nameEl.textContent = name;

  const previewEl = document.createElement('div');
  previewEl.className = 'font-preview';
  previewEl.textContent = content;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn-copy';
  btn.textContent = 'Copy';

  btn.addEventListener('click', async () => {
    const ok = await copyToClipboard(content);
    if (!ok) return;
    btn.textContent = 'Copied!';
    btn.classList.add('copied');
    window.setTimeout(() => {
      btn.textContent = 'Copy';
      btn.classList.remove('copied');
    }, 1200);
  });

  info.append(nameEl, previewEl);
  row.append(info, btn);
  outputList.appendChild(row);
}

function renderFonts() {
  outputList.innerHTML = '';
  const rawText = textInput.value;

  Object.values(fontMap).forEach((style) => {
    if (activeFilter !== 'all' && style.category !== activeFilter) return;
    const textToConvert = rawText !== '' ? rawText : style.name;
    createRow(style.name, convertText(textToConvert, style.map));
  });

  Object.values(specialTransforms).forEach((style) => {
    if (activeFilter !== 'all' && style.category !== activeFilter) return;
    const textToConvert = rawText !== '' ? rawText : style.name;
    createRow(style.name, style.fn(textToConvert));
  });
}

textInput.addEventListener('input', renderFonts);

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((el) => el.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    renderFonts();
  });
});

renderFonts();
