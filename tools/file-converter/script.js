import { $, downloadBlob } from '../../src/shared/js/dom.js';
import { showToast } from '../../src/shared/js/toast.js';
import { encodeBmp, encodeIco, encodeSvgTrace, sanitizeSvg } from './encoders.js';
import {
  HEIC_FORMATS,
  IMAGE_INPUT_FORMATS,
  IMAGE_OUTPUT_FORMATS,
  escapeHtml,
  getSupportedTargets,
  htmlToMarkdown,
  htmlToText,
  jsonToCsv,
  jsonToXml,
  markdownToHtml,
  markdownToText,
  parseDelimited,
  rowsToHtmlTable,
  rowsToObjects,
  serializeDelimited,
  textToSvg,
  wrapHtmlDocument,
  xmlToJson,
} from './converters.js';

const drop = $('#drop');
const fileInput = $('#fileInput');
const fileInfo = $('#fileInfo');
const fileName = $('#fileName');
const fileSize = $('#fileSize');
const optionsRow = $('#optionsRow');
const format = $('#format');
const qualityField = $('#qualityField');
const qualityRange = $('#qualityRange');
const qualityValue = $('#qualityValue');
const svgPresetField = $('#svgPresetField');
const svgPreset = $('#svgPreset');
const convertBtn = $('#convertBtn');
const downloadBtn = $('#downloadBtn');

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const LOSSY_TARGETS = ['jpg', 'webp'];

let currentFile = null;
let currentBlob = null;
let convertedTarget = '';

function getExtension(filename) {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(idx + 1).toLowerCase() : '';
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function syncOptionFields() {
  const ext = currentFile ? getExtension(currentFile.name) : '';
  const isImageSource = IMAGE_INPUT_FORMATS.includes(ext) || HEIC_FORMATS.includes(ext);
  const showQuality = LOSSY_TARGETS.includes(format.value);
  const showSvgPreset = isImageSource && format.value === 'svg';

  qualityField.hidden = !showQuality;
  svgPresetField.hidden = !showSvgPreset;
  optionsRow.classList.toggle('has-quality', showQuality || showSvgPreset);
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
  convertedTarget = '';
  const extension = getExtension(file.name);

  fileInfo.hidden = false;
  downloadBtn.hidden = true;
  fileName.textContent = file.name;
  fileSize.textContent = formatBytes(file.size);
  format.innerHTML = '';

  const targets = getSupportedTargets(extension);

  if (targets.length === 0) {
    optionsRow.hidden = false;
    qualityField.hidden = true;
    svgPresetField.hidden = true;
    optionsRow.classList.remove('has-quality');
    const option = document.createElement('option');
    option.value = '';
    option.textContent = extension
      ? `Unsupported format (.${extension})`
      : 'File has no recognized extension';
    format.appendChild(option);
    convertBtn.disabled = true;
    showToast('No real conversion is available for this file type.', 'error');
    return;
  }

  optionsRow.hidden = false;
  convertBtn.disabled = false;
  targets.forEach((type) => {
    const option = document.createElement('option');
    option.value = type;
    option.textContent = type.toUpperCase();
    format.appendChild(option);
  });

  syncOptionFields();
}

function loadImageFromBlob(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode the selected image.'));
    };
    img.src = url;
  });
}

async function encodeCanvasToTarget(canvas, target, quality, preset) {
  if (target === 'bmp') {
    const ctx = canvas.getContext('2d');
    return encodeBmp(ctx.getImageData(0, 0, canvas.width, canvas.height));
  }

  if (target === 'ico') {
    return encodeIco(canvas);
  }

  if (target === 'svg') {
    return encodeSvgTrace(canvas, preset);
  }

  const mimeType = target === 'jpg' ? 'image/jpeg' : `image/${target}`;
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) reject(new Error(`Browser does not support encoding ${target.toUpperCase()}.`));
        else resolve(result);
      },
      mimeType,
      quality,
    );
  });

  // Guard against browser silent fallback to PNG when a MIME type is unsupported
  if (blob.type && blob.type !== mimeType) {
    throw new Error(`Your browser cannot encode ${target.toUpperCase()} directly.`);
  }
  return blob;
}

async function convertImageFile(sourceBlob, ext, target, quality, preset) {
  let blobToLoad = sourceBlob;
  let explicitWidth = 0;
  let explicitHeight = 0;

  if (ext === 'svg') {
    const svgText = await sourceBlob.text();
    const sanitized = sanitizeSvg(svgText);
    explicitWidth = sanitized.width;
    explicitHeight = sanitized.height;
    blobToLoad = new Blob([sanitized.svg], { type: 'image/svg+xml;charset=utf-8' });
  }

  const img = await loadImageFromBlob(blobToLoad);
  const canvas = document.createElement('canvas');
  canvas.width = explicitWidth || img.naturalWidth || img.width || 800;
  canvas.height = explicitHeight || img.naturalHeight || img.height || 800;

  const ctx = canvas.getContext('2d');
  if (target === 'jpg' || target === 'bmp') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return encodeCanvasToTarget(canvas, target, quality, preset);
}

