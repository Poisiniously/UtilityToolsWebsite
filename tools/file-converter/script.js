import { $, downloadBlob } from '../../src/shared/js/dom.js';
import { showToast } from '../../src/shared/js/toast.js';

const drop = $('#drop');
const fileInput = $('#fileInput');
const fileInfo = $('#fileInfo');
const fileName = $('#fileName');
const fileSize = $('#fileSize');
const format = $('#format');
const convertBtn = $('#convertBtn');
const downloadBtn = $('#downloadBtn');

let currentFile = null;
let currentBlob = null;

const TEXT_FORMATS = ['txt', 'md', 'json', 'csv', 'html', 'xml', 'js', 'ts', 'css', 'yaml', 'yml', 'svg', 'docx', 'odt'];
const IMAGE_FORMATS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'ico', 'svg', 'heic', 'heif'];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

function getExtension(filename) {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(idx + 1).toLowerCase() : '';
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function registerFile(file) {
  if (!file) return;
  if (file.size > MAX_FILE_SIZE) {
    showToast('Please choose a file smaller than 50 MB.', 'error');
    fileInput.value = '';
    return;
  }

  currentFile = file;
  currentBlob = null;
  const extension = getExtension(file.name);

  fileInfo.hidden = false;
  downloadBtn.hidden = true;
  fileName.textContent = file.name;
  fileSize.textContent = `${(file.size / 1024).toFixed(1)} KB`;
  format.innerHTML = '';

  let availableTargets = [];

  if (['heic', 'heif'].includes(extension)) {
    availableTargets = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
  } else if (extension === 'docx') {
    availableTargets = ['html', 'txt'];
  } else if (extension === 'odt') {
    availableTargets = ['txt'];
  } else if (extension === 'svg') {
    availableTargets = [...new Set([...IMAGE_FORMATS, ...TEXT_FORMATS])].filter(
      (f) => f !== 'svg' && !['heic', 'heif', 'docx', 'odt'].includes(f),
    );
  } else if (IMAGE_FORMATS.includes(extension)) {
    availableTargets = IMAGE_FORMATS.filter((f) => f !== extension && !['heic', 'heif'].includes(f));
  } else {
    availableTargets = TEXT_FORMATS.filter((f) => f !== extension && !['docx', 'odt'].includes(f));
    if (availableTargets.length === TEXT_FORMATS.length - 2) {
      availableTargets = TEXT_FORMATS.filter((f) => !['docx', 'odt'].includes(f));
    }
  }

  if (availableTargets.length === 0) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'No supported target format';
    format.appendChild(option);
    convertBtn.disabled = true;
    return;
  }

  convertBtn.disabled = false;
  availableTargets.forEach((type) => {
    const option = document.createElement('option');
    option.value = type;
    option.textContent = type.toUpperCase();
    format.appendChild(option);
  });
}

// 1. HEIC / HEIF
async function convertHeic(target) {
  if (typeof window.heic2any === 'undefined') {
    throw new Error('HEIC library not loaded');
  }
  const mimeType = target === 'jpg' ? 'image/jpeg' : `image/${target}`;
  const converted = await window.heic2any({ blob: currentFile, toType: mimeType, quality: 0.95 });
  currentBlob = Array.isArray(converted) ? converted[0] : converted;
  downloadBtn.hidden = false;
}

// 2. DOCX & ODT
async function convertAdvancedDocs(ext, target) {
  let output = '';
  let mime = 'text/plain';

  if (ext === 'docx') {
    if (typeof window.mammoth === 'undefined') {
      throw new Error('DOCX support library is unavailable.');
    }
    const arrayBuffer = await currentFile.arrayBuffer();
    if (target === 'html') {
      const result = await window.mammoth.convertToHtml({ arrayBuffer });
      output = result.value;
      mime = 'text/html';
    } else if (target === 'txt') {
      const result = await window.mammoth.extractRawText({ arrayBuffer });
      output = result.value;
    }
  } else if (ext === 'odt' && target === 'txt') {
    if (typeof window.JSZip === 'undefined') {
      throw new Error('ODT support library is unavailable.');
    }
    const zip = await window.JSZip.loadAsync(currentFile);
    const contentFile = zip.file('content.xml');
    if (!contentFile) throw new Error('This ODT file has no content.xml document.');
    const xml = await contentFile.async('string');
    const documentXml = new DOMParser().parseFromString(xml, 'application/xml');
    if (documentXml.querySelector('parsererror')) {
      throw new Error('The ODT document contains invalid XML.');
    }
    output = Array.from(documentXml.getElementsByTagName('*'))
      .filter((node) => node.localName === 'p' || node.localName === 'h')
      .map((node) => node.textContent || '')
      .join('\n');
  }

  currentBlob = new Blob([output], { type: mime });
  downloadBtn.hidden = false;
}

