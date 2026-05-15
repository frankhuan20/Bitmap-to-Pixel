import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, ReactNode } from 'react';
import { copyPngBlobToClipboard, copySvgToClipboard } from './lib/clipboard';
import {
  downloadBlob,
  downloadTextFile,
  resultToBmpBlob,
  resultToPngBlob,
  resultToSvg,
} from './lib/exporters';
import { loadImageFile, type LoadedImage } from './lib/image';
import { pixelizeImageData, type PixelBlockSize, type PixelizeMode } from './lib/pixelize';

const DEFAULT_THRESHOLD = 250;
const CONVERSION_MODES: Array<{ value: PixelizeMode; label: string }> = [
  { value: 'solid', label: '像素重绘' },
  { value: 'outline', label: '描边' },
];

type AppStatus = 'idle' | 'loading' | 'ready' | 'error';

function App() {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [mode, setMode] = useState<PixelizeMode>('solid');
  const [blockSize, setBlockSize] = useState<PixelBlockSize>(2);
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD);
  const [status, setStatus] = useState<AppStatus>('idle');
  const [message, setMessage] = useState('上传或粘贴图片后开始转换。');
  const previousUrlRef = useRef<string | null>(null);

  const result = useMemo(() => {
    if (!source) return null;
    return pixelizeImageData(source.imageData, { blockSize, threshold, mode });
  }, [blockSize, mode, source, threshold]);

  const svg = useMemo(() => (result ? resultToSvg(result) : ''), [result]);
  const previewUrl = useMemo(
    () => (svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : ''),
    [svg],
  );

  const loadFile = useCallback(async (file: File) => {
    setStatus('loading');
    setMessage('正在读取图片并采样像素...');

    try {
      const loaded = await loadImageFile(file);
      if (previousUrlRef.current) URL.revokeObjectURL(previousUrlRef.current);
      previousUrlRef.current = loaded.url;
      setSource(loaded);
      setStatus('ready');
      setMessage('图片已载入。调整模式、网格和阈值后即可导出。');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Unable to load the image.');
    }
  }, []);

  useEffect(() => {
    return () => {
      if (previousUrlRef.current) URL.revokeObjectURL(previousUrlRef.current);
    };
  }, []);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = Array.from(event.clipboardData?.items ?? []);
      const imageItem = items.find((item) => item.type.startsWith('image/'));
      const file = imageItem?.getAsFile();

      if (file) {
        event.preventDefault();
        void loadFile(file);
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadFile]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) void loadFile(file);
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file) void loadFile(file);
  };

  const downloadSvg = () => {
    if (!source || !svg) return;
    downloadTextFile(svg, buildFileName(source.name, blockSize, mode, 'svg'), 'image/svg+xml');
  };

  const downloadPngNow = async () => {
    if (!source || !result) return;
    try {
      const blob = await resultToPngBlob(result);
      downloadBlob(blob, buildFileName(source.name, blockSize, mode, 'png'));
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'PNG 导出失败。');
    }
  };

  const downloadBmpNow = () => {
    if (!source || !result) return;
    try {
      const blob = resultToBmpBlob(result);
      downloadBlob(blob, buildFileName(source.name, blockSize, mode, 'bmp'));
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'BMP 导出失败。');
    }
  };

  const copyPngToClipboard = async () => {
    if (!result) return;

    setStatus('loading');
    setMessage('正在复制 PNG 图片...');

    try {
      const blob = await resultToPngBlob(result);
      await copyPngBlobToClipboard(blob);
      setStatus('ready');
      setMessage('PNG 图片已复制到剪切板。');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : '复制 PNG 失败。');
    }
  };

  const copySvgNow = async () => {
    if (!result || !svg) return;

    setStatus('loading');
    setMessage('正在复制 SVG 图片...');

    try {
      const copyMode = await copySvgToClipboard(svg);
      setStatus('ready');
      setMessage(copyMode === 'rich' ? 'SVG 图片已复制到剪切板。' : '已复制 SVG 代码。');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : '复制 SVG 失败。');
    }
  };

  const hasResult = Boolean(source && result);

  return (
    <main className="app-shell">
      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Bitmap-to-Pixel</p>
            <h1>位图转像素网格</h1>
          </div>
          <div className={`status status-${status}`}>{message}</div>
        </header>

        <section className="tool-grid">
          <aside className="control-panel" aria-label="转换控制">
            <label
              className="drop-zone"
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
              />
              <span>上传 PNG、JPEG 或 WebP</span>
              <small>拖拽文件到这里，或在页面任意位置粘贴图片。</small>
            </label>

            <div className="control-group">
              <span className="control-label">转换模式</span>
              <div className="segmented" role="group" aria-label="转换模式">
                {CONVERSION_MODES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={mode === item.value ? 'active' : ''}
                    onClick={() => setMode(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="control-label">像素块尺寸</span>
              <div className="segmented" role="group" aria-label="像素块尺寸">
                {[1, 2].map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={blockSize === size ? 'active' : ''}
                    onClick={() => setBlockSize(size as PixelBlockSize)}
                  >
                    {size}x{size}
                  </button>
                ))}
              </div>
            </div>

            <label className="control-group">
              <span className="control-label">识别阈值</span>
              <input
                type="range"
                min="0"
                max="255"
                value={threshold}
                onChange={(event) => setThreshold(Number(event.target.value))}
              />
              <output>{threshold}</output>
            </label>

            <dl className="stats">
              <div>
                <dt>原图</dt>
                <dd>{source ? `${source.width} x ${source.height}` : '-'}</dd>
              </div>
              <div>
                <dt>输出</dt>
                <dd>{result ? `${result.width} x ${result.height}` : '-'}</dd>
              </div>
              <div>
                <dt>方块</dt>
                <dd>{result ? result.blocks.length.toLocaleString() : '-'}</dd>
              </div>
            </dl>

            {result?.warnings.length ? (
              <div className="warning" role="status">
                {result.warnings.join(' ')}
              </div>
            ) : null}

            <div className="action-panel" aria-label="输出操作">
              <div className="action-section">
                <span className="control-label">导出文件</span>
                <div className="action-grid action-grid-three">
                  <button type="button" onClick={downloadSvg} disabled={!hasResult}>
                    SVG
                  </button>
                  <button type="button" onClick={downloadPngNow} disabled={!hasResult}>
                    PNG
                  </button>
                  <button type="button" onClick={downloadBmpNow} disabled={!hasResult}>
                    BMP
                  </button>
                </div>
              </div>

              <div className="action-section">
                <span className="control-label">复制到剪切板</span>
                <div className="action-grid">
                  <button type="button" onClick={copyPngToClipboard} disabled={!hasResult}>
                    PNG
                  </button>
                  <button type="button" onClick={copySvgNow} disabled={!hasResult}>
                    SVG
                  </button>
                </div>
              </div>
            </div>
          </aside>

          <section className="preview-grid" aria-label="图片预览">
            <Preview title="原图">
              {source ? (
                <img src={source.url} alt={`原图 ${source.name}`} />
              ) : (
                <EmptyState label="尚未载入原图" />
              )}
            </Preview>

            <Preview title={mode === 'outline' ? '描边结果' : '像素重绘'}>
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={mode === 'outline' ? '生成的描边结果' : '生成的像素重绘结果'}
                />
              ) : (
                <EmptyState label="上传后显示重绘结果" />
              )}
            </Preview>
          </section>
        </section>
      </section>
    </main>
  );
}

function Preview({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="preview-panel">
      <h2>{title}</h2>
      <div className="preview-canvas">{children}</div>
    </article>
  );
}

function EmptyState({ label }: { label: string }) {
  return <div className="empty-state">{label}</div>;
}

function buildFileName(
  sourceName: string,
  blockSize: PixelBlockSize,
  mode: PixelizeMode,
  extension: string,
): string {
  const baseName = sourceName.replace(/\.[^.]+$/, '').replace(/[^a-z0-9-_]+/gi, '-');
  const modeName = mode === 'outline' ? 'outline' : 'pixel-redraw';
  return `${baseName || 'bitmap'}-${blockSize}x${blockSize}-${modeName}.${extension}`;
}

export default App;
