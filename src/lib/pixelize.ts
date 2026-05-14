export type PixelBlockSize = 1 | 2;

export type PixelBlock = {
  x: number;
  y: number;
  size: number;
};

export type PixelizeMode = 'solid' | 'outline';

export type PixelizeOptions = {
  blockSize: PixelBlockSize;
  threshold: number;
  mode?: PixelizeMode;
};

export type PixelizeResult = {
  width: number;
  height: number;
  blocks: PixelBlock[];
  warnings: string[];
};

export type ImageDataLike = {
  width: number;
  height: number;
  data: Uint8ClampedArray;
};

const LUMA_RED = 0.2126;
const LUMA_GREEN = 0.7152;
const LUMA_BLUE = 0.0722;

export function pixelizeImageData(
  imageData: ImageDataLike,
  options: PixelizeOptions,
): PixelizeResult {
  const blockSize = options.blockSize;
  const mode = options.mode ?? 'solid';
  const threshold = clampThreshold(options.threshold);
  const blocks: PixelBlock[] = [];
  const warnings: string[] = [];
  const { width, height, data } = imageData;

  if (width % blockSize !== 0 || height % blockSize !== 0) {
    warnings.push(
      `图片尺寸 ${width}x${height} 不能被 ${blockSize}x${blockSize} 整除，边缘不完整网格已跳过。`,
    );
  }

  const maxX = width - (width % blockSize);
  const maxY = height - (height % blockSize);
  const columns = maxX / blockSize;
  const rows = maxY / blockSize;
  const foregroundCells = buildForegroundMask(data, width, columns, rows, blockSize, threshold);

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = cellIndex(column, row, columns);
      const shouldDraw =
        mode === 'outline'
          ? isOutlineCell(foregroundCells, column, row, columns, rows)
          : foregroundCells[index];

      if (shouldDraw) {
        const x = column * blockSize;
        const y = row * blockSize;
        blocks.push({ x, y, size: blockSize });
      }
    }
  }

  return { width, height, blocks, warnings };
}

export function clampThreshold(threshold: number): number {
  if (Number.isNaN(threshold)) return 250;
  return Math.max(0, Math.min(255, Math.round(threshold)));
}

function buildForegroundMask(
  data: Uint8ClampedArray,
  imageWidth: number,
  columns: number,
  rows: number,
  blockSize: number,
  threshold: number,
): boolean[] {
  const cells: boolean[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = column * blockSize;
      const y = row * blockSize;
      const minLum = minCompositeLuminance(data, imageWidth, x, y, blockSize);
      cells.push(minLum < threshold);
    }
  }

  return cells;
}

function isOutlineCell(
  foregroundCells: boolean[],
  column: number,
  row: number,
  columns: number,
  rows: number,
): boolean {
  if (!foregroundCells[cellIndex(column, row, columns)]) return false;

  const neighbors = [
    [column - 1, row],
    [column + 1, row],
    [column, row - 1],
    [column, row + 1],
  ];

  return neighbors.some(([neighborColumn, neighborRow]) => {
    if (
      neighborColumn < 0 ||
      neighborColumn >= columns ||
      neighborRow < 0 ||
      neighborRow >= rows
    ) {
      return true;
    }

    return !foregroundCells[cellIndex(neighborColumn, neighborRow, columns)];
  });
}

function cellIndex(column: number, row: number, columns: number): number {
  return row * columns + column;
}

function minCompositeLuminance(
  data: Uint8ClampedArray,
  imageWidth: number,
  x: number,
  y: number,
  blockSize: number,
): number {
  let minLum = 255;

  for (let py = y; py < y + blockSize; py += 1) {
    for (let px = x; px < x + blockSize; px += 1) {
      const index = (py * imageWidth + px) * 4;
      const alpha = data[index + 3] / 255;
      const red = compositeOverWhite(data[index], alpha);
      const green = compositeOverWhite(data[index + 1], alpha);
      const blue = compositeOverWhite(data[index + 2], alpha);
      const lum = red * LUMA_RED + green * LUMA_GREEN + blue * LUMA_BLUE;
      if (lum < minLum) minLum = lum;
    }
  }

  return minLum;
}

function compositeOverWhite(channel: number, alpha: number): number {
  return channel * alpha + 255 * (1 - alpha);
}
