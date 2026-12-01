import React from 'react';
import { Upload } from 'lucide-react';

interface HeaderProps {
  onUploadClick: () => void;
  generatedCount: number;
}

export const Header: React.FC<HeaderProps> = ({ onUploadClick, generatedCount }) => {
  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#09090b]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#darkroom"
          className="font-serif text-xl font-semibold tracking-tight text-[#f4f4f5] whitespace-nowrap shrink-0"
        >
          帧序 · FrameCuration
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
          <a
            href="#darkroom"
            className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            切图暗房
          </a>
          <a
            href="#gallery"
            className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            已生成画廊{generatedCount > 0 ? ` (${generatedCount})` : ''}
          </a>
          <a
            href="#exhibitions"
            className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            大展构图志
          </a>
          <a
            href="#samples"
            className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            示例底片
          </a>
        </nav>

        {/* Zone 3: 1 primary CTA button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onUploadClick}
            className="inline-flex items-center gap-2 rounded-lg bg-[#e5a93b] px-4 py-2 text-xs font-semibold text-[#09090b] transition-colors duration-150 hover:bg-[#f0ba54] active:bg-[#d89828] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" />
            <span>上传原图</span>
          </button>
        </div>
      </div>
    </header>
  );
};