async function convertHeicFile(target, quality, preset) {
  if (typeof window.heic2any === 'undefined') {
    throw new Error('HEIC conversion library failed to load.');
  }

  // Decode HEIC to PNG first for lossless piping into WebP/BMP/ICO/SVG, or directly to JPEG/PNG
  const directMime = target === 'jpg' ? 'image/jpeg' : 'image/png';
  const result = await window.heic2any({
    blob: currentFile,
    toType: directMime,
    quality,
  });
  const decodedBlob = Array.isArray(result) ? result[0] : result;

  if (target === 'jpg' || target === 'png') {
    return decodedBlob;
  }
  return convertImageFile(decodedBlob, 'png', target, quality, preset);
}

async function convertDocumentFile(ext, target) {
  if (ext === 'docx') {
    if (typeof window.mammoth === 'undefined') {
      throw new Error('DOCX library failed to load.');
    }
    const arrayBuffer = await currentFile.arrayBuffer();
    if (target === 'txt') {
      const res = await window.mammoth.extractRawText({ arrayBuffer });
      return new Blob([res.value], { type: 'text/plain;charset=utf-8' });
    }
    const res = await window.mammoth.convertToHtml({ arrayBuffer });
    if (target === 'md') {
      return new Blob([htmlToMarkdown(res.value)], { type: 'text/markdown;charset=utf-8' });
    }
    return new Blob([wrapHtmlDocument(currentFile.name, res.value)], { type: 'text/html;charset=utf-8' });
  }

  if (ext === 'odt') {
    if (typeof window.JSZip === 'undefined') {
      throw new Error('ODT library failed to load.');
    }
    const zip = await window.JSZip.loadAsync(currentFile);
    const contentFile = zip.file('content.xml');
    if (!contentFile) throw new Error('This ODT file has no content.xml document.');
    const xml = await contentFile.async('string');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('The ODT document contains invalid XML.');

    const nodes = Array.from(doc.getElementsByTagName('*')).filter(
      (n) => n.localName === 'p' || n.localName === 'h',
    );
    if (target === 'html') {
      const body = nodes
        .map((n) => (n.localName === 'h' ? `<h2>${escapeHtml(n.textContent || '')}</h2>` : `<p>${escapeHtml(n.textContent || '')}</p>`))
        .join('\n');
      return new Blob([wrapHtmlDocument(currentFile.name, body)], { type: 'text/html;charset=utf-8' });
    }
    const text = nodes.map((n) => n.textContent || '').join('\n');
    return new Blob([text], { type: 'text/plain;charset=utf-8' });
  }

  throw new Error('Unsupported document conversion.');
}

