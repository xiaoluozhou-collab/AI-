import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop as CropIcon,
  Eye,
  EyeOff,
  Grid3X3,
  Move,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { CompositionGuideType, CropCandidate, NormalizedBox } from '../types/crop';

interface CropCanvasOverlayProps {
  imageUrl: string;
  imageTitle: string;
  imageNaturalSize: { width: number; height: number } | null;
  candidates: CropCandidate[];
  activeCandidateId: string | null;
  hoveredCandidateId: string | null;
  generatedIds: Set<string>;
  isAnalyzing: boolean;
  onSelectCandidate: (id: string) => void;
  onHoverCandidate: (id: string | null) => void;
  onGenerateCandidate: (candidate: CropCandidate) => void;
  onUpdateCandidateBox: (id: string, nextBox: NormalizedBox) => void;
  onImageLoaded: (img: HTMLImageElement) => void;
  onFileDrop: (file: File) => void;
}

type DragMode = 'move' | 'nw' | 'ne' | 'sw' | 'se';

interface DragState {
  candidateId: string;
  mode: DragMode;
  startClientX: number;
  startClientY: number;
  startBox: NormalizedBox;
  stageWidth: number;
  stageHeight: number;
  moved: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function CompositionGuideLines({
  guideType,
  color,
}: {
  guideType: CompositionGuideType;
  color: string;
}) {
  if (guideType === 'diagonal') {
    return (
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <line x1="0" y1="0" x2="100" y2="100" stroke={color} strokeOpacity="0.48" strokeWidth="0.45" strokeDasharray="2 2" />
        <line x1="100" y1="0" x2="0" y2="100" stroke={color} strokeOpacity="0.32" strokeWidth="0.4" strokeDasharray="2 2" />
      </svg>
    );
  }

  if (guideType === 'golden-ratio') {
    return (
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <line x1="38.2" y1="0" x2="38.2" y2="100" stroke={color} strokeOpacity="0.5" strokeWidth="0.45" />
        <line x1="61.8" y1="0" x2="61.8" y2="100" stroke={color} strokeOpacity="0.5" strokeWidth="0.45" />
        <line x1="0" y1="38.2" x2="100" y2="38.2" stroke={color} strokeOpacity="0.5" strokeWidth="0.45" />
        <line x1="0" y1="61.8" x2="100" y2="61.8" stroke={color} strokeOpacity="0.5" strokeWidth="0.45" />
        <circle cx="38.2" cy="38.2" r="1.4" fill={color} fillOpacity="0.8" />
        <circle cx="61.8" cy="38.2" r="1.4" fill={color} fillOpacity="0.8" />
      </svg>
    );
  }

  if (guideType === 'symmetry') {
    return (
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <line x1="50" y1="0" x2="50" y2="100" stroke={color} strokeOpacity="0.55" strokeWidth="0.5" strokeDasharray="2.5 2" />
        <line x1="0" y1="50" x2="100" y2="50" stroke={color} strokeOpacity="0.55" strokeWidth="0.5" strokeDasharray="2.5 2" />
      </svg>
    );
  }

  if (guideType === 'frame-in-frame') {
    return (
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <rect
          x="10"
          y="10"
          width="80"
          height="80"
          fill="none"
          stroke={color}
          strokeOpacity="0.45"
          strokeWidth="0.5"
          strokeDasharray="2.5 2"
        />
        <line x1="33.33" y1="10" x2="33.33" y2="90" stroke={color} strokeOpacity="0.28" strokeWidth="0.35" />
        <line x1="66.66" y1="10" x2="66.66" y2="90" stroke={color} strokeOpacity="0.28" strokeWidth="0.35" />
      </svg>
    );
  }

  // Default: rule-of-thirds
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <line x1="33.33" y1="0" x2="33.33" y2="100" stroke={color} strokeOpacity="0.5" strokeWidth="0.45" />
      <line x1="66.66" y1="0" x2="66.66" y2="100" stroke={color} strokeOpacity="0.5" strokeWidth="0.45" />
      <line x1="0" y1="33.33" x2="100" y2="33.33" stroke={color} strokeOpacity="0.5" strokeWidth="0.45" />
      <line x1="0" y1="66.66" x2="100" y2="66.66" stroke={color} strokeOpacity="0.5" strokeWidth="0.45" />
    </svg>
  );
}

