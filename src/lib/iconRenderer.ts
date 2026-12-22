import type { IconConfig } from '../types/apk';

export interface RenderedIconAsset {
  path: string;
  label: string;
  size: number;
  category: 'icons' | 'web';
  bytes: Uint8Array;
  dataUrl: string;
  isMaskable?: boolean;
  isForeground?: boolean;
}

export interface IconTargetSpec {
  path: string;
  label: string;
  size: number;
  category: 'icons' | 'web';
  shape: 'square' | 'rounded' | 'circle' | 'foreground' | 'maskable';
}

export const ANDROID_ICON_SPECS: IconTargetSpec[] = [
  { path: 'app/src/main/res/mipmap-mdpi/ic_launcher.png', label: 'mipmap-mdpi (48×48)', size: 48, category: 'icons', shape: 'rounded' },
  { path: 'app/src/main/res/mipmap-mdpi/ic_launcher_round.png', label: 'mipmap-mdpi round (48×48)', size: 48, category: 'icons', shape: 'circle' },
  { path: 'app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png', label: 'mipmap-mdpi foreground (108×108)', size: 108, category: 'icons', shape: 'foreground' },

  { path: 'app/src/main/res/mipmap-hdpi/ic_launcher.png', label: 'mipmap-hdpi (72×72)', size: 72, category: 'icons', shape: 'rounded' },
  { path: 'app/src/main/res/mipmap-hdpi/ic_launcher_round.png', label: 'mipmap-hdpi round (72×72)', size: 72, category: 'icons', shape: 'circle' },
  { path: 'app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png', label: 'mipmap-hdpi foreground (162×162)', size: 162, category: 'icons', shape: 'foreground' },

  { path: 'app/src/main/res/mipmap-xhdpi/ic_launcher.png', label: 'mipmap-xhdpi (96×96)', size: 96, category: 'icons', shape: 'rounded' },
  { path: 'app/src/main/res/mipmap-xhdpi/ic_launcher_round.png', label: 'mipmap-xhdpi round (96×96)', size: 96, category: 'icons', shape: 'circle' },
  { path: 'app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png', label: 'mipmap-xhdpi foreground (216×216)', size: 216, category: 'icons', shape: 'foreground' },

  { path: 'app/src/main/res/mipmap-xxhdpi/ic_launcher.png', label: 'mipmap-xxhdpi (144×144)', size: 144, category: 'icons', shape: 'rounded' },
  { path: 'app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png', label: 'mipmap-xxhdpi round (144×144)', size: 144, category: 'icons', shape: 'circle' },
  { path: 'app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png', label: 'mipmap-xxhdpi foreground (324×324)', size: 324, category: 'icons', shape: 'foreground' },

  { path: 'app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', label: 'mipmap-xxxhdpi (192×192)', size: 192, category: 'icons', shape: 'rounded' },
  { path: 'app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png', label: 'mipmap-xxxhdpi round (192×192)', size: 192, category: 'icons', shape: 'circle' },
  { path: 'app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png', label: 'mipmap-xxxhdpi foreground (432×432)', size: 432, category: 'icons', shape: 'foreground' },

  { path: 'playstore-icon-512x512.png', label: 'Play Store Icon (512×512)', size: 512, category: 'icons', shape: 'square' },
];

export const PWA_ICON_SPECS: IconTargetSpec[] = [
  { path: 'app/src/main/assets/www/icon-192.png', label: 'PWA Icon (192×192)', size: 192, category: 'web', shape: 'rounded' },
  { path: 'app/src/main/assets/www/icon-512.png', label: 'PWA Icon (512×512)', size: 512, category: 'web', shape: 'rounded' },
  { path: 'app/src/main/assets/www/icon-maskable-512.png', label: 'PWA Maskable (512×512)', size: 512, category: 'web', shape: 'maskable' },
  { path: 'app/src/main/assets/www/apple-touch-icon.png', label: 'Apple Touch Icon (180×180)', size: 180, category: 'web', shape: 'square' },
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load icon image'));
    img.src = src;
  });
}

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, size: number, radius: number) {
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.lineTo(size - radius, 0);
  ctx.quadraticCurveTo(size, 0, size, radius);
  ctx.lineTo(size, size - radius);
  ctx.quadraticCurveTo(size, size, size - radius, size);
  ctx.lineTo(radius, size);
  ctx.quadraticCurveTo(0, size, 0, size - radius);
  ctx.lineTo(0, radius);
  ctx.quadraticCurveTo(0, 0, radius, 0);
  ctx.closePath();
}

function fillBackground(ctx: CanvasRenderingContext2D, size: number, icon: IconConfig) {
  if (icon.useGradient) {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, icon.bgColorStart);
    grad.addColorStop(1, icon.bgColorEnd);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = icon.bgColorStart;
  }
  ctx.fillRect(0, 0, size, size);
}

