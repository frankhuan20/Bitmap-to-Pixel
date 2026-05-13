import { describe, expect, it } from 'vitest';
import { resultToSvg } from './exporters';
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

