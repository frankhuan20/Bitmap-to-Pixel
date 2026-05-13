export type LoadedImage = {
  name: string;
  width: number;
  height: number;
  url: string;
  imageData: ImageData;
};

const ACCEPTED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
    throw new Error('请选择 PNG、JPEG 或 WebP 图片。');
  }

  const url = URL.createObjectURL(file);

  try {
    const image = await decodeImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (!context) {
      throw new Error('当前浏览器无法创建 Canvas 2D 上下文。');
    }

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0);

    return {
      name: file.name || 'clipboard-image',
      width: canvas.width,
      height: canvas.height,
      url,
      imageData: context.getImageData(0, 0, canvas.width, canvas.height),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function decodeImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('所选图片无法解码。'));
    image.src = url;
  });
}
