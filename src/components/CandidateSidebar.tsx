import React, { useMemo } from 'react';
import { Check, Crop as CropIcon, Layers } from 'lucide-react';
import type { CropCandidate, CropMode } from '../types/crop';
import { renderCropThumbnail } from '../utils/cropRenderer';

interface CandidateSidebarProps {
  imageElement: HTMLImageElement | null;
  candidates: CropCandidate[];
  mode: CropMode;
  activeCandidateId: string | null;
  hoveredCandidateId: string | null;
  generatedIds: Set<string>;
  isAnalyzing: boolean;
  onSelectCandidate: (id: string) => void;
  onHoverCandidate: (id: string | null) => void;
  onGenerateCandidate: (candidate: CropCandidate) => void;
  onGenerateAll: () => void;
}

export const CandidateSidebar: React.FC<CandidateSidebarProps> = ({
  imageElement,
  candidates,
  mode,
  activeCandidateId,
  hoveredCandidateId,
  generatedIds,
  isAnalyzing,
  onSelectCandidate,
  onHoverCandidate,
  onGenerateCandidate,
  onGenerateAll,
}) => {
  // Compute real cropped thumbnail previews whenever candidates or their boxes change
  const thumbnails = useMemo(() => {
    const map = new Map<string, string>();
    if (!imageElement || imageElement.naturalWidth === 0) return map;
    for (const c of candidates) {
      try {
        map.set(c.id, renderCropThumbnail(imageElement, c.box, 220));
      } catch {
        // Ignore transient image decode errors
      }
    }
    return map;
  }, [imageElement, candidates]);

  return (
    <aside className="flex flex-col rounded-xl border border-white/8 bg-[#121215]">
      {/* Panel Header */}
      <div className="flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            候选切图方案
            <span className="ml-2 font-mono text-xs font-normal text-zinc-400 tabular-nums">
              {candidates.length} 帧
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            {mode === 'documentary' ? '纪实模式 · 点击任意方案立即生成' : '社媒模式 · 点击任意方案立即生成'}
          </p>
        </div>

        <button
          type="button"
          disabled={candidates.length === 0 || isAnalyzing}
          onClick={onGenerateAll}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#1a1a1f] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors duration-150 hover:border-[#e5a93b]/60 hover:text-[#f3c669] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
        >
          <Layers className="h-3.5 w-3.5 shrink-0" />
          <span>全部生成</span>
        </button>
      </div>

      {/* Candidate List */}
      <div className="flex max-h-[600px] flex-col divide-y divide-white/6 overflow-y-auto">
        {isAnalyzing ? (
          <div className="flex flex-col gap-3 p-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex gap-3 animate-pulse">
                <div className="h-16 w-20 shrink-0 rounded-md bg-zinc-800/80" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3.5 w-2/3 rounded bg-zinc-800/80" />
                  <div className="h-3 w-full rounded bg-zinc-800/60" />
                  <div className="h-3 w-4/5 rounded bg-zinc-800/50" />
                </div>
              </div>
            ))}
          </div>
        ) : candidates.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <CropIcon className="h-7 w-7 text-zinc-600" />
            <p className="mt-3 text-sm font-medium text-zinc-300">尚未执行多图切分</p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              先在上方预选「纪实模式」或「社媒模式」，点击「开始智能切图」即可一次发现多组构图方案。
            </p>
          </div>
        ) : (
          candidates.map((candidate) => {
            const isActive = candidate.id === activeCandidateId;
            const isHovered = candidate.id === hoveredCandidateId;
            const isGenerated = generatedIds.has(candidate.id);
            const plate = String(candidate.index).padStart(2, '0');
            const thumb = thumbnails.get(candidate.id);

            return (
              <div
                key={candidate.id}
                onMouseEnter={() => onHoverCandidate(candidate.id)}
                onMouseLeave={() => onHoverCandidate(null)}
                onClick={() => onSelectCandidate(candidate.id)}
                className={`group flex gap-3.5 px-4 py-3.5 transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-white/[0.06]'
                    : isHovered
                      ? 'bg-white/[0.03]'
                      : 'hover:bg-white/[0.03]'
                }`}
              >
                {/* Live Mini Crop Thumbnail */}
                <div className="relative h-[68px] w-[84px] shrink-0 overflow-hidden rounded bg-[#09090b] ring-1 ring-white/10">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={candidate.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-600">
                      预览
                    </div>
                  )}
                  <span
                    style={{ backgroundColor: candidate.accentColor }}
                    className="absolute top-1 left-1 rounded px-1 py-0.5 font-mono text-[10px] font-semibold leading-none text-[#09090b] tabular-nums"
                  >
                    {plate}
                  </span>
                </div>

                {/* Metadata & Action */}
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-[13px] font-semibold text-zinc-100">
                        {candidate.title}
                      </h3>
                      <span className="font-mono text-[11px] font-medium text-zinc-300 tabular-nums shrink-0">
                        {candidate.aspectRatioLabel}
                      </span>
                    </div>

                    {/* Zero-pill clean unboxed metadata */}
                    <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                      <span>{candidate.exhibitionRef}</span>
                      <span aria-hidden="true" className="mx-1.5 text-zinc-600">·</span>
                      <span>{candidate.compositionRule}</span>
                    </p>

                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                      {candidate.rationale}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="truncate text-[11px] text-zinc-500">
                      {candidate.usageTag}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCandidate(candidate.id);
                        onGenerateCandidate(candidate);
                      }}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                        isGenerated
                          ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-[#e5a93b] text-[#09090b] hover:bg-[#f2be5d]'
                      }`}
                    >
                      {isGenerated ? (
                        <>
                          <Check className="h-3 w-3 shrink-0" />
                          <span>已生成 · 更新</span>
                        </>
                      ) : (
                        <>
                          <CropIcon className="h-3 w-3 shrink-0" />
                          <span>点击生成</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
