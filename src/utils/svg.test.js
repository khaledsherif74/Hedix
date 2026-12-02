import { describe, expect, it } from 'vitest';
import { svgToDataUrl } from './svg';

describe('svgToDataUrl', () => {
  it('produces an image data URL and encodes markup so it cannot break out of an attribute', () => {
    const url = svgToDataUrl('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>');
    expect(url.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    expect(url).not.toMatch(/[<>"]/);
  });
  it('round-trips through decodeURIComponent', () => {
    const svg = '<svg><title>a & b "c"</title></svg>';
    expect(decodeURIComponent(svgToDataUrl(svg).split(',').slice(1).join(','))).toBe(svg);
  });
});
