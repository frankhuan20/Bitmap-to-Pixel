export type PixelBlockSize = 1 | 2;

export type PixelBlock = {
  x: number;
  y: number;
  size: number;
};

export type PixelizeOptions = {
  blockSize: PixelBlockSize;
  threshold: number;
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

  for (let y = 0; y < maxY; y += blockSize) {
    for (let x = 0; x < maxX; x += blockSize) {
      const minLum = minCompositeLuminance(data, width, x, y, blockSize);
      if (minLum < threshold) {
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
