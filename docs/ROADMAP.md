# Roadmap

## v0.1.0 MVP

- Upload image files.
- Paste images from the clipboard.
- Convert images into black pixel blocks on a white background.
- Support `1x1` and `2x2` block sizes.
- Export SVG with independent `rect` elements.
- Export PNG at the original image size.
- Add focused unit tests and setup documentation.

## v0.1.4 Outline Mode

- Add standard pixel redraw and outline-only conversion modes.
- Reuse `1x1` and `2x2` block size controls for outline output.
- Preserve independent black blocks, white background, and original output dimensions.

## v0.1.5 BMP Export

- Add BMP file export for generated pixel results.
- Group export and clipboard actions into clear operation sections.
- Preserve SVG, PNG, and clipboard behavior.

## v0.2.0 Figma Import

- Read a single Figma frame from a user-provided link.
- Preserve the source frame.
- Create an output frame near the original frame.
- Keep generated Figma blocks independent.

## v0.3.0 Advanced Controls

- Add more block sizes.
- Add batch conversion.
- Add conversion presets for line art, icons, and dense pixel art.
- Add result cleanup controls for isolated specks and continuity repair.