async function convertTextDataFile(ext, target) {
  const text = await currentFile.text();

  // SVG -> raw text source
  if (ext === 'svg' && target === 'txt') {
    return new Blob([text], { type: 'text/plain;charset=utf-8' });
  }

  // CSV / TSV
  if (ext === 'csv' || ext === 'tsv') {
    const delimiter = ext === 'tsv' ? '\t' : ',';
    const rows = parseDelimited(text, delimiter);
    if (target === 'json') {
      return new Blob([JSON.stringify(rowsToObjects(rows), null, 2)], { type: 'application/json;charset=utf-8' });
    }
    if (target === 'tsv') {
      return new Blob([serializeDelimited(rows, '\t')], { type: 'text/tab-separated-values;charset=utf-8' });
    }
    if (target === 'csv') {
      return new Blob([serializeDelimited(rows, ',')], { type: 'text/csv;charset=utf-8' });
    }
    if (target === 'html') {
      return new Blob([rowsToHtmlTable(rows, currentFile.name)], { type: 'text/html;charset=utf-8' });
    }
    if (target === 'xml') {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${jsonToXml(rowsToObjects(rows), 'dataset')}`;
      return new Blob([xml], { type: 'application/xml;charset=utf-8' });
    }
  }

  // JSON
  if (ext === 'json') {
    const parsed = JSON.parse(text);
    if (target === 'csv') {
      return new Blob([jsonToCsv(parsed)], { type: 'text/csv;charset=utf-8' });
    }
    if (target === 'yaml') {
      if (typeof window.jsyaml === 'undefined') throw new Error('YAML library failed to load.');
      return new Blob([window.jsyaml.dump(parsed, { lineWidth: 120 })], { type: 'application/x-yaml;charset=utf-8' });
    }
    if (target === 'xml') {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${jsonToXml(parsed, 'root')}`;
      return new Blob([xml], { type: 'application/xml;charset=utf-8' });
    }
    if (target === 'html') {
      const body = `<pre><code>${escapeHtml(JSON.stringify(parsed, null, 2))}</code></pre>`;
      return new Blob([wrapHtmlDocument(currentFile.name, body)], { type: 'text/html;charset=utf-8' });
    }
    if (target === 'txt') {
      return new Blob([JSON.stringify(parsed, null, 2)], { type: 'text/plain;charset=utf-8' });
    }
  }

  // YAML -> JSON / XML
  if (ext === 'yaml' || ext === 'yml') {
    if (typeof window.jsyaml === 'undefined') throw new Error('YAML library failed to load.');
    const parsed = window.jsyaml.load(text);
    if (target === 'json') {
      return new Blob([JSON.stringify(parsed, null, 2)], { type: 'application/json;charset=utf-8' });
    }
    if (target === 'xml') {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${jsonToXml(parsed, 'root')}`;
      return new Blob([xml], { type: 'application/xml;charset=utf-8' });
    }
  }

  // XML -> JSON / TXT
  if (ext === 'xml') {
    if (target === 'json') {
      return new Blob([JSON.stringify(xmlToJson(text), null, 2)], { type: 'application/json;charset=utf-8' });
    }
    if (target === 'txt') {
      const doc = new DOMParser().parseFromString(text, 'application/xml');
      if (doc.querySelector('parsererror')) throw new Error('The XML document contains syntax errors.');
      return new Blob([(doc.documentElement?.textContent || '').trim()], { type: 'text/plain;charset=utf-8' });
    }
  }

  // Markdown -> HTML / TXT
  if (ext === 'md') {
    if (target === 'html') {
      return new Blob([markdownToHtml(text)], { type: 'text/html;charset=utf-8' });
    }
    if (target === 'txt') {
      return new Blob([markdownToText(text)], { type: 'text/plain;charset=utf-8' });
    }
  }

  // HTML -> TXT / MD
  if (ext === 'html' || ext === 'htm') {
    if (target === 'txt') {
      return new Blob([htmlToText(text)], { type: 'text/plain;charset=utf-8' });
    }
    if (target === 'md') {
      return new Blob([htmlToMarkdown(text)], { type: 'text/markdown;charset=utf-8' });
    }
  }

  // TXT -> HTML / SVG / JSON
  if (ext === 'txt') {
    if (target === 'html') {
      return new Blob([wrapHtmlDocument(currentFile.name, `<pre>${escapeHtml(text)}</pre>`)], {
        type: 'text/html;charset=utf-8',
      });
    }
    if (target === 'svg') {
      return new Blob([textToSvg(text)], { type: 'image/svg+xml;charset=utf-8' });
    }
    if (target === 'json') {
      const lines = text.replace(/\r\n/g, '\n').split('\n');
      return new Blob([JSON.stringify(lines, null, 2)], { type: 'application/json;charset=utf-8' });
    }
  }

  throw new Error(`Unsupported conversion: .${ext} → .${target}`);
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

format.addEventListener('change', () => {
  downloadBtn.hidden = true;
  currentBlob = null;
  syncOptionFields();
});

qualityRange.addEventListener('input', () => {
  qualityValue.textContent = `${qualityRange.value}%`;
});

convertBtn.addEventListener('click', async () => {
  if (!currentFile || !format.value) return;

  const extension = getExtension(currentFile.name);
  const target = format.value;
  const quality = Number(qualityRange.value) / 100;
  const preset = svgPreset.value;

  convertBtn.textContent = 'Converting...';
  convertBtn.disabled = true;
  downloadBtn.hidden = true;

  try {
    if (HEIC_FORMATS.includes(extension)) {
      currentBlob = await convertHeicFile(target, quality, preset);
    } else if (extension === 'docx' || extension === 'odt') {
      currentBlob = await convertDocumentFile(extension, target);
    } else if (
      (IMAGE_INPUT_FORMATS.includes(extension) || extension === 'svg') &&
      IMAGE_OUTPUT_FORMATS.includes(target)
    ) {
      currentBlob = await convertImageFile(currentFile, extension, target, quality, preset);
    } else {
      currentBlob = await convertTextDataFile(extension, target);
    }

    convertedTarget = target;
    downloadBtn.textContent = `Download .${target.toUpperCase()} (${formatBytes(currentBlob.size)})`;
    downloadBtn.hidden = false;
    showToast(`Converted to ${target.toUpperCase()}!`, 'success');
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
  if (!currentBlob || !currentFile || !convertedTarget) return;
  const dotIndex = currentFile.name.lastIndexOf('.');
  const baseName = dotIndex > 0 ? currentFile.name.slice(0, dotIndex) : currentFile.name;
  downloadBlob(currentBlob, `${baseName}.${convertedTarget}`);
});
