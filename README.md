# Bitmap-to-Pixel

Bitmap-to-Pixel is a browser-based tool for turning uploaded or pasted images into pixel-aligned black block redraws. The MVP is focused on high-contrast artwork, line drawings, icons, and pixel art.

## MVP Features

- Upload PNG, JPEG, or WebP images.
- Paste images from the clipboard.
- Keep the original image preview unchanged.
- Generate a white-background redraw with independent black pixel blocks.
- Convert the image in standard pixel redraw mode or outline-only mode.
- Choose `1x1` or `2x2` block sizes.
- Adjust the foreground recognition threshold from `0` to `255`.
- Export the result as SVG, PNG, or BMP.
- Copy the generated redraw to the clipboard as PNG or rich SVG.
- Group file export and clipboard copy actions separately for faster format selection.
- Preserve the original image dimensions in every output.

## Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run test
npm run build
```

## Current Scope

The first release does not import from Figma links. That integration is planned for a later version. Color images are converted to black and white by brightness, and outline mode keeps only the boundary cells between detected foreground and background.