function drawMonogramGlyph(
  ctx: CanvasRenderingContext2D,
  size: number,
  icon: IconConfig,
  scaleFactor: number
) {
  const text = (icon.text || 'A').trim().slice(0, 2).toUpperCase();
  ctx.save();
  ctx.fillStyle = icon.fgColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = Math.round(size * (text.length === 1 ? 0.52 : 0.4) * scaleFactor);
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Hind Siliguri", system-ui, sans-serif`;
  ctx.fillText(text, size / 2, size / 2 + fontSize * 0.04);
  ctx.restore();
}

function drawUploadedImageFit(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number,
  scaleFactor: number
) {
  const box = size * scaleFactor;
  const offset = (size - box) / 2;
  const imgRatio = img.width / img.height;
  let dw = box;
  let dh = box;
  let dx = offset;
  let dy = offset;
  if (imgRatio > 1) {
    dw = box;
    dh = box / imgRatio;
    dy = offset + (box - dh) / 2;
  } else {
    dh = box;
    dw = box * imgRatio;
    dx = offset + (box - dw) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function renderSingleIcon(
  spec: IconTargetSpec,
  icon: IconConfig,
  preloadedImg?: HTMLImageElement | null
): Promise<RenderedIconAsset> {
  const canvas = document.createElement('canvas');
  canvas.width = spec.size;
  canvas.height = spec.size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.clearRect(0, 0, spec.size, spec.size);

  // Clip shape for legacy launcher icons
  ctx.save();
  if (spec.shape === 'rounded') {
    drawRoundedRectPath(ctx, spec.size, spec.size * 0.22);
    ctx.clip();
  } else if (spec.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(spec.size / 2, spec.size / 2, spec.size / 2, 0, Math.PI * 2);
    ctx.clip();
  }

  // Background fill (transparent for adaptive foreground layer)
  if (spec.shape !== 'foreground') {
    fillBackground(ctx, spec.size, icon);
  }

  // Safe zone scaling
  const scaleFactor =
    spec.shape === 'foreground' ? 0.56 : spec.shape === 'maskable' ? 0.72 : 1.0;

  if (icon.mode === 'upload' && preloadedImg) {
    if (spec.shape === 'square' || spec.shape === 'rounded' || spec.shape === 'circle') {
      // Full-bleed cover fit for uploaded icon
      const ratio = preloadedImg.width / preloadedImg.height;
      let dw = spec.size;
      let dh = spec.size;
      let dx = 0;
      let dy = 0;
      if (ratio > 1) {
        dw = spec.size * ratio;
        dx = -(dw - spec.size) / 2;
      } else {
        dh = spec.size / ratio;
        dy = -(dh - spec.size) / 2;
      }
      ctx.drawImage(preloadedImg, dx, dy, dw, dh);
    } else {
      // Safe-zone contain fit for adaptive foreground & maskable icons
      drawUploadedImageFit(ctx, preloadedImg, spec.size, scaleFactor);
    }
  } else {
    drawMonogramGlyph(ctx, spec.size, icon, scaleFactor);
  }

  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  return {
    path: spec.path,
    label: spec.label,
    size: spec.size,
    category: spec.category,
    bytes: dataUrlToBytes(dataUrl),
    dataUrl,
    isMaskable: spec.shape === 'maskable',
    isForeground: spec.shape === 'foreground',
  };
}

export async function renderAllIcons(
  icon: IconConfig,
  includePwaAssets: boolean
): Promise<RenderedIconAsset[]> {
  let preloadedImg: HTMLImageElement | null = null;
  if (icon.mode === 'upload' && icon.uploadedDataUrl) {
    try {
      preloadedImg = await loadImage(icon.uploadedDataUrl);
    } catch {
      preloadedImg = null;
    }
  }

  const specs = includePwaAssets
    ? [...ANDROID_ICON_SPECS, ...PWA_ICON_SPECS]
    : [...ANDROID_ICON_SPECS];

  return Promise.all(specs.map((spec) => renderSingleIcon(spec, icon, preloadedImg)));
}

export async function renderPreviewDataUrl(icon: IconConfig, size = 192): Promise<string> {
  let img: HTMLImageElement | null = null;
  if (icon.mode === 'upload' && icon.uploadedDataUrl) {
    try {
      img = await loadImage(icon.uploadedDataUrl);
    } catch {
      img = null;
    }
  }
  const asset = await renderSingleIcon(
    { path: 'preview.png', label: 'preview', size, category: 'icons', shape: 'rounded' },
    icon,
    img
  );
  return asset.dataUrl;
}
