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

const app = $('.app');
const drop = $('#drop');
const fileInput = $('#fileInput');
const queueBar = $('#queueBar');
const queueCount = $('#queueCount');
const globalFormat = $('#globalFormat');
const clearAllBtn = $('#clearAllBtn');
const fileList = $('#fileList');
const optionsRow = $('#optionsRow');
const qualityField = $('#qualityField');
const qualityRange = $('#qualityRange');
const qualityValue = $('#qualityValue');
const svgPresetField = $('#svgPresetField');
const svgPreset = $('#svgPreset');
const convertBtn = $('#convertBtn');
const downloadAllBtn = $('#downloadAllBtn');

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const LOSSY_TARGETS = ['jpg', 'webp'];

let nextId = 1;
let isConverting = false;
/** @type {Array<{id:number, file:File, ext:string, targets:string[], target:string, status:string, message:string, blob:Blob|null, outputName:string}>} */
let queue = [];

function getExtension(filename) {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(idx + 1).toLowerCase() : '';
}

function getBaseName(filename) {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function addFiles(files) {
  let skippedLarge = 0;

  for (const file of Array.from(files)) {
    if (file.size > MAX_FILE_SIZE) {
      skippedLarge++;
      continue;
    }
    const ext = getExtension(file.name);
    const targets = getSupportedTargets(ext);
    queue.push({
      id: nextId++,
      file,
      ext,
      targets,
      target: targets[0] || '',
      status: targets.length > 0 ? 'ready' : 'unsupported',
      message: targets.length > 0 ? formatBytes(file.size) : 'Unsupported format',
      blob: null,
      outputName: '',
    });
  }

  if (skippedLarge > 0) {
    showToast(`Skipped ${skippedLarge} file(s) over 50 MB.`, 'error');
  }

  fileInput.value = '';
  renderQueue();
}

function syncOptionFields() {
  const activeItems = queue.filter((item) => item.targets.length > 0);
  const showQuality = activeItems.some((item) => LOSSY_TARGETS.includes(item.target));
  const showSvgPreset = activeItems.some(
    (item) => (IMAGE_INPUT_FORMATS.includes(item.ext) || HEIC_FORMATS.includes(item.ext)) && item.target === 'svg',
  );

  qualityField.hidden = !showQuality;
  svgPresetField.hidden = !showSvgPreset;
  optionsRow.hidden = !showQuality && !showSvgPreset;
}

function syncGlobalFormatDropdown() {
  const allTargets = [...new Set(queue.flatMap((item) => item.targets))];
  globalFormat.innerHTML = '';

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Set all to...';
  globalFormat.appendChild(placeholder);

  allTargets.forEach((fmt) => {
    const opt = document.createElement('option');
    opt.value = fmt;
    opt.textContent = `All → ${fmt.toUpperCase()}`;
    globalFormat.appendChild(opt);
  });

  globalFormat.hidden = queue.length < 2 || allTargets.length === 0;
}

function syncActionButtons() {
  const convertible = queue.filter((item) => item.targets.length > 0);
  const completed = queue.filter((item) => item.status === 'done' && item.blob);

  convertBtn.disabled = isConverting || convertible.length === 0;
  if (!isConverting) {
    convertBtn.textContent =
      convertible.length > 1 ? `Convert All (${convertible.length} files)` : 'Convert File';
  }

  if (completed.length === 0) {
    downloadAllBtn.hidden = true;
  } else if (completed.length === 1) {
    downloadAllBtn.hidden = false;
    downloadAllBtn.textContent = `Download .${completed[0].target.toUpperCase()} (${formatBytes(completed[0].blob.size)})`;
  } else {
    downloadAllBtn.hidden = false;
    downloadAllBtn.textContent = `Download All as ZIP (${completed.length} files)`;
  }
}

function renderQueue() {
  const hasFiles = queue.length > 0;
  app.classList.toggle('has-files', hasFiles);
  queueBar.hidden = !hasFiles;
  fileList.hidden = !hasFiles;

  queueCount.textContent = `${queue.length} ${queue.length === 1 ? 'file' : 'files'} queued`;
  syncGlobalFormatDropdown();
  syncOptionFields();
  syncActionButtons();

  fileList.innerHTML = '';

  queue.forEach((item) => {
    const row = document.createElement('div');
    row.className = `file-item status-${item.status}`;

    const meta = document.createElement('div');
    meta.className = 'file-meta';

    const nameEl = document.createElement('div');
    nameEl.className = 'file-name';
    nameEl.textContent = item.file.name;
    nameEl.title = item.file.name;

    const subEl = document.createElement('div');
    subEl.className = `file-sub ${item.status}`;
    subEl.textContent = item.message;

    meta.append(nameEl, subEl);

    const select = document.createElement('select');
    select.className = 'select item-select';
    select.disabled = isConverting || item.targets.length === 0;
    select.setAttribute('aria-label', `Target format for ${item.file.name}`);

    if (item.targets.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'N/A';
      select.appendChild(opt);
    } else {
      item.targets.forEach((fmt) => {
        const opt = document.createElement('option');
        opt.value = fmt;
        opt.textContent = fmt.toUpperCase();
        if (fmt === item.target) opt.selected = true;
        select.appendChild(opt);
      });
    }

    select.addEventListener('change', () => {
      item.target = select.value;
      item.blob = null;
      item.status = 'ready';
      item.message = formatBytes(item.file.size);
      renderQueue();
    });

    const dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.className = 'btn btn-secondary icon-btn';
    dlBtn.textContent = '↓';
    dlBtn.title = 'Download converted file';
    dlBtn.hidden = !(item.status === 'done' && item.blob);
    dlBtn.addEventListener('click', () => {
      if (item.blob) downloadBlob(item.blob, item.outputName);
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn icon-btn';
    removeBtn.textContent = '×';
    removeBtn.title = 'Remove file';
    removeBtn.disabled = isConverting;
    removeBtn.addEventListener('click', () => {
      queue = queue.filter((q) => q.id !== item.id);
      renderQueue();
    });

    row.append(meta, select, dlBtn, removeBtn);
    fileList.appendChild(row);
  });
}

// --- Conversion Engine ---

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
      reject(new Error('Could not decode image.'));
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

  if (blob.type && blob.type !== mimeType) {
    throw new Error(`Browser cannot encode ${target.toUpperCase()} directly.`);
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

async function convertHeicFile(file, target, quality, preset) {
  if (typeof window.heic2any === 'undefined') {
    throw new Error('HEIC library failed to load.');
  }

  const directMime = target === 'jpg' ? 'image/jpeg' : 'image/png';
  const result = await window.heic2any({ blob: file, toType: directMime, quality });
  const decodedBlob = Array.isArray(result) ? result[0] : result;

  if (target === 'jpg' || target === 'png') {
    return decodedBlob;
  }
  return convertImageFile(decodedBlob, 'png', target, quality, preset);
}

async function convertDocumentFile(file, ext, target) {
  if (ext === 'docx') {
    if (typeof window.mammoth === 'undefined') throw new Error('DOCX library failed to load.');
    const arrayBuffer = await file.arrayBuffer();
    if (target === 'txt') {
      const res = await window.mammoth.extractRawText({ arrayBuffer });
      return new Blob([res.value], { type: 'text/plain;charset=utf-8' });
    }
    const res = await window.mammoth.convertToHtml({ arrayBuffer });
    if (target === 'md') {
      return new Blob([htmlToMarkdown(res.value)], { type: 'text/markdown;charset=utf-8' });
    }
    return new Blob([wrapHtmlDocument(file.name, res.value)], { type: 'text/html;charset=utf-8' });
  }

  if (ext === 'odt') {
    if (typeof window.JSZip === 'undefined') throw new Error('ODT library failed to load.');
    const zip = await window.JSZip.loadAsync(file);
    const contentFile = zip.file('content.xml');
    if (!contentFile) throw new Error('ODT file has no content.xml.');
    const xml = await contentFile.async('string');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('Invalid ODT XML.');

    const nodes = Array.from(doc.getElementsByTagName('*')).filter(
      (n) => n.localName === 'p' || n.localName === 'h',
    );
    if (target === 'html') {
      const body = nodes
        .map((n) =>
          n.localName === 'h'
            ? `<h2>${escapeHtml(n.textContent || '')}</h2>`
            : `<p>${escapeHtml(n.textContent || '')}</p>`,
        )
        .join('\n');
      return new Blob([wrapHtmlDocument(file.name, body)], { type: 'text/html;charset=utf-8' });
    }
    return new Blob([nodes.map((n) => n.textContent || '').join('\n')], { type: 'text/plain;charset=utf-8' });
  }

  throw new Error('Unsupported document conversion.');
}

async function convertTextDataFile(file, ext, target) {
  const text = await file.text();

  if (ext === 'svg' && target === 'txt') {
    return new Blob([text], { type: 'text/plain;charset=utf-8' });
  }

  if (ext === 'csv' || ext === 'tsv') {
    const rows = parseDelimited(text, ext === 'tsv' ? '\t' : ',');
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
      return new Blob([rowsToHtmlTable(rows, file.name)], { type: 'text/html;charset=utf-8' });
    }
    if (target === 'xml') {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${jsonToXml(rowsToObjects(rows), 'dataset')}`;
      return new Blob([xml], { type: 'application/xml;charset=utf-8' });
    }
  }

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
      return new Blob([wrapHtmlDocument(file.name, body)], { type: 'text/html;charset=utf-8' });
    }
    if (target === 'txt') {
      return new Blob([JSON.stringify(parsed, null, 2)], { type: 'text/plain;charset=utf-8' });
    }
  }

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

  if (ext === 'xml') {
    if (target === 'json') {
      return new Blob([JSON.stringify(xmlToJson(text), null, 2)], { type: 'application/json;charset=utf-8' });
    }
    if (target === 'txt') {
      const doc = new DOMParser().parseFromString(text, 'application/xml');
      if (doc.querySelector('parsererror')) throw new Error('Invalid XML.');
      return new Blob([(doc.documentElement?.textContent || '').trim()], { type: 'text/plain;charset=utf-8' });
    }
  }

  if (ext === 'md') {
    if (target === 'html') return new Blob([markdownToHtml(text)], { type: 'text/html;charset=utf-8' });
    if (target === 'txt') return new Blob([markdownToText(text)], { type: 'text/plain;charset=utf-8' });
  }

  if (ext === 'html' || ext === 'htm') {
    if (target === 'txt') return new Blob([htmlToText(text)], { type: 'text/plain;charset=utf-8' });
    if (target === 'md') return new Blob([htmlToMarkdown(text)], { type: 'text/markdown;charset=utf-8' });
  }

  if (ext === 'txt') {
    if (target === 'html') {
      return new Blob([wrapHtmlDocument(file.name, `<pre>${escapeHtml(text)}</pre>`)], {
        type: 'text/html;charset=utf-8',
      });
    }
    if (target === 'svg') return new Blob([textToSvg(text)], { type: 'image/svg+xml;charset=utf-8' });
    if (target === 'json') {
      return new Blob([JSON.stringify(text.replace(/\r\n/g, '\n').split('\n'), null, 2)], {
        type: 'application/json;charset=utf-8',
      });
    }
  }

  throw new Error(`Unsupported conversion: .${ext} → .${target}`);
}

async function convertSingleItem(item, quality, preset) {
  const { file, ext, target } = item;
  if (HEIC_FORMATS.includes(ext)) {
    return convertHeicFile(file, target, quality, preset);
  }
  if (ext === 'docx' || ext === 'odt') {
    return convertDocumentFile(file, ext, target);
  }
  if ((IMAGE_INPUT_FORMATS.includes(ext) || ext === 'svg') && IMAGE_OUTPUT_FORMATS.includes(target)) {
    return convertImageFile(file, ext, target, quality, preset);
  }
  return convertTextDataFile(file, ext, target);
}

// --- Events ---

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
  if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
});

fileInput.addEventListener('change', (event) => {
  if (event.target.files.length) addFiles(event.target.files);
});

globalFormat.addEventListener('change', () => {
  const chosen = globalFormat.value;
  if (!chosen) return;

  let updated = 0;
  queue.forEach((item) => {
    if (item.targets.includes(chosen)) {
      item.target = chosen;
      item.blob = null;
      item.status = 'ready';
      item.message = formatBytes(item.file.size);
      updated++;
    }
  });

  globalFormat.value = '';
  renderQueue();
  if (updated > 0) {
    showToast(`Applied ${chosen.toUpperCase()} to ${updated} file(s)`, 'info');
  }
});

clearAllBtn.addEventListener('click', () => {
  if (isConverting) return;
  queue = [];
  renderQueue();
});

qualityRange.addEventListener('input', () => {
  qualityValue.textContent = `${qualityRange.value}%`;
});

convertBtn.addEventListener('click', async () => {
  const convertible = queue.filter((item) => item.targets.length > 0 && item.target);
  if (convertible.length === 0 || isConverting) return;

  isConverting = true;
  const quality = Number(qualityRange.value) / 100;
  const preset = svgPreset.value;
  let successCount = 0;
  let failCount = 0;

  renderQueue();

  for (let i = 0; i < convertible.length; i++) {
    const item = convertible[i];
    convertBtn.textContent = `Converting ${i + 1} / ${convertible.length}...`;
    item.status = 'working';
    item.message = `Converting to ${item.target.toUpperCase()}...`;
    renderQueue();

    try {
      const blob = await convertSingleItem(item, quality, preset);
      item.blob = blob;
      item.outputName = `${getBaseName(item.file.name)}.${item.target}`;
      item.status = 'done';
      item.message = `${formatBytes(item.file.size)} → ${formatBytes(blob.size)}`;
      successCount++;
    } catch (err) {
      console.error(`Failed converting ${item.file.name}:`, err);
      item.blob = null;
      item.status = 'error';
      item.message = err && err.message ? err.message : 'Conversion failed';
      failCount++;
    }
  }

  isConverting = false;
  renderQueue();

  if (failCount === 0) {
    showToast(`Converted ${successCount} ${successCount === 1 ? 'file' : 'files'}!`, 'success');
  } else {
    showToast(`Converted ${successCount}, failed ${failCount}.`, 'error', 3200);
  }
});

downloadAllBtn.addEventListener('click', async () => {
  const completed = queue.filter((item) => item.status === 'done' && item.blob);
  if (completed.length === 0) return;

  if (completed.length === 1) {
    downloadBlob(completed[0].blob, completed[0].outputName);
    return;
  }

  if (typeof window.JSZip === 'undefined') {
    showToast('ZIP library failed to load; use individual download buttons.', 'error');
    return;
  }

  const zip = new window.JSZip();
  const usedNames = new Map();

  for (const item of completed) {
    let name = item.outputName;
    if (usedNames.has(name)) {
      const count = usedNames.get(name) + 1;
      usedNames.set(name, count);
      const base = getBaseName(name);
      const ext = getExtension(name);
      name = `${base} (${count}).${ext}`;
    } else {
      usedNames.set(name, 1);
    }
    zip.file(name, item.blob);
  }

  downloadAllBtn.disabled = true;
  downloadAllBtn.textContent = 'Building ZIP...';
  try {
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, 'converted-files.zip');
    showToast('ZIP downloaded!', 'success');
  } catch (err) {
    console.error('ZIP creation failed:', err);
    showToast('Failed to build ZIP archive.', 'error');
  } finally {
    downloadAllBtn.disabled = false;
    syncActionButtons();
  }
});
