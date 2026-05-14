import { describe, expect, it } from 'vitest';
import { pixelizeImageData, type ImageDataLike } from './pixelize';

describe('pixelizeImageData', () => {
  it('generates 1x1 blocks on integer pixel coordinates', () => {
    const image = makeImageData(2, 2, [
      [0, 0, 0, 255],
      [255, 255, 255, 255],
      [255, 255, 255, 255],
      [0, 0, 0, 255],
    ]);

    const result = pixelizeImageData(image, { blockSize: 1, threshold: 250 });

    expect(result.width).toBe(2);
    expect(result.height).toBe(2);
    expect(result.blocks).toEqual([
      { x: 0, y: 0, size: 1 },
      { x: 1, y: 1, size: 1 },
    ]);
  });

  it('uses the darkest pixel in a 2x2 cell to preserve thin strokes', () => {
    const image = makeImageData(2, 2, [
      [255, 255, 255, 255],
      [255, 255, 255, 255],
      [255, 255, 255, 255],
      [20, 20, 20, 255],
    ]);

    const result = pixelizeImageData(image, { blockSize: 2, threshold: 250 });

    expect(result.blocks).toEqual([{ x: 0, y: 0, size: 2 }]);
  });

  it('changes block count when threshold changes', () => {
    const image = makeImageData(2, 1, [
      [180, 180, 180, 255],
      [240, 240, 240, 255],
    ]);

    const lowThreshold = pixelizeImageData(image, { blockSize: 1, threshold: 200 });
    const highThreshold = pixelizeImageData(image, { blockSize: 1, threshold: 250 });

    expect(lowThreshold.blocks).toHaveLength(1);
    expect(highThreshold.blocks).toHaveLength(2);
  });

  it('composites transparent pixels over white before thresholding', () => {
    const image = makeImageData(1, 1, [[0, 0, 0, 0]]);

    const result = pixelizeImageData(image, { blockSize: 1, threshold: 250 });

    expect(result.blocks).toHaveLength(0);
  });

  it('warns and skips incomplete edge cells when dimensions are not divisible', () => {
    const image = makeImageData(3, 3, Array.from({ length: 9 }, () => [0, 0, 0, 255]));

    const result = pixelizeImageData(image, { blockSize: 2, threshold: 250 });

    expect(result.width).toBe(3);
    expect(result.height).toBe(3);
    expect(result.warnings).toHaveLength(1);
    expect(result.blocks).toEqual([{ x: 0, y: 0, size: 2 }]);
  });

  it('keeps only boundary cells in outline mode', () => {
    const image = makeImageData(3, 3, Array.from({ length: 9 }, () => [0, 0, 0, 255]));

    const result = pixelizeImageData(image, { blockSize: 1, threshold: 250, mode: 'outline' });

    expect(result.blocks).toEqual([
      { x: 0, y: 0, size: 1 },
      { x: 1, y: 0, size: 1 },
      { x: 2, y: 0, size: 1 },
      { x: 0, y: 1, size: 1 },
      { x: 2, y: 1, size: 1 },
      { x: 0, y: 2, size: 1 },
      { x: 1, y: 2, size: 1 },
      { x: 2, y: 2, size: 1 },
    ]);
  });

  it('uses 2x2 pixel blocks for outline mode', () => {
    const image = makeImageData(6, 6, Array.from({ length: 36 }, () => [0, 0, 0, 255]));

    const result = pixelizeImageData(image, { blockSize: 2, threshold: 250, mode: 'outline' });

    expect(result.width).toBe(6);
    expect(result.height).toBe(6);
    expect(result.blocks).toEqual([
      { x: 0, y: 0, size: 2 },
      { x: 2, y: 0, size: 2 },
      { x: 4, y: 0, size: 2 },
      { x: 0, y: 2, size: 2 },
      { x: 4, y: 2, size: 2 },
      { x: 0, y: 4, size: 2 },
      { x: 2, y: 4, size: 2 },
      { x: 4, y: 4, size: 2 },
    ]);
  });
});

function makeImageData(
  width: number,
  height: number,
  pixels: Array<[number, number, number, number]>,
): ImageDataLike {
  return {
    width,
    height,
    data: new Uint8ClampedArray(pixels.flat()),
  };
}
