import type { PixelizeResult } from './pixelize';

export function resultToSvg(result: PixelizeResult): string {
  const rects = result.blocks
    .map(
      (block) =>
        `<rect x="${block.x}" y="${block.y}" width="${block.size}" height="${block.size}" fill="black" />`,
    )
    .join('\n  ');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${result.width}" height="${result.height}" viewBox="0 0 ${result.width} ${result.height}" shape-rendering="crispEdges">`,
    '  <rect x="0" y="0" width="100%" height="100%" fill="white" />',
    rects ? `  ${rects}` : '',
    '</svg>',
  ]
    .filter(Boolean)
    .join('\n');
}

export function renderResultToCanvas(
  result: PixelizeResult,
  canvas: HTMLCanvasElement,
): void {
  canvas.width = result.width;
  canvas.height = result.height;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas 2D context is not available.');
  }

  context.imageSmoothingEnabled = false;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, result.width, result.height);
  context.fillStyle = '#000000';

  for (const block of result.blocks) {
    context.fillRect(block.x, block.y, block.size, block.size);
  }
}

export function resultToPngBlob(result: PixelizeResult): Promise<Blob> {
  const canvas = document.createElement('canvas');
  renderResultToCanvas(result, canvas);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('当前浏览器无法生成 PNG 图片。'));
    }, 'image/png');
  });
}

export function resultToBmpBlob(result: PixelizeResult): Blob {
  return new Blob([resultToBmpArrayBuffer(result)], { type: 'image/bmp' });
}

export function resultToBmpArrayBuffer(result: PixelizeResult): ArrayBuffer {
  const bytesPerPixel = 3;
  const headerSize = 54;
  const rowStride = Math.ceil((result.width * bytesPerPixel) / 4) * 4;
  const pixelDataSize = rowStride * result.height;
  const fileSize = headerSize + pixelDataSize;
  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);
  const pixels = buildBitmapPixelMask(result);

  view.setUint8(0, 0x42);
  view.setUint8(1, 0x4d);
  view.setUint32(2, fileSize, true);
  view.setUint32(10, headerSize, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, result.width, true);
  view.setInt32(22, result.height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, pixelDataSize, true);
  view.setInt32(38, 2835, true);
  view.setInt32(42, 2835, true);

  for (let y = 0; y < result.height; y += 1) {
    const bmpRow = result.height - 1 - y;
    const rowOffset = headerSize + bmpRow * rowStride;

    for (let x = 0; x < result.width; x += 1) {
      const value = pixels[y * result.width + x] ? 0 : 255;
      const pixelOffset = rowOffset + x * bytesPerPixel;
      view.setUint8(pixelOffset, value);
      view.setUint8(pixelOffset + 1, value);
      view.setUint8(pixelOffset + 2, value);
    }
  }

  return buffer;
}

export function downloadTextFile(content: string, fileName: string, type: string): void {
  const blob = new Blob([content], { type });
  downloadBlob(blob, fileName);
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function buildBitmapPixelMask(result: PixelizeResult): Uint8Array {
  const pixels = new Uint8Array(result.width * result.height);

  for (const block of result.blocks) {
    const maxY = Math.min(result.height, block.y + block.size);
    const maxX = Math.min(result.width, block.x + block.size);

    for (let y = block.y; y < maxY; y += 1) {
      for (let x = block.x; x < maxX; x += 1) {
        pixels[y * result.width + x] = 1;
      }
    }
  }

  return pixels;
}
