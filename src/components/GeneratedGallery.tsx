import React, { useEffect, useState } from 'react';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Download,
  Frame,
  Maximize2,
  Trash2,
  X,
} from 'lucide-react';
import type { ExportOptions, GeneratedCrop } from '../types/crop';
import { downloadCropsAsZip, triggerSingleDownload } from '../utils/cropRenderer';

interface GeneratedGalleryProps {
  crops: GeneratedCrop[];
  exportOptions: ExportOptions;
  onExportOptionsChange: (next: ExportOptions) => void;
  onRemoveCrop: (id: string) => void;
  onClearAll: () => void;
}

export const GeneratedGallery: React.FC<GeneratedGalleryProps> = ({
  crops,
  exportOptions,
  onExportOptionsChange,
  onRemoveCrop,
  onClearAll,
}) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isZipping, setIsZipping] = useState(false);

  const activeLightboxCrop =
    lightboxIndex !== null && lightboxIndex >= 0 && lightboxIndex < crops.length
      ? crops[lightboxIndex]
      : null;

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) => (i === null ? null : (i - 1 + crops.length) % crops.length));
      }
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % crops.length));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, crops.length]);

  const handleBatchZip = async () => {
    if (crops.length === 0 || isZipping) return;
    setIsZipping(true);
    try {
      await downloadCropsAsZip(crops, exportOptions);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <section id="gallery" className="scroll-mt-24 border-t border-white/8 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#e5a93b]">已选定输出展墙</p>
          <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-zinc-100">
            已生成切图画廊
            <span className="ml-3 font-mono text-sm font-normal text-zinc-400 tabular-nums">
              {crops.length} 张成片
            </span>
          </h2>
        </div>

        {/* Export Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Gallery Mat Toggle */}
          <div className="flex items-center rounded-lg bg-[#141418] p-1 border border-white/8">
            <button
              type="button"
              onClick={() => onExportOptionsChange({ ...exportOptions, withGalleryMat: false })}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                !exportOptions.withGalleryMat
                  ? 'bg-zinc-100 text-[#09090b]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              无边原图
            </button>
            <button
              type="button"
              onClick={() => onExportOptionsChange({ ...exportOptions, withGalleryMat: true })}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                exportOptions.withGalleryMat
                  ? 'bg-zinc-100 text-[#09090b]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Frame className="h-3.5 w-3.5 shrink-0" />
              <span>美术馆白边展签</span>
            </button>
          </div>

          {/* Format Toggle */}
          <div className="flex items-center rounded-lg bg-[#141418] p-1 border border-white/8">
            <button
              type="button"
              onClick={() => onExportOptionsChange({ ...exportOptions, format: 'image/jpeg' })}
              className={`rounded-md px-2.5 py-1.5 font-mono text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                exportOptions.format === 'image/jpeg'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              JPG
            </button>
            <button
              type="button"
              onClick={() => onExportOptionsChange({ ...exportOptions, format: 'image/png' })}
              className={`rounded-md px-2.5 py-1.5 font-mono text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                exportOptions.format === 'image/png'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              PNG
            </button>
          </div>

          {crops.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleBatchZip}
                disabled={isZipping}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#e5a93b] px-4 py-2 text-xs font-semibold text-[#09090b] transition-colors duration-150 hover:bg-[#f2be5d] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Archive className="h-3.5 w-3.5 shrink-0" />
                <span>{isZipping ? '打包中…' : `打包下载 ZIP (${crops.length})`}</span>
              </button>

              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#141418] px-3 py-2 text-xs text-zinc-400 transition-colors duration-150 hover:border-red-500/40 hover:text-red-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>清空</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Empty State vs Generated Grid */}
      {crops.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-white/12 bg-[#101014] px-6 py-16 text-center">
          <p className="font-serif text-lg text-zinc-300">展墙待挂片</p>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-500">
            在上方原图取景框或右侧候选清单中，挑选您中意的切图位置并点击「生成此切图」，高清裁剪成片将即刻陈列于此，支持单张下载或打包导出。
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {crops.map((crop, idx) => {
            const displayUrl = exportOptions.withGalleryMat ? crop.framedDataUrl : crop.dataUrl;
            const plate = String(crop.index).padStart(2, '0');

            return (
              <article
                key={crop.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/8 bg-[#121215] transition-colors duration-150 hover:border-white/18"
              >
                {/* Cropped Image Preview */}
                <div
                  onClick={() => setLightboxIndex(idx)}
                  className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#0a0a0d] p-3 cursor-pointer"
                >
                  <img
                    src={displayUrl}
                    alt={crop.title}
                    className="max-h-full max-w-full rounded-[2px] object-contain shadow-lg transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                  <button
                    type="button"
                    aria-label={`放大检视 ${crop.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxIndex(idx);
                    }}
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md bg-[#09090b]/80 text-zinc-200 opacity-0 backdrop-blur-xs transition-opacity duration-150 group-hover:opacity-100 hover:bg-[#09090b] cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Metadata & Export Row */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-zinc-100">
                        <span className="mr-1.5 font-mono text-xs text-[#e5a93b] tabular-nums">
                          {plate}.
                        </span>
                        {crop.title}
                      </h3>
                      <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0">
                        {crop.aspectRatioLabel}
                      </span>
                    </div>

                    {/* Clean unboxed metadata */}
                    <p className="mt-1 text-xs text-zinc-500">
                      <span>{crop.mode === 'documentary' ? '纪实模式' : '社媒模式'}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{crop.exhibitionRef}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="font-mono tabular-nums">
                        {crop.pixelWidth}×{crop.pixelHeight}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-white/6 pt-3">
                    <button
                      type="button"
                      onClick={() => triggerSingleDownload(crop, exportOptions)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-[#09090b] transition-colors duration-150 hover:bg-white cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" />
                      <span>下载高清成片</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveCrop(crop.id)}
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs text-zinc-500 transition-colors duration-150 hover:bg-white/5 hover:text-red-300 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      <span>移除</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {activeLightboxCrop && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/94 p-4 sm:p-8 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0e0e11]"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-4 border-b border-white/8 px-5 py-3.5">
              <div className="min-w-0">
                <h3 className="truncate font-serif text-lg font-semibold text-zinc-100">
                  Plate {String(activeLightboxCrop.index).padStart(2, '0')} — {activeLightboxCrop.title}
                </h3>
                <p className="text-xs text-zinc-400">
                  {activeLightboxCrop.exhibitionRef} · {activeLightboxCrop.compositionRule} ·{' '}
                  <span className="font-mono tabular-nums">
                    {activeLightboxCrop.aspectRatioLabel} ({activeLightboxCrop.pixelWidth}×
                    {activeLightboxCrop.pixelHeight} px)
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onExportOptionsChange({
                      ...exportOptions,
                      withGalleryMat: !exportOptions.withGalleryMat,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#16161b] px-3 py-1.5 text-xs text-zinc-200 hover:border-white/25 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Frame className="h-3.5 w-3.5" />
                  <span>{exportOptions.withGalleryMat ? '切换无边原图' : '预览白边展签'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerSingleDownload(activeLightboxCrop, exportOptions)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#e5a93b] px-3 py-1.5 text-xs font-semibold text-[#09090b] hover:bg-[#f2be5d] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>下载此图</span>
                </button>
                <button
                  type="button"
                  aria-label="关闭大图检视"
                  onClick={() => setLightboxIndex(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Image Display */}
            <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#070709] p-6">
              {crops.length > 1 && (
                <button
                  type="button"
                  aria-label="上一张"
                  onClick={() =>
                    setLightboxIndex((i) => (i === null ? null : (i - 1 + crops.length) % crops.length))
                  }
                  className="absolute left-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#09090b]/80 text-zinc-200 hover:bg-[#18181b] cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <img
                src={
                  exportOptions.withGalleryMat
                    ? activeLightboxCrop.framedDataUrl
                    : activeLightboxCrop.dataUrl
                }
                alt={activeLightboxCrop.title}
                className="max-h-[68vh] max-w-full object-contain shadow-2xl"
              />

              {crops.length > 1 && (
                <button
                  type="button"
                  aria-label="下一张"
                  onClick={() =>
                    setLightboxIndex((i) => (i === null ? null : (i + 1) % crops.length))
                  }
                  className="absolute right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#09090b]/80 text-zinc-200 hover:bg-[#18181b] cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Bottom Curatorial Rationale */}
            <div className="border-t border-white/8 px-5 py-3 text-xs text-zinc-400">
              策展点评：{activeLightboxCrop.rationale}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
