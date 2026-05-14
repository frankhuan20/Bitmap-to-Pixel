export type SvgCopyMode = 'rich' | 'text';

export async function copyPngBlobToClipboard(blob: Blob): Promise<void> {
  if (!navigator.clipboard?.write || !('ClipboardItem' in window)) {
    throw new Error('当前浏览器不支持复制 PNG 图片。');
  }

  await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
}

export async function copySvgToClipboard(svg: string): Promise<SvgCopyMode> {
  if (copySvgWithCopyEvent(svg)) {
    return 'rich';
  }

  if (!navigator.clipboard?.writeText) {
    throw new Error('当前浏览器不支持复制 SVG。');
  }

  await navigator.clipboard.writeText(svg);
  return 'text';
}

function copySvgWithCopyEvent(svg: string): boolean {
  const activeElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const textArea = document.createElement('textarea');
  textArea.value = svg;
  textArea.setAttribute('readonly', 'true');
  textArea.style.position = 'fixed';
  textArea.style.top = '0';
  textArea.style.left = '-9999px';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.select();

  const onCopy = (event: ClipboardEvent) => {
    if (!event.clipboardData) return;
    event.preventDefault();
    event.clipboardData.setData('image/svg+xml', svg);
    event.clipboardData.setData('text/html', svg);
    event.clipboardData.setData('text/plain', svg);
    didWrite = true;
  };
  let didWrite = false;

  document.addEventListener('copy', onCopy);

  try {
    return document.execCommand('copy') && didWrite;
  } catch {
    return false;
  } finally {
    document.removeEventListener('copy', onCopy);
    textArea.remove();
    activeElement?.focus();
  }
}
