import { $ } from '../../src/shared/js/dom.js';
import { copyToClipboard } from '../../src/shared/js/clipboard.js';
import { showToast } from '../../src/shared/js/toast.js';

const textarea = $('#textInput');

const actions = {
  'remove-line-breaks': () => {
    textarea.value = textarea.value.replace(/\r?\n|\r/g, ' ').replace(/\s+/g, ' ').trim();
    showToast('Line breaks removed', 'info');
  },
  'remove-spaces': () => {
    textarea.value = textarea.value.replace(/\s+/g, ' ').trim();
    showToast('Extra spaces removed', 'info');
  },
  uppercase: () => {
    textarea.value = textarea.value.toUpperCase();
  },
  lowercase: () => {
    textarea.value = textarea.value.toLowerCase();
  },
  'strip-html': () => {
    textarea.value = textarea.value.replace(/<\/?[^>]+(>|$)/g, '');
    showToast('HTML tags stripped', 'info');
  },
  clear: () => {
    textarea.value = '';
    textarea.focus();
  },
  copy: async () => {
    if (!textarea.value.trim()) {
      showToast('Nothing to copy!', 'error');
      return;
    }
    const ok = await copyToClipboard(textarea.value);
    showToast(ok ? 'Copied to clipboard!' : 'Error during copying.', ok ? 'success' : 'error');
  },
};

document.querySelector('.button-grid').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;
  const handler = actions[btn.dataset.action];
  if (handler) handler();
});