// Remove active content and external references before rendering user-supplied SVG files.
function sanitizeSvg(svgText) {
  const parsed = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  if (parsed.querySelector('parsererror') || !parsed.documentElement || parsed.documentElement.localName !== 'svg') {
    throw new Error('The selected SVG is invalid.');
  }

  parsed.querySelectorAll('script, style, foreignObject, iframe, object, embed, audio, video').forEach((node) => {
    node.remove();
  });

  parsed.querySelectorAll('*').forEach((node) => {
    Array.from(node.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();
      if (name.startsWith('on')) {
        node.removeAttribute(attribute.name);
      } else if (
        (name === 'href' || name === 'xlink:href') &&
        value !== '' &&
        !/^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(value)
      ) {
        node.removeAttribute(attribute.name);
      } else if (/url\s*\(|expression\s*\(|@import/i.test(value)) {
        node.removeAttribute(attribute.name);
      }
    });
  });

  return new XMLSerializer().serializeToString(parsed.documentElement);
}

// 3. Image Rasterization
function convertImage(ext, target) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width || 800;
        canvas.height = img.height || 800;
        const ctx = canvas.getContext('2d');

        if (['jpg', 'jpeg', 'bmp'].includes(target)) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);

        const mimeType = target === 'jpg' ? 'image/jpeg' : `image/${target}`;
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('This image format is not supported by the browser.'));
              return;
            }
            currentBlob = blob;
            downloadBtn.hidden = false;
            resolve();
          },
          mimeType,
          0.95,
        );
      };
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));

    if (ext === 'svg') {
      const textReader = new FileReader();
      textReader.onload = (evt) => {
        try {
          const safeSvg = sanitizeSvg(evt.target.result);
          const svgBlob = new Blob([safeSvg], { type: 'image/svg+xml;charset=utf-8' });
          reader.readAsDataURL(svgBlob);
        } catch (error) {
          reject(error);
        }
      };
      textReader.onerror = () => reject(new Error('Failed to read SVG file.'));
      textReader.readAsText(currentFile);
    } else {
      reader.readAsDataURL(currentFile);
    }
  });
}

function textToSvg(text) {
  const safeText = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const lines = safeText.split('\n');
  const lineHeight = 20;
  const padding = 30;
  const height = lines.length * lineHeight + padding * 2;
  const maxLineLen = Math.max(...lines.map((l) => l.length), 10);
  const width = maxLineLen * 9.5 + padding * 2;

  const svgLines = lines
    .map(
      (line, i) =>
        `<text x="${padding}" y="${padding + (i + 1) * lineHeight}" font-family="monospace" font-size="14" fill="#f4f4ff">${line}</text>`,
    )
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="background-color: #0d0714;">\n${svgLines}\n</svg>`;
}

function convertImageToSvg() {
  return new Promise((resolve, reject) => {
    const imgReader = new FileReader();
    imgReader.onload = (event) => {
      const base64Data = event.target.result;
      const tempImg = new Image();
      tempImg.onload = () => {
        const svgOutput = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${tempImg.width} ${tempImg.height}" width="${tempImg.width}" height="${tempImg.height}">\n  <image width="${tempImg.width}" height="${tempImg.height}" href="${base64Data}" xlink:href="${base64Data}"/>\n</svg>`;
        currentBlob = new Blob([svgOutput], { type: 'image/svg+xml' });
        downloadBtn.hidden = false;
        resolve();
      };
      tempImg.onerror = () => reject(new Error('Could not decode image for SVG conversion.'));
      tempImg.src = base64Data;
    };
    imgReader.onerror = () => reject(new Error('Failed to read image file.'));
    imgReader.readAsDataURL(currentFile);
  });
}

// 4. Standard Text & Code Conversion
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === ',' && !quoted) {
      row.push(cell);
      cell = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((value) => value !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }

  if (quoted) throw new Error('CSV contains an unclosed quoted field.');
  row.push(cell);
  if (row.some((value) => value !== '')) rows.push(row);
  return rows;
}

