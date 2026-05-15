import { describe, expect, it } from 'vitest';
import { resultToBmpArrayBuffer, resultToSvg } from './exporters';
import type { PixelizeResult } from './pixelize';

describe('resultToSvg', () => {
  it('exports white background and independent rects for every black block', () => {
    const result: PixelizeResult = {
      width: 4,
      height: 2,
      warnings: [],
      blocks: [
        { x: 0, y: 0, size: 2 },
        { x: 2, y: 0, size: 2 },
      ],
    };

    const svg = resultToSvg(result);

    expect(svg).toContain('width="4"');
    expect(svg).toContain('height="2"');
    expect(svg).toContain('fill="white"');
    expect(svg.match(/<rect /g)).toHaveLength(3);
    expect(svg.match(/fill="black"/g)).toHaveLength(2);
    expect(svg).not.toContain('<path');
  });
});

describe('resultToBmpArrayBuffer', () => {
  it('exports a 24-bit BMP with the original dimensions', () => {
    const result: PixelizeResult = {
      width: 3,
      height: 2,
      warnings: [],
      blocks: [
        { x: 0, y: 0, size: 1 },
        { x: 2, y: 1, size: 1 },
      ],
    };

    const buffer = resultToBmpArrayBuffer(result);
    const view = new DataView(buffer);

    expect(buffer.byteLength).toBe(78);
    expect(String.fromCharCode(view.getUint8(0), view.getUint8(1))).toBe('BM');
    expect(view.getUint32(2, true)).toBe(buffer.byteLength);
    expect(view.getUint32(10, true)).toBe(54);
    expect(view.getInt32(18, true)).toBe(3);
    expect(view.getInt32(22, true)).toBe(2);
    expect(view.getUint16(28, true)).toBe(24);
  });

  it('writes black blocks and white background in bottom-up BMP rows', () => {
    const result: PixelizeResult = {
      width: 3,
      height: 2,
      warnings: [],
      blocks: [
        { x: 0, y: 0, size: 1 },
        { x: 2, y: 1, size: 1 },
      ],
    };

    const buffer = resultToBmpArrayBuffer(result);

    expect(readBmpPixel(buffer, 3, 2, 0, 0)).toEqual([0, 0, 0]);
    expect(readBmpPixel(buffer, 3, 2, 1, 0)).toEqual([255, 255, 255]);
    expect(readBmpPixel(buffer, 3, 2, 2, 1)).toEqual([0, 0, 0]);
    expect(readBmpPixel(buffer, 3, 2, 0, 1)).toEqual([255, 255, 255]);
  });
});

function readBmpPixel(
  buffer: ArrayBuffer,
  width: number,
  height: number,
  x: number,
  y: number,
): [number, number, number] {
  const bytesPerPixel = 3;
  const headerSize = 54;
  const rowStride = Math.ceil((width * bytesPerPixel) / 4) * 4;
  const rowOffset = headerSize + (height - 1 - y) * rowStride;
  const pixelOffset = rowOffset + x * bytesPerPixel;
  const bytes = new Uint8Array(buffer);

  return [bytes[pixelOffset], bytes[pixelOffset + 1], bytes[pixelOffset + 2]];
}
