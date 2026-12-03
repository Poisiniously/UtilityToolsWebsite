/**
 * Real data, document, and markup format converters.
 * Every target listed in CONVERSION_MAP performs an actual format transformation.
 */

export const IMAGE_INPUT_FORMATS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'ico', 'avif'];
export const IMAGE_OUTPUT_FORMATS = ['png', 'jpg', 'webp', 'bmp', 'ico', 'svg'];
export const HEIC_FORMATS = ['heic', 'heif'];

export function getSupportedTargets(ext) {
  if (HEIC_FORMATS.includes(ext)) {
    return ['jpg', 'png', 'webp', 'bmp', 'ico', 'svg'];
  }
  if (ext === 'svg') {
    return ['png', 'jpg', 'webp', 'bmp', 'ico', 'txt'];
  }
  if (IMAGE_INPUT_FORMATS.includes(ext)) {
    const normalized = ext === 'jpeg' ? 'jpg' : ext;
    return IMAGE_OUTPUT_FORMATS.filter((f) => f !== normalized);
  }

  const map = {
    docx: ['html', 'txt', 'md'],
    odt: ['txt', 'html'],
    csv: ['json', 'tsv', 'html', 'xml'],
    tsv: ['csv', 'json', 'html'],
    json: ['csv', 'yaml', 'xml', 'html', 'txt'],
    yaml: ['json', 'xml'],
    yml: ['json', 'xml'],
    xml: ['json', 'txt'],
    md: ['html', 'txt'],
    html: ['txt', 'md'],
    htm: ['txt', 'md'],
    txt: ['html', 'svg', 'json'],
  };

  return map[ext] || [];
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// --- CSV / TSV ---

export function parseDelimited(text, delimiter = ',') {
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
    } else if (char === delimiter && !quoted) {
      row.push(cell);
      cell = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }

  if (quoted) throw new Error('Input contains an unclosed quoted field.');
  row.push(cell);
  if (row.some((v) => v !== '')) rows.push(row);
  return rows;
}

export function rowsToObjects(rows) {
  if (rows.length === 0) return [];
  const headers = rows[0].map((h, i) => (i === 0 ? h.replace(/^\uFEFF/, '') : h).trim() || `col_${i + 1}`);
  return rows.slice(1).map((values) => {
    const obj = {};
    headers.forEach((header, idx) => {
      obj[header] = values[idx] ?? '';
    });
    return obj;
  });
}

export function serializeDelimited(rows, delimiter = ',') {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const str = cell == null ? '' : String(cell);
          const needsQuotes =
            str.includes(delimiter) || str.includes('"') || str.includes('\n') || str.includes('\r');
          return needsQuotes ? `"${str.replace(/"/g, '""')}"` : str;
        })
        .join(delimiter),
    )
    .join('\n');
}

export function jsonToCsv(parsed) {
  const arr = Array.isArray(parsed) ? parsed : [parsed];
  if (arr.length === 0) return '';

  if (arr.every((item) => item === null || typeof item !== 'object' || Array.isArray(item))) {
    return serializeDelimited([['value'], ...arr.map((v) => [typeof v === 'object' ? JSON.stringify(v) : v])]);
  }

  // Collect union of all keys across all objects
  const headerSet = new Set();
  for (const item of arr) {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      Object.keys(item).forEach((k) => headerSet.add(k));
    }
  }
  const headers = Array.from(headerSet);

  const rows = [headers];
  for (const item of arr) {
    const row = headers.map((header) => {
      const val = item && typeof item === 'object' ? item[header] : '';
      if (val == null) return '';
      if (typeof val === 'object') return JSON.stringify(val);
      return String(val);
    });
    rows.push(row);
  }
  return serializeDelimited(rows, ',');
}

export function rowsToHtmlTable(rows, title = 'Converted Table') {
  if (rows.length === 0) {
    return wrapHtmlDocument(title, '<p>Empty dataset</p>');
  }
  const [head, ...body] = rows;
  const thead = `<thead><tr>${head.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>`;
  const tbody = `<tbody>${body
    .map((r) => `<tr>${head.map((_, i) => `<td>${escapeHtml(r[i] ?? '')}</td>`).join('')}</tr>`)
    .join('')}</tbody>`;
  return wrapHtmlDocument(title, `<table>${thead}${tbody}</table>`);
}

// --- XML <-> JSON ---

function sanitizeXmlTag(name) {
  const cleaned = String(name).replace(/[^A-Za-z0-9_.-]/g, '_');
  return /^[A-Za-z_]/.test(cleaned) ? cleaned : `item_${cleaned}`;
}

export function jsonToXml(value, rootName = 'root', indent = '') {
  const tag = sanitizeXmlTag(rootName);
  if (value === null || value === undefined) {
    return `${indent}<${tag} />`;
  }
  if (Array.isArray(value)) {
    const inner = value.map((item) => jsonToXml(item, 'item', `${indent}  `)).join('\n');
    return `${indent}<${tag}>\n${inner}\n${indent}</${tag}>`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) return `${indent}<${tag} />`;
    const inner = entries.map(([k, v]) => jsonToXml(v, k, `${indent}  `)).join('\n');
    return `${indent}<${tag}>\n${inner}\n${indent}</${tag}>`;
  }
  return `${indent}<${tag}>${escapeXml(value)}</${tag}>`;
}

