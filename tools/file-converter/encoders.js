/**
 * Real binary image encoders (BMP, ICO) and SVG sanitization/sizing helpers.
 */

export function encodeBmp(imageData) {
  const { width, height, data } = imageData;
  const rowSize = Math.floor((24 * width + 31) / 32) * 4;
  const pixelArraySize = rowSize * height;
  const fileSize = 54 + pixelArraySize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // BITMAPFILEHEADER (14 bytes)
  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint32(6, 0, true);
  view.setUint32(10, 54, true);

  // BITMAPINFOHEADER (40 bytes)
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true); // Positive = bottom-up rows
  view.setUint16(26, 1, true); // Color planes
  view.setUint16(28, 24, true); // Bits per pixel (RGB)
  view.setUint32(30, 0, true); // BI_RGB (uncompressed)
  view.setUint32(34, pixelArraySize, true);
  view.setInt32(38, 2835, true); // 72 DPI X
  view.setInt32(42, 2835, true); // 72 DPI Y
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);

  // Pixel data (BGR, bottom-up)
  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * width * 4;
    const dstRow = 54 + y * rowSize;
    for (let x = 0; x < width; x++) {
      const si = srcRow + x * 4;
      const di = dstRow + x * 3;
      const alpha = data[si + 3] / 255;
      // Composite against white for opaque 24-bit BMP
      const r = Math.round(data[si] * alpha + 255 * (1 - alpha));
      const g = Math.round(data[si + 1] * alpha + 255 * (1 - alpha));
      const b = Math.round(data[si + 2] * alpha + 255 * (1 - alpha));
      bytes[di] = b;
      bytes[di + 1] = g;
      bytes[di + 2] = r;
    }
  }

  return new Blob([buffer], { type: 'image/bmp' });
}

export function encodeIcoFromPngBytes(pngBytes, width, height) {
  const headerSize = 6;
  const entrySize = 16;
  const offset = headerSize + entrySize;
  const buffer = new ArrayBuffer(offset + pngBytes.byteLength);
  const view = new DataView(buffer);
  const out = new Uint8Array(buffer);

  // ICONDIR (6 bytes)
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // Type: 1 = ICO
  view.setUint16(4, 1, true); // Image count: 1

  // ICONDIRENTRY (16 bytes)
  view.setUint8(6, width >= 256 ? 0 : width);
  view.setUint8(7, height >= 256 ? 0 : height);
  view.setUint8(8, 0); // Color palette
  view.setUint8(9, 0); // Reserved
  view.setUint16(10, 1, true); // Color planes
  view.setUint16(12, 32, true); // Bits per pixel
  view.setUint32(14, pngBytes.byteLength, true);
  view.setUint32(18, offset, true);

  out.set(pngBytes, offset);
  return new Blob([buffer], { type: 'image/x-icon' });
}

export async function encodeIco(sourceCanvas) {
  const maxDim = 256;
  const scale = Math.min(1, maxDim / Math.max(sourceCanvas.width, sourceCanvas.height));
  const width = Math.max(1, Math.round(sourceCanvas.width * scale));
  const height = Math.max(1, Math.round(sourceCanvas.height * scale));

  const iconCanvas = document.createElement('canvas');
  iconCanvas.width = width;
  iconCanvas.height = height;
  const ctx = iconCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceCanvas, 0, 0, width, height);

  const pngBlob = await new Promise((resolve, reject) => {
    iconCanvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG data for ICO.'));
    }, 'image/png');
  });

  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
  return encodeIcoFromPngBytes(pngBytes, width, height);
}

const SVG_TRACE_PRESETS = {
  balanced: { ltres: 1, qtres: 1, pathomit: 8, numberofcolors: 16, colorsampling: 2, viewbox: true },
  detailed: { ltres: 0.5, qtres: 0.5, pathomit: 4, numberofcolors: 32, colorsampling: 2, viewbox: true },
  logo: { ltres: 1, qtres: 1, pathomit: 12, numberofcolors: 8, colorsampling: 2, blurradius: 1, viewbox: true },
  bw: { ltres: 1, qtres: 1, pathomit: 8, numberofcolors: 2, colorsampling: 0, pal: [{ r: 0, g: 0, b: 0, a: 255 }, { r: 255, g: 255, b: 255, a: 255 }], viewbox: true },
};

export function encodeSvgTrace(sourceCanvas, preset = 'balanced') {
  if (typeof window.ImageTracer === 'undefined') {
    throw new Error('SVG vector tracing library failed to load.');
  }

  // Cap dimensions so tracing stays fast on large photos while preserving aspect ratio
  const maxDim = 1000;
  const scale = Math.min(1, maxDim / Math.max(sourceCanvas.width, sourceCanvas.height));
  const width = Math.max(1, Math.round(sourceCanvas.width * scale));
  const height = Math.max(1, Math.round(sourceCanvas.height * scale));

  const traceCanvas = document.createElement('canvas');
  traceCanvas.width = width;
  traceCanvas.height = height;
  const ctx = traceCanvas.getContext('2d');
  ctx.drawImage(sourceCanvas, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const options = SVG_TRACE_PRESETS[preset] || SVG_TRACE_PRESETS.balanced;
  const svgString = window.ImageTracer.imagedataToSVG(imageData, options);

  return new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
}

/**
 * Sanitize user-supplied SVG and extract natural dimensions (respecting viewBox).
 */
export function sanitizeSvg(svgText) {
  const parsed = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const svgEl = parsed.documentElement;
  if (parsed.querySelector('parsererror') || !svgEl || svgEl.localName !== 'svg') {
    throw new Error('The selected SVG is invalid.');
  }

  parsed
    .querySelectorAll('script, style, foreignObject, iframe, object, embed, audio, video')
    .forEach((node) => node.remove());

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

  // Extract explicit width/height or fall back to viewBox so aspect ratio is preserved
  let width = parseFloat(svgEl.getAttribute('width') || '');
  let height = parseFloat(svgEl.getAttribute('height') || '');
  const viewBox = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);

  if ((!width || !height) && viewBox.length === 4 && viewBox[2] > 0 && viewBox[3] > 0) {
    width = width || viewBox[2];
    height = height || viewBox[3];
    svgEl.setAttribute('width', String(width));
    svgEl.setAttribute('height', String(height));
  }

  return {
    svg: new XMLSerializer().serializeToString(svgEl),
    width: width > 0 ? Math.round(width) : 800,
    height: height > 0 ? Math.round(height) : 800,
  };
}