export const CropCanvasOverlay: React.FC<CropCanvasOverlayProps> = ({
  imageUrl,
  imageTitle,
  imageNaturalSize,
  candidates,
  activeCandidateId,
  hoveredCandidateId,
  generatedIds,
  isAnalyzing,
  onSelectCandidate,
  onHoverCandidate,
  onGenerateCandidate,
  onUpdateCandidateBox,
  onImageLoaded,
  onFileDrop,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [showAllBoxes, setShowAllBoxes] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [isDragOverFile, setIsDragOverFile] = useState(false);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [imgError, setImgError] = useState(false);

  const focusedId = hoveredCandidateId || activeCandidateId;
  const focusedCandidate = candidates.find((c) => c.id === focusedId) || null;

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!dragState) return;
      const dx = (e.clientX - dragState.startClientX) / Math.max(1, dragState.stageWidth);
      const dy = (e.clientY - dragState.startClientY) / Math.max(1, dragState.stageHeight);

      if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
        dragState.moved = true;
      }

      const minSize = 0.1;
      const { x, y, width, height } = dragState.startBox;
      let nextBox: NormalizedBox = { x, y, width, height };

      if (dragState.mode === 'move') {
        nextBox = {
          x: clamp(x + dx, 0, 1 - width),
          y: clamp(y + dy, 0, 1 - height),
          width,
          height,
        };
      } else if (dragState.mode === 'nw') {
        const nextX = clamp(x + dx, 0, x + width - minSize);
        const nextY = clamp(y + dy, 0, y + height - minSize);
        nextBox = {
          x: nextX,
          y: nextY,
          width: x + width - nextX,
          height: y + height - nextY,
        };
      } else if (dragState.mode === 'ne') {
        const nextY = clamp(y + dy, 0, y + height - minSize);
        const nextW = clamp(width + dx, minSize, 1 - x);
        nextBox = {
          x,
          y: nextY,
          width: nextW,
          height: y + height - nextY,
        };
      } else if (dragState.mode === 'sw') {
        const nextX = clamp(x + dx, 0, x + width - minSize);
        const nextH = clamp(height + dy, minSize, 1 - y);
        nextBox = {
          x: nextX,
          y,
          width: x + width - nextX,
          height: nextH,
        };
      } else if (dragState.mode === 'se') {
        const nextW = clamp(width + dx, minSize, 1 - x);
        const nextH = clamp(height + dy, minSize, 1 - y);
        nextBox = {
          x,
          y,
          width: nextW,
          height: nextH,
        };
      }

      onUpdateCandidateBox(dragState.candidateId, {
        x: Number(nextBox.x.toFixed(4)),
        y: Number(nextBox.y.toFixed(4)),
        width: Number(nextBox.width.toFixed(4)),
        height: Number(nextBox.height.toFixed(4)),
      });
    },
    [dragState, onUpdateCandidateBox]
  );

  const handlePointerUp = useCallback(() => {
    setDragState(null);
  }, []);

  useEffect(() => {
    if (!dragState) return;
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragState, handlePointerMove, handlePointerUp]);

  const startDrag = (
    e: React.PointerEvent,
    candidate: CropCandidate,
    mode: DragMode
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    onSelectCandidate(candidate.id);
    setDragState({
      candidateId: candidate.id,
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startBox: { ...candidate.box },
      stageWidth: rect.width,
      stageHeight: rect.height,
      moved: false,
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onFileDrop(file);
    }
  };

  const visibleCandidates = showAllBoxes
    ? candidates
    : candidates.filter((c) => c.id === focusedId || c.id === activeCandidateId);

  return (
    <div className="flex flex-col gap-3">
      {/* Darkroom Lightbox Stage */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOverFile(true);
        }}
        onDragLeave={() => setIsDragOverFile(false)}
        onDrop={handleDrop}
        className={`relative flex min-h-[420px] lg:min-h-[540px] items-center justify-center overflow-hidden rounded-xl border bg-[#0f0f12] p-4 sm:p-6 transition-colors duration-150 ${
          isDragOverFile ? 'border-[#e5a93b] bg-[#161410]' : 'border-white/8'
        }`}
      >
        {isDragOverFile && (
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-[#09090b]/85 backdrop-blur-xs">
            <Upload className="h-8 w-8 text-[#e5a93b]" />
            <p className="text-sm font-medium text-zinc-100">松开即可载入新原图</p>
          </div>
        )}

        {/* Exact-fit wrapper matching natural photo display rectangle so normalized overlay aligns 1:1 */}
        <div ref={stageRef} className="relative inline-block max-h-[68vh] max-w-full select-none">
          {!imgError ? (
            <img
              src={imageUrl}
              alt={imageTitle}
              referrerPolicy="no-referrer"
              crossOrigin="anonymous"
              onLoad={(e) => onImageLoaded(e.currentTarget)}
              onError={() => setImgError(true)}
              draggable={false}
              className="block max-h-[68vh] w-auto max-w-full rounded-sm object-contain shadow-2xl"
            />
          ) : (
            <div className="flex h-[380px] w-[620px] max-w-full flex-col items-center justify-center gap-3 rounded-lg border border-white/10 bg-[#141418] text-zinc-400">
              <CropIcon className="h-7 w-7 text-zinc-500" />
              <p className="text-sm">图像加载失败，请上传本地照片或切换示例底片</p>
            </div>
          )}

          {/* Subtle darkroom spotlight scrim around the currently focused crop frame */}
          {focusedCandidate && !isAnalyzing && (
            <svg
              className="pointer-events-none absolute inset-0 z-10 h-full w-full transition-opacity duration-150"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <defs>
                <mask id="crop-spotlight-mask">
                  <rect x="0" y="0" width="100" height="100" fill="white" />
                  <rect
                    x={focusedCandidate.box.x * 100}
                    y={focusedCandidate.box.y * 100}
                    width={focusedCandidate.box.width * 100}
                    height={focusedCandidate.box.height * 100}
                    fill="black"
                  />
                </mask>
              </defs>
              <rect
                x="0"
                y="0"
                width="100"
                height="100"
                fill="rgba(5, 5, 7, 0.54)"
                mask="url(#crop-spotlight-mask)"
              />
            </svg>
          )}

          {/* Overlaid candidate crop viewfinders */}
          {!isAnalyzing &&
            visibleCandidates.map((candidate) => {
              const isActive = candidate.id === activeCandidateId;
              const isFocused = candidate.id === focusedId;
              const isGenerated = generatedIds.has(candidate.id);
              const plate = String(candidate.index).padStart(2, '0');
              const pxW = imageNaturalSize
                ? Math.round(candidate.box.width * imageNaturalSize.width)
                : 0;
              const pxH = imageNaturalSize
                ? Math.round(candidate.box.height * imageNaturalSize.height)
                : 0;

              return (
                <div
                  key={candidate.id}
                  onMouseEnter={() => onHoverCandidate(candidate.id)}
                  onMouseLeave={() => onHoverCandidate(null)}
                  onPointerDown={(e) => {
                    if (isActive) {
                      startDrag(e, candidate, 'move');
                    } else {
                      e.stopPropagation();
                      onSelectCandidate(candidate.id);
                    }
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onGenerateCandidate(candidate);
                  }}
                  style={{
                    left: `${candidate.box.x * 100}%`,
                    top: `${candidate.box.y * 100}%`,
                    width: `${candidate.box.width * 100}%`,
                    height: `${candidate.box.height * 100}%`,
                    borderColor: isFocused ? candidate.accentColor : `${candidate.accentColor}99`,
                    zIndex: isActive ? 25 : isFocused ? 22 : 15,
                  }}
                  className={`group absolute border transition-[border-color,opacity,box-shadow] duration-150 ${
                    isActive
                      ? 'cursor-move border-[1.5px] shadow-[0_0_0_1px_rgba(0,0,0,0.65)]'
                      : 'cursor-pointer border hover:border-[1.5px]'
                  } ${focusedId && !isFocused ? 'opacity-45 hover:opacity-95' : 'opacity-100'}`}
                >
                  {/* Viewfinder L-Brackets at 4 corners */}
                  <span
                    style={{ borderColor: candidate.accentColor }}
                    className="pointer-events-none absolute -top-[1px] -left-[1px] h-3 w-3 border-t-2 border-l-2"
                  />
                  <span
                    style={{ borderColor: candidate.accentColor }}
                    className="pointer-events-none absolute -top-[1px] -right-[1px] h-3 w-3 border-t-2 border-r-2"
                  />
                  <span
                    style={{ borderColor: candidate.accentColor }}
                    className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-3 w-3 border-b-2 border-l-2"
                  />
                  <span
                    style={{ borderColor: candidate.accentColor }}
                    className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-3 w-3 border-b-2 border-r-2"
                  />

                  {/* Composition guide lines inside focused/active frame */}
                  {showGuides && isFocused && (
                    <CompositionGuideLines
                      guideType={candidate.guideType}
                      color={candidate.accentColor}
                    />
                  )}

                  {/* Top-left compact viewfinder index tag */}
                  <div
                    style={{
                      backgroundColor: isFocused ? candidate.accentColor : 'rgba(9,9,11,0.82)',
                      color: isFocused ? '#09090b' : '#f4f4f5',
                    }}
                    className="absolute top-1.5 left-1.5 flex items-center gap-1.5 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-tight tabular-nums shadow-sm transition-colors duration-150"
                  >
                    <span>{plate}</span>
                    <span className="opacity-70">{candidate.aspectRatioLabel}</span>
                    {isGenerated && <Check className="h-3 w-3 stroke-[2.5]" />}
                  </div>

                  {/* Floating click-to-generate action bar on the active frame */}
                  {isActive && (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      className="absolute right-1.5 bottom-1.5 flex items-center gap-1.5"
                    >
                      {pxW > 0 && (
                        <span className="hidden sm:inline rounded bg-[#09090b]/85 px-1.5 py-1 font-mono text-[10px] text-zinc-300 tabular-nums backdrop-blur-xs">
                          {pxW}×{pxH}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onGenerateCandidate(candidate);
                        }}
                        className="inline-flex items-center gap-1 rounded bg-[#e5a93b] px-2.5 py-1 text-[11px] font-semibold text-[#09090b] shadow-md transition-colors duration-150 hover:bg-[#f2be5d] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <CropIcon className="h-3 w-3 shrink-0" />
                        <span>{isGenerated ? '重新生成' : '生成此切图'}</span>
                      </button>
                    </div>
                  )}

                  {/* Interactive corner resize handles on active frame */}
                  {isActive && (
                    <>
                      <button
                        type="button"
                        aria-label="调整左上角切图范围"
                        onPointerDown={(e) => startDrag(e, candidate, 'nw')}
                        style={{ borderColor: candidate.accentColor }}
                        className="absolute -top-1.5 -left-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-[2px] border-2 bg-[#09090b]"
                      />
                      <button
                        type="button"
                        aria-label="调整右上角切图范围"
                        onPointerDown={(e) => startDrag(e, candidate, 'ne')}
                        style={{ borderColor: candidate.accentColor }}
                        className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 cursor-nesw-resize rounded-[2px] border-2 bg-[#09090b]"
                      />
                      <button
                        type="button"
                        aria-label="调整左下角切图范围"
                        onPointerDown={(e) => startDrag(e, candidate, 'sw')}
                        style={{ borderColor: candidate.accentColor }}
                        className="absolute -bottom-1.5 -left-1.5 h-3.5 w-3.5 cursor-nesw-resize rounded-[2px] border-2 bg-[#09090b]"
                      />
                      <button
                        type="button"
                        aria-label="调整右下角切图范围"
                        onPointerDown={(e) => startDrag(e, candidate, 'se')}
                        style={{ borderColor: candidate.accentColor }}
                        className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-[2px] border-2 bg-[#09090b]"
                      />
                    </>
                  )}
                </div>
              );
            })}

          {/* Analyzing overlay */}
          {isAnalyzing && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 rounded-sm bg-[#09090b]/72 backdrop-blur-[2px]">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e5a93b]/50 bg-[#09090b]/90 text-[#e5a93b]">
                <Sparkles className="h-5 w-5 animate-pulse" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-zinc-100">正在按大展构图法则分析多组切图位置</p>
                <p className="mt-1 text-xs text-zinc-400">识别人物视线、光影反差与空间几何层次…</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stage Footer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-zinc-400">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-medium text-zinc-200">{imageTitle}</span>
          {imageNaturalSize && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {imageNaturalSize.width} × {imageNaturalSize.height} px
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-zinc-500">
            <Move className="h-3 w-3" />
            点击框线选中，拖动边框可微调，双击或点按钮立即生成
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAllBoxes((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#141418] px-2.5 py-1.5 text-xs text-zinc-300 transition-colors duration-150 hover:border-white/20 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            {showAllBoxes ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{showAllBoxes ? '显示全部切图框' : '仅看当前选中框'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGuides((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              showGuides
                ? 'border-[#e5a93b]/40 bg-[#e5a93b]/10 text-[#f3c669]'
                : 'border-white/10 bg-[#141418] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span>构图辅助线</span>
          </button>
        </div>
      </div>
    </div>
  );
};
