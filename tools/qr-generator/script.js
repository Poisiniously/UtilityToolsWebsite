import { $, downloadDataUrl } from '../../src/shared/js/dom.js';
import { showToast } from '../../src/shared/js/toast.js';

const textarea = $('#textInput');
const downloadBtn = $('#downloadBtn');
const clearBtn = $('#clearBtn');
const emptyState = $('#emptyState');
const qrcodeContainer = $('#qrcodeContainer');
const qrDiv = $('#qrcode');

let currentText = '';
let debounceId = null;

function generateQR(text) {
  if (!text) {
    emptyState.hidden = false;
    qrcodeContainer.hidden = true;
    downloadBtn.disabled = true;
    currentText = '';
    return;
  }

  emptyState.hidden = true;
  qrcodeContainer.hidden = false;
  qrDiv.innerHTML = '';

  new window.QRCode(qrDiv, {
    text,
    width: 240,
    height: 240,
    colorDark: '#000000',
    colorLight: '#ffffff',
    correctLevel: window.QRCode.CorrectLevel.H,
  });

  currentText = text;
  downloadBtn.disabled = false;
}

function downloadQR() {
  if (!currentText) return;

  const canvas = qrDiv.querySelector('canvas');
  if (canvas) {
    downloadDataUrl(canvas.toDataURL('image/png', 1.0), 'qrcode.png');
    showToast('QR code downloaded', 'success');
    return;
  }

  const img = qrDiv.querySelector('img');
  if (img && img.src) {
    downloadDataUrl(img.src, 'qrcode.png');
    showToast('QR code downloaded', 'success');
  }
}

textarea.addEventListener('input', () => {
  window.clearTimeout(debounceId);
  debounceId = window.setTimeout(() => {
    generateQR(textarea.value.trim());
  }, 250);
});

clearBtn.addEventListener('click', () => {
  textarea.value = '';
  generateQR('');
  textarea.focus();
});

downloadBtn.addEventListener('click', downloadQR);