const MIME_BY_EXT = {
  json: 'application/json',
  html: 'text/html',
  xml: 'application/xml',
  svg: 'image/svg+xml',
  js: 'application/javascript',
  ts: 'application/x-typescript',
  css: 'text/css',
  yaml: 'application/x-yaml',
  yml: 'application/x-yaml',
};

function convertText(ext, target) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        let output = text;

        if (ext === 'csv' && target === 'json') {
          const rows = parseCsv(text);
          if (rows.length > 0) {
            const headers = rows
              .shift()
              .map((header, index) => (index === 0 ? header.replace(/^\uFEFF/, '') : header).trim());
            const data = rows.map((values) => {
              const obj = {};
              headers.forEach((header, i) => {
                obj[header] = values[i] ?? '';
              });
              return obj;
            });
            output = JSON.stringify(data, null, 2);
          }
        } else if (ext === 'json' && target === 'csv') {
          const parsed = JSON.parse(text);
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          if (arr.length > 0 && arr[0] && typeof arr[0] === 'object') {
            const headers = Object.keys(arr[0]);
            const csvRows = [headers.join(',')];
            for (const row of arr) {
              const values = headers.map((header) => {
                const value = row[header] == null ? '' : String(row[header]);
                return `"${value.replace(/"/g, '""')}"`;
              });
              csvRows.push(values.join(','));
            }
            output = csvRows.join('\n');
          }
        } else if (ext === 'md' && target === 'html') {
          // Lightweight Markdown conversion intentionally escapes raw HTML.
          output = escapeHtml(text)
            .replace(/^### (.*)$/gm, '<h3>$1</h3>')
            .replace(/^## (.*)$/gm, '<h2>$1</h2>')
            .replace(/^# (.*)$/gm, '<h1>$1</h1>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
        } else if (target === 'html') {
          output = `<!doctype html><html><head><meta charset="utf-8"><title>Converted document</title></head><body><pre>${escapeHtml(text)}</pre></body></html>`;
        } else if (target === 'svg') {
          if (IMAGE_FORMATS.includes(ext)) {
            convertImageToSvg().then(resolve).catch(reject);
            return;
          }
          output = textToSvg(output);
        }

        const mime = MIME_BY_EXT[target] || 'text/plain';
        currentBlob = new Blob([output], { type: mime });
        downloadBtn.hidden = false;
        resolve();
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read text file.'));
    reader.readAsText(currentFile);
  });
}

drop.addEventListener('click', () => fileInput.click());
drop.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    fileInput.click();
  }
});

drop.addEventListener('dragover', (event) => {
  event.preventDefault();
  drop.classList.add('active');
});

drop.addEventListener('dragleave', () => drop.classList.remove('active'));

drop.addEventListener('drop', (event) => {
  event.preventDefault();
  drop.classList.remove('active');
  if (event.dataTransfer.files.length) registerFile(event.dataTransfer.files[0]);
});

fileInput.addEventListener('change', (event) => {
  if (event.target.files.length) registerFile(event.target.files[0]);
});

convertBtn.addEventListener('click', async () => {
  if (!currentFile) {
    showToast('Select a file first.', 'error');
    return;
  }
  if (!format.value) {
    showToast('No supported target format is available for this file.', 'error');
    return;
  }

  const extension = getExtension(currentFile.name);
  const target = format.value;

  convertBtn.textContent = 'Converting... Please wait';
  convertBtn.disabled = true;
  downloadBtn.hidden = true;

  try {
    if (['heic', 'heif'].includes(extension)) {
      await convertHeic(target);
    } else if (['docx', 'odt'].includes(extension)) {
      await convertAdvancedDocs(extension, target);
    } else if (IMAGE_FORMATS.includes(target) && target !== 'svg') {
      await convertImage(extension, target);
    } else {
      await convertText(extension, target);
    }
    showToast('File converted successfully!', 'success');
  } catch (err) {
    console.error('File conversion failed:', err);
    showToast(
      `Conversion failed: ${err && err.message ? err.message : 'The file may be unsupported or corrupted.'}`,
      'error',
      3500,
    );
  } finally {
    convertBtn.textContent = 'Convert File';
    convertBtn.disabled = false;
  }
});

downloadBtn.addEventListener('click', () => {
  if (!currentBlob || !currentFile) return;
  const dotIndex = currentFile.name.lastIndexOf('.');
  const baseName = dotIndex > 0 ? currentFile.name.slice(0, dotIndex) : currentFile.name;
  downloadBlob(currentBlob, `${baseName}.${format.value}`);
});