function xmlNodeToObject(node) {
  const children = Array.from(node.childNodes).filter(
    (n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim() !== ''),
  );

  const attrs = {};
  if (node.attributes && node.attributes.length > 0) {
    for (const attr of Array.from(node.attributes)) {
      attrs[`@${attr.name}`] = attr.value;
    }
  }

  const elementChildren = children.filter((n) => n.nodeType === 1);
  if (elementChildren.length === 0) {
    const text = node.textContent.trim();
    if (Object.keys(attrs).length === 0) return text;
    return text ? { ...attrs, '#text': text } : attrs;
  }

  const result = { ...attrs };
  for (const child of elementChildren) {
    const key = child.nodeName;
    const val = xmlNodeToObject(child);
    if (key in result) {
      if (!Array.isArray(result[key])) result[key] = [result[key]];
      result[key].push(val);
    } else {
      result[key] = val;
    }
  }
  return result;
}

export function xmlToJson(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('The XML document contains syntax errors.');
  }
  return { [doc.documentElement.nodeName]: xmlNodeToObject(doc.documentElement) };
}

// --- Markdown <-> HTML <-> Text ---

export function markdownToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inCode = false;
  let inList = false;

  const formatInline = (text) =>
    escapeHtml(text)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>');

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeList();
      if (!inCode) {
        out.push('<pre><code>');
        inCode = true;
      } else {
        out.push('</code></pre>');
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      out.push(`${escapeHtml(line)}\n`);
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      out.push(`<h${level}>${formatInline(heading[2])}</h${level}>`);
      continue;
    }

    const listItem = line.match(/^\s*[-*+]\s+(.*)$/);
    if (listItem) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${formatInline(listItem[1])}</li>`);
      continue;
    }

    closeList();
    if (line.trim() === '') continue;
    out.push(`<p>${formatInline(line)}</p>`);
  }

  closeList();
  if (inCode) out.push('</code></pre>');

  return wrapHtmlDocument('Converted Markdown', out.join('\n'));
}

export function markdownToText(md) {
  return md
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*\n?|\n?```/g, ''))
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*+>]\s+/gm, '')
    .trim();
}

export function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, noscript').forEach((n) => n.remove());
  return (doc.body?.textContent || '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function htmlToMarkdown(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, noscript').forEach((n) => n.remove());

  function walk(node) {
    if (node.nodeType === 3) {
      return node.textContent.replace(/\s+/g, ' ');
    }
    if (node.nodeType !== 1) return '';

    const tag = node.tagName.toLowerCase();
    const inner = Array.from(node.childNodes).map(walk).join('');

    switch (tag) {
      case 'h1':
        return `\n# ${inner.trim()}\n\n`;
      case 'h2':
        return `\n## ${inner.trim()}\n\n`;
      case 'h3':
        return `\n### ${inner.trim()}\n\n`;
      case 'h4':
        return `\n#### ${inner.trim()}\n\n`;
      case 'h5':
        return `\n##### ${inner.trim()}\n\n`;
      case 'h6':
        return `\n###### ${inner.trim()}\n\n`;
      case 'p':
        return `${inner.trim()}\n\n`;
      case 'br':
        return '\n';
      case 'strong':
      case 'b':
        return `**${inner.trim()}**`;
      case 'em':
      case 'i':
        return `*${inner.trim()}*`;
      case 'code':
        return `\`${node.textContent}\``;
      case 'pre':
        return `\n\`\`\`\n${node.textContent.trim()}\n\`\`\`\n\n`;
      case 'a': {
        const href = node.getAttribute('href') || '';
        return href ? `[${inner.trim()}](${href})` : inner;
      }
      case 'li':
        return `- ${inner.trim()}\n`;
      case 'ul':
      case 'ol':
        return `\n${inner}\n`;
      case 'hr':
        return '\n---\n\n';
      default:
        return inner;
    }
  }

  return walk(doc.body)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function textToSvg(text) {
  const safeText = escapeXml(text);
  const lines = safeText.split('\n');
  const lineHeight = 20;
  const padding = 30;
  const height = lines.length * lineHeight + padding * 2;
  const maxLineLen = Math.max(...lines.map((l) => l.length), 10);
  const width = Math.ceil(maxLineLen * 9.5 + padding * 2);

  const svgLines = lines
    .map(
      (line, i) =>
        `<text x="${padding}" y="${padding + (i + 1) * lineHeight}" font-family="monospace" font-size="14" fill="#f4f4ff">${line}</text>`,
    )
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="background-color: #0d0714;">\n${svgLines}\n</svg>`;
}

export function wrapHtmlDocument(title, bodyHtml) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 900px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; color: #1a1a1a; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #d0d7de; padding: 8px 10px; text-align: left; }
    th { background: #f6f8fa; }
    pre { background: #f6f8fa; padding: 12px; border-radius: 6px; overflow-x: auto; }
    code { font-family: monospace; }
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}
