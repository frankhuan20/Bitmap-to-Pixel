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

export function resultToSvgBlob(result: PixelizeResult): Blob {
  return new Blob([resultToSvg(result)], { type: 'image/svg+xml' });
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
