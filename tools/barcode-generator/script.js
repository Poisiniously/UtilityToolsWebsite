import { $ } from '../../src/shared/js/dom.js';

const input = $('#barcodeInput');
const container = $('#barcodeContainer');
const errorEl = $('#barcodeError');

function generate() {
  const val = input.value || ' ';
  try {
    window.JsBarcode('#barcode', val, {
      format: 'CODE128',
      lineColor: '#0d0714',
      width: 3,
      height: 100,
      displayValue: true,
    });
    container.hidden = false;
    errorEl.hidden = true;
    errorEl.textContent = '';
  } catch {
    container.hidden = true;
    errorEl.hidden = false;
    errorEl.textContent = 'Unsupported characters for Code 128. Please use standard ASCII characters.';
  }
}

input.addEventListener('input', generate);
generate();
