/** Which pixels of a sprite sheet are opaque, for pixel-accurate hit testing. */
export interface AlphaMask {
  isOpaque(x: number, y: number): boolean;
}

export function createAlphaMask(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): AlphaMask {
  return {
    isOpaque(x, y) {
      const px = Math.floor(x);
      const py = Math.floor(y);
      if (px < 0 || py < 0 || px >= width || py >= height) return false;
      return data[(py * width + px) * 4 + 3] > 0;
    },
  };
}

/** Reads an image's pixels through a canvas. */
export function alphaMaskFromImage(image: HTMLImageElement): AlphaMask {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is not available');
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  return createAlphaMask(data, canvas.width, canvas.height);
}
