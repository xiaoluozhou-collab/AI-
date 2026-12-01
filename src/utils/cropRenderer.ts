import JSZip from 'jszip';
import type { CropCandidate, CropMode, ExportOptions, GeneratedCrop, NormalizedBox } from '../types/crop';

/**
 * Downscales an image into a clean JPEG base64 payload for fast multimodal AI vision analysis
 * while preserving aspect ratio and fine visual detail.
 */
export function prepareImageForAnalysis(
  img: HTMLImageElement,
  maxDimension = 1280
): { base64: string; mimeType: string; width: number; height: number } {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;
  const scale = Math.min(1, maxDimension / Math.max(natW, natH));
  const w = Math.max(1, Math.round(natW * scale));
  const h = Math.max(1, Math.round(natH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法创建图像分析画布');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  const base64 = dataUrl.split(',')[1] || '';
  return { base64, mimeType: 'image/jpeg', width: natW, height: natH };
}

/**
 * Generates a crisp thumbnail preview for a candidate crop card in the sidebar.
 */
export function renderCropThumbnail(
  img: HTMLImageElement,
  box: NormalizedBox,
  maxThumbDim = 260
): string {
  const sx = Math.round(box.x * img.naturalWidth);
  const sy = Math.round(box.y * img.naturalHeight);
  const sw = Math.max(1, Math.round(box.width * img.naturalWidth));
  const sh = Math.max(1, Math.round(box.height * img.naturalHeight));

  const scale = Math.min(1, maxThumbDim / Math.max(sw, sh));
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  return canvas.toDataURL('image/jpeg', 0.82);
}

/**
 * Renders both the full-resolution raw crop and the archival museum-mat framed crop.
 */
export function generateHighResCrop(
  img: HTMLImageElement,
  candidate: CropCandidate,
  mode: CropMode,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg'
): GeneratedCrop {
  const sx = Math.max(0, Math.round(candidate.box.x * img.naturalWidth));
  const sy = Math.max(0, Math.round(candidate.box.y * img.naturalHeight));
  const sw = Math.max(16, Math.min(img.naturalWidth - sx, Math.round(candidate.box.width * img.naturalWidth)));
  const sh = Math.max(16, Math.min(img.naturalHeight - sy, Math.round(candidate.box.height * img.naturalHeight)));

  // 1. Raw full-resolution crop
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = sw;
  rawCanvas.height = sh;
  const rawCtx = rawCanvas.getContext('2d');
  if (!rawCtx) {
    throw new Error('无法创建高清裁剪画布');
  }
  rawCtx.imageSmoothingEnabled = true;
  rawCtx.imageSmoothingQuality = 'high';
  rawCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const quality = format === 'image/jpeg' ? 0.95 : undefined;
  const dataUrl = rawCanvas.toDataURL(format, quality);

  // 2. Museum gallery mat border version (archival warm paper border + subtle plate caption)
  const padSide = Math.max(28, Math.round(Math.min(sw, sh) * 0.065));
  const padBottom = Math.max(62, Math.round(padSide * 2.15));
  const framedW = sw + padSide * 2;
  const framedH = sh + padSide + padBottom;

  const matCanvas = document.createElement('canvas');
  matCanvas.width = framedW;
  matCanvas.height = framedH;
  const matCtx = matCanvas.getContext('2d');
  if (!matCtx) {
    throw new Error('无法创建画廊展签画布');
  }

  // Archival paper background
  matCtx.fillStyle = '#F7F5F0';
  matCtx.fillRect(0, 0, framedW, framedH);

  // Subtle inset shadow hairline around photograph
  matCtx.fillStyle = '#E5E1D8';
  matCtx.fillRect(padSide - 1, padSide - 1, sw + 2, sh + 2);

  // Draw crisp cropped photo
  matCtx.imageSmoothingEnabled = true;
  matCtx.imageSmoothingQuality = 'high';
  matCtx.drawImage(rawCanvas, padSide, padSide);

  // Exhibition plate typography at bottom
  const titleSize = Math.max(13, Math.round(padSide * 0.42));
  const metaSize = Math.max(10, Math.round(padSide * 0.28));
  const textY = padSide + sh + Math.round(padBottom * 0.46);

  matCtx.fillStyle = '#18181B';
  matCtx.font = `600 ${titleSize}px "Playfair Display", "Noto Sans SC", Georgia, serif`;
  matCtx.textAlign = 'left';
  matCtx.textBaseline = 'middle';
  const plateNumber = String(candidate.index).padStart(2, '0');
  matCtx.fillText(`Plate ${plateNumber} — ${candidate.title}`, padSide, textY);

  matCtx.fillStyle = '#71717A';
  matCtx.font = `400 ${metaSize}px "IBM Plex Mono", "Noto Sans SC", monospace`;
  matCtx.fillText(
    `${candidate.exhibitionRef} · ${candidate.compositionRule} · ${candidate.aspectRatioLabel} · ${sw}×${sh}px`,
    padSide,
    textY + Math.round(titleSize * 1.35)
  );

  const framedDataUrl = matCanvas.toDataURL(format, quality);

  return {
    id: `gen-${candidate.id}-${Date.now()}`,
    candidateId: candidate.id,
    index: candidate.index,
    title: candidate.title,
    aspectRatioLabel: candidate.aspectRatioLabel,
    exhibitionRef: candidate.exhibitionRef,
    compositionRule: candidate.compositionRule,
    rationale: candidate.rationale,
    mode,
    box: { ...candidate.box },
    pixelWidth: sw,
    pixelHeight: sh,
    dataUrl,
    framedDataUrl,
    createdAt: Date.now(),
  };
}

export function triggerSingleDownload(crop: GeneratedCrop, options: ExportOptions): void {
  const src = options.withGalleryMat ? crop.framedDataUrl : crop.dataUrl;
  const ext = options.format === 'image/png' ? 'png' : 'jpg';
  const safeTitle = crop.title.replace(/[\\/:*?"<>|\s]+/g, '_');
  const plate = String(crop.index).padStart(2, '0');
  const suffix = options.withGalleryMat ? '_gallery' : '';
  const filename = `frame_${plate}_${safeTitle}_${crop.aspectRatioLabel.replace(':', 'x')}${suffix}.${ext}`;

  const link = document.createElement('a');
  link.href = src;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadCropsAsZip(
  crops: GeneratedCrop[],
  options: ExportOptions
): Promise<void> {
  if (crops.length === 0) return;

  const zip = new JSZip();
  const ext = options.format === 'image/png' ? 'png' : 'jpg';
  const folderName = options.withGalleryMat ? 'frame_curation_gallery' : 'frame_curation_crops';
  const folder = zip.folder(folderName);
  if (!folder) return;

  for (const crop of crops) {
    const src = options.withGalleryMat ? crop.framedDataUrl : crop.dataUrl;
    const base64 = src.split(',')[1];
    if (!base64) continue;
    const plate = String(crop.index).padStart(2, '0');
    const safeTitle = crop.title.replace(/[\\/:*?"<>|\s]+/g, '_');
    const filename = `${plate}_${safeTitle}_${crop.aspectRatioLabel.replace(':', 'x')}.${ext}`;
    folder.file(filename, base64, { base64: true });
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${folderName}_${crops.length}pics.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
