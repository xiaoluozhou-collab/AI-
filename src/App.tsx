import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Cpu,
  Scissors,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Header } from './components/Header';
import { CropCanvasOverlay } from './components/CropCanvasOverlay';
import { CandidateSidebar } from './components/CandidateSidebar';
import { GeneratedGallery } from './components/GeneratedGallery';
import { EXHIBITION_PHILOSOPHIES, SAMPLE_PHOTOS } from './data/samples';
import type {
  CropCandidate,
  CropMode,
  EngineType,
  ExportOptions,
  GeneratedCrop,
  NormalizedBox,
} from './types/crop';
import { generateLocalExhibitionCrops } from './utils/localComposer';
import { generateHighResCrop, prepareImageForAnalysis } from './utils/cropRenderer';

function computeAspectLabel(pixelW: number, pixelH: number): string {
  const ratio = pixelW / Math.max(1, pixelH);
  const presets = [
    { label: '2.35:1', value: 2.35 },
    { label: '16:9', value: 16 / 9 },
    { label: '3:2', value: 1.5 },
    { label: '4:3', value: 4 / 3 },
    { label: '1:1', value: 1.0 },
    { label: '4:5', value: 0.8 },
    { label: '3:4', value: 0.75 },
    { label: '2:3', value: 2 / 3 },
    { label: '9:16', value: 9 / 16 },
  ];
  let best = presets[0];
  let minDiff = Math.abs(ratio - best.value);
  for (const p of presets) {
    const diff = Math.abs(ratio - p.value);
    if (diff < minDiff) {
      minDiff = diff;
      best = p;
    }
  }
  return minDiff < 0.12 ? best.label : `${ratio.toFixed(2)}:1`;
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const didInitialAutoSliceRef = useRef(false);

  // Source photograph state
  const [activeSampleId, setActiveSampleId] = useState<string | null>(SAMPLE_PHOTOS[0].id);
  const [imageUrl, setImageUrl] = useState<string>(SAMPLE_PHOTOS[0].url);
  const [imageTitle, setImageTitle] = useState<string>(SAMPLE_PHOTOS[0].title);
  const [imageNaturalSize, setImageNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null);

  // Pre-slice configuration (Mode pre-selection before slicing)
  const [selectedMode, setSelectedMode] = useState<CropMode>('documentary');
  const [lastSlicedMode, setLastSlicedMode] = useState<CropMode | null>(null);
  const [engine, setEngine] = useState<EngineType>('ai');
  const [lastSlicedEngine, setLastSlicedEngine] = useState<EngineType | null>(null);
  const [cropCount, setCropCount] = useState<number>(7);
  const [hasServerGeminiKey, setHasServerGeminiKey] = useState<boolean | null>(null);

  // Slicing & selection state
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<CropCandidate[]>([]);
  const [activeCandidateId, setActiveCandidateId] = useState<string | null>(null);
  const [hoveredCandidateId, setHoveredCandidateId] = useState<string | null>(null);

  // Generated crops & export options
  const [generatedCrops, setGeneratedCrops] = useState<GeneratedCrop[]>([]);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'image/jpeg',
    withGalleryMat: false,
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Check backend Gemini availability once on mount
  useEffect(() => {
    let mounted = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { hasGeminiKey?: boolean } | null) => {
        if (!mounted || !data) return;
        const available = Boolean(data.hasGeminiKey);
        setHasServerGeminiKey(available);
        if (!available) {
          setEngine('local');
        }
      })
      .catch(() => {
        if (!mounted) return;
        setHasServerGeminiKey(false);
        setEngine('local');
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const generatedCandidateIds = useMemo(
    () => new Set(generatedCrops.map((c) => c.candidateId)),
    [generatedCrops]
  );

  const runLocalSlice = useCallback(
    (img: HTMLImageElement, mode: CropMode, count: number) => {
      const results = generateLocalExhibitionCrops(img, mode, count);
      setCandidates(results);
      setActiveCandidateId(results[0]?.id ?? null);
      setLastSlicedMode(mode);
      setLastSlicedEngine('local');
      setErrorMessage(null);
    },
    []
  );

  const handleAnalyzeAndSlice = useCallback(
    async (overrideEngine?: EngineType) => {
      const img = loadedImageRef.current;
      if (!img || img.naturalWidth === 0) {
        setErrorMessage('原图尚未加载完成，请稍候再试。');
        return;
      }

      const activeEngine = overrideEngine ?? engine;
      setErrorMessage(null);
      setIsAnalyzing(true);

      try {
        if (activeEngine === 'local') {
          // Allow UI to paint loading state briefly before running synchronous pixel analysis
          await new Promise((r) => window.setTimeout(r, 40));
          runLocalSlice(img, selectedMode, cropCount);
          setToastMessage(
            `已按「${selectedMode === 'documentary' ? '纪实模式' : '社媒模式'}」切出 ${cropCount} 组候选构图`
          );
          return;
        }

        // Server-side Gemini multimodal semantic exhibition analysis
        const payload = prepareImageForAnalysis(img, 1280);
        const response = await fetch('/api/analyze-crops', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: payload.base64,
            mimeType: payload.mimeType,
            width: payload.width,
            height: payload.height,
            mode: selectedMode,
            count: cropCount,
          }),
        });

        const data = (await response.json()) as {
          crops?: CropCandidate[];
          error?: string;
        };

        if (!response.ok || !data.crops) {
          throw new Error(data.error || `分析服务返回错误 (${response.status})`);
        }

        setCandidates(data.crops);
        setActiveCandidateId(data.crops[0]?.id ?? null);
        setLastSlicedMode(selectedMode);
        setLastSlicedEngine('ai');
        setToastMessage(
          `AI 策展完成：已按「${selectedMode === 'documentary' ? '纪实模式' : '社媒模式'}」规划 ${data.crops.length} 组切图位置`
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : '切图分析失败，请重试。';
        setErrorMessage(msg);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [engine, selectedMode, cropCount, runLocalSlice]
  );

  const handleImageLoaded = useCallback(
    (img: HTMLImageElement) => {
      loadedImageRef.current = img;
      setImageElement(img);
      setImageNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });

      // On very first open, immediately populate initial exhibition crops on the default sample
      // using zero-latency local analysis so the user sees the viewfinder stage alive right away.
      if (!didInitialAutoSliceRef.current) {
        didInitialAutoSliceRef.current = true;
        runLocalSlice(img, selectedMode, cropCount);
      }
    },
    [runLocalSlice, selectedMode, cropCount]
  );

  const loadNewImageSource = useCallback((url: string, title: string, sampleId: string | null) => {
    setImageUrl((prev) => {
      if (prev.startsWith('blob:')) {
        URL.revokeObjectURL(prev);
      }
      return url;
    });
    setImageTitle(title);
    setActiveSampleId(sampleId);
    setCandidates([]);
    setActiveCandidateId(null);
    setHoveredCandidateId(null);
    setLastSlicedMode(null);
    setLastSlicedEngine(null);
    setErrorMessage(null);
    setToastMessage('原图已载入：请确认「纪实/社媒」模式后点击开始切图');
  }, []);

  const handleFileUpload = useCallback(
    (file: File) => {
      const objectUrl = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      loadNewImageSource(objectUrl, cleanName || '本地上传原图', null);
    },
    [loadNewImageSource]
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
    e.target.value = '';
  };

  const handleUpdateCandidateBox = useCallback(
    (id: string, nextBox: NormalizedBox) => {
      setCandidates((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          const aspectLabel = imageNaturalSize
            ? computeAspectLabel(
                nextBox.width * imageNaturalSize.width,
                nextBox.height * imageNaturalSize.height
              )
            : c.aspectRatioLabel;
          return { ...c, box: nextBox, aspectRatioLabel: aspectLabel };
        })
      );
    },
    [imageNaturalSize]
  );

  const handleGenerateCandidate = useCallback(
    (candidate: CropCandidate) => {
      const img = loadedImageRef.current;
      if (!img || img.naturalWidth === 0) return;

      const modeForCrop = lastSlicedMode ?? selectedMode;
      const generated = generateHighResCrop(img, candidate, modeForCrop, exportOptions.format);

      setGeneratedCrops((prev) => {
        const existsIdx = prev.findIndex((item) => item.candidateId === candidate.id);
        if (existsIdx >= 0) {
          const next = [...prev];
          next[existsIdx] = generated;
          return next;
        }
        return [generated, ...prev];
      });

      const plate = String(candidate.index).padStart(2, '0');
      setToastMessage(
        `已生成 ${plate}. ${candidate.title} (${generated.pixelWidth}×${generated.pixelHeight}px)`
      );
    },
    [exportOptions.format, lastSlicedMode, selectedMode]
  );

  const handleGenerateAll = useCallback(() => {
    const img = loadedImageRef.current;
    if (!img || candidates.length === 0) return;
    const modeForCrop = lastSlicedMode ?? selectedMode;

    const batch = candidates.map((candidate) =>
      generateHighResCrop(img, candidate, modeForCrop, exportOptions.format)
    );

    setGeneratedCrops((prev) => {
      const batchIds = new Set(batch.map((b) => b.candidateId));
      const kept = prev.filter((item) => !batchIds.has(item.candidateId));
      return [...batch, ...kept];
    });

    setToastMessage(`已一次性生成全部 ${batch.length} 张高清切图，已陈列至下方画廊`);
  }, [candidates, exportOptions.format, lastSlicedMode, selectedMode]);

  const modePendingReslice =
    candidates.length > 0 && lastSlicedMode !== null && lastSlicedMode !== selectedMode;

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f4f4f5]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Strict 3-Zone Top Bar */}
      <Header
        onUploadClick={() => fileInputRef.current?.click()}
        generatedCount={generatedCrops.length}
      />

      <main className="mx-auto max-w-[1440px] px-6 pb-20 pt-8">
        {/* Editorial Intro Row */}
        <section id="darkroom" className="scroll-mt-24">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-medium text-[#e5a93b]">
                摄影大展构图暗房 · 单图多帧智能切分
              </p>
              <h1 className="mt-1.5 max-w-3xl font-serif text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl [text-wrap:balance]">
                在一张原片中，发现多幅展览级构图
              </h1>
            </div>
            <p className="max-w-xl text-sm leading-relaxed text-zinc-400">
              切图前可预选「纪实模式」或「社媒模式」，系统参考荷赛、阿尔勒与索尼世界摄影奖构图美学，在原图直接标出多组切图框；选中任意框线即可微调并点击生成高清单图。
            </p>
          </div>

          {/* Pre-Slice Mode & Engine Control Panel (切图前预选模式控制台) */}
          <div className="mt-6 rounded-xl border border-white/8 bg-[#121215] p-4 sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              {/* Step 1: Mode Pre-Selection (纪实模式 vs 社媒模式) */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-zinc-400">
                  第一步 · 切图前预选构图模式
                </span>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setSelectedMode('documentary')}
                    className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-left transition-colors duration-150 cursor-pointer ${
                      selectedMode === 'documentary'
                        ? 'border-[#e5a93b] bg-[#e5a93b]/10 text-zinc-50'
                        : 'border-white/8 bg-[#18181c] text-zinc-400 hover:border-white/18 hover:text-zinc-200'
                    }`}
                  >
                    <Camera
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        selectedMode === 'documentary' ? 'text-[#e5a93b]' : 'text-zinc-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold whitespace-nowrap">纪实模式</span>
                        <span className="font-mono text-[11px] text-zinc-400 tabular-nums whitespace-nowrap">
                          3:2 · 4:3 · 16:9
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-snug text-zinc-400">
                        荷赛 · 玛格南 · 阿尔勒语言，保留环境叙事、框中框与视线留白
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMode('social')}
                    className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-left transition-colors duration-150 cursor-pointer ${
                      selectedMode === 'social'
                        ? 'border-[#e5a93b] bg-[#e5a93b]/10 text-zinc-50'
                        : 'border-white/8 bg-[#18181c] text-zinc-400 hover:border-white/18 hover:text-zinc-200'
                    }`}
                  >
                    <Smartphone
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        selectedMode === 'social' ? 'text-[#e5a93b]' : 'text-zinc-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold whitespace-nowrap">社媒模式</span>
                        <span className="font-mono text-[11px] text-zinc-400 tabular-nums whitespace-nowrap">
                          3:4 · 4:5 · 9:16 · 1:1
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-snug text-zinc-400">
                        索尼奖视觉冲击系，小红书/IG 竖屏高占比焦点与冷暖光影特写
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Step 2: Engine, Crop Count & Primary Slice Action */}
              <div className="flex flex-col gap-2 xl:items-end">
                <span className="text-xs font-medium text-zinc-400">
                  第二步 · 引擎与切图数量，一键标注原图位置
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Engine Toggle */}
                  <div className="flex items-center rounded-lg border border-white/8 bg-[#0b0b0e] p-1">
                    <button
                      type="button"
                      onClick={() => setEngine('ai')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                        engine === 'ai'
                          ? 'bg-zinc-100 text-[#09090b]'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>AI 策展构图</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEngine('local')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                        engine === 'local'
                          ? 'bg-zinc-100 text-[#09090b]'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Cpu className="h-3.5 w-3.5 shrink-0" />
                      <span>本地视觉算法</span>
                    </button>
                  </div>

                  {/* Count Selector */}
                  <div className="flex items-center gap-1 rounded-lg border border-white/8 bg-[#0b0b0e] p-1">
                    <SlidersHorizontal className="ml-2 mr-1 h-3.5 w-3.5 text-zinc-500 shrink-0" />
                    {[5, 7, 9].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setCropCount(n)}
                        className={`rounded-md px-2.5 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                          cropCount === n
                            ? 'bg-zinc-800 text-zinc-100'
                            : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {n}张
                      </button>
                    ))}
                  </div>

                  {/* Primary Action Button */}
                  <button
                    type="button"
                    disabled={isAnalyzing || !imageNaturalSize}
                    onClick={() => handleAnalyzeAndSlice()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#e5a93b] px-5 py-2.5 text-xs font-semibold text-[#09090b] transition-colors duration-150 hover:bg-[#f2be5d] active:bg-[#d69628] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Scissors className="h-4 w-4 shrink-0" />
                    <span>
                      {isAnalyzing
                        ? '正在分析构图…'
                        : candidates.length === 0
                          ? `按${selectedMode === 'documentary' ? '纪实' : '社媒'}模式开始切图`
                          : modePendingReslice
                            ? `按${selectedMode === 'documentary' ? '纪实' : '社媒'}模式重新切图`
                            : '重新智能切图'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Subtle Mode Mismatch Notice */}
            {modePendingReslice && !isAnalyzing && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/6 pt-3 text-xs text-zinc-400">
                <span>
                  您已预选「{selectedMode === 'documentary' ? '纪实模式' : '社媒模式'}」，当前画布仍显示上一次「
                  {lastSlicedMode === 'documentary' ? '纪实模式' : '社媒模式'}」的切图框。
                </span>
                <button
                  type="button"
                  onClick={() => handleAnalyzeAndSlice()}
                  className="font-medium text-[#e5a93b] hover:underline cursor-pointer whitespace-nowrap"
                >
                  立即按新模式切分 →
                </button>
              </div>
            )}

            {/* Honest Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/30 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                  <span>{errorMessage}</span>
                </div>
                {engine === 'ai' && (
                  <button
                    type="button"
                    onClick={() => {
                      setEngine('local');
                      handleAnalyzeAndSlice('local');
                    }}
                    className="rounded bg-red-500/20 px-2.5 py-1 font-medium text-red-100 hover:bg-red-500/30 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    改用本地视觉算法切图
                  </button>
                )}
              </div>
            )}

            {/* Quiet Current Engine Context */}
            {!errorMessage && lastSlicedMode && lastSlicedEngine && (
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/6 pt-2.5 text-xs text-zinc-500">
                <span>
                  当前切图结果：{lastSlicedMode === 'documentary' ? '纪实模式' : '社媒模式'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  引擎：{lastSlicedEngine === 'ai' ? 'AI 策展视觉模型' : '本地像素显著性算法'}
                </span>
                {hasServerGeminiKey && lastSlicedEngine === 'local' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEngine('ai');
                        handleAnalyzeAndSlice('ai');
                      }}
                      className="text-[#e5a93b] hover:underline cursor-pointer"
                    >
                      升级用 AI 语义策展重新切分
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Main 2-Column Lightbox Workspace */}
          <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left 8 columns: Original Photo with Overlaid Crop Viewfinders */}
            <div className="lg:col-span-8">
              <CropCanvasOverlay
                imageUrl={imageUrl}
                imageTitle={imageTitle}
                imageNaturalSize={imageNaturalSize}
                candidates={candidates}
                activeCandidateId={activeCandidateId}
                hoveredCandidateId={hoveredCandidateId}
                generatedIds={generatedCandidateIds}
                isAnalyzing={isAnalyzing}
                onSelectCandidate={setActiveCandidateId}
                onHoverCandidate={setHoveredCandidateId}
                onGenerateCandidate={handleGenerateCandidate}
                onUpdateCandidateBox={handleUpdateCandidateBox}
                onImageLoaded={handleImageLoaded}
                onFileDrop={handleFileUpload}
              />
            </div>

            {/* Right 4 columns: Candidate Crop Cards */}
            <div className="lg:col-span-4">
              <CandidateSidebar
                imageElement={imageElement}
                candidates={candidates}
                mode={lastSlicedMode ?? selectedMode}
                activeCandidateId={activeCandidateId}
                hoveredCandidateId={hoveredCandidateId}
                generatedIds={generatedCandidateIds}
                isAnalyzing={isAnalyzing}
                onSelectCandidate={setActiveCandidateId}
                onHoverCandidate={setHoveredCandidateId}
                onGenerateCandidate={handleGenerateCandidate}
                onGenerateAll={handleGenerateAll}
              />
            </div>
          </div>
        </section>

        {/* Sample Plates Filmstrip */}
        <section id="samples" className="mt-14 scroll-mt-24 border-t border-white/8 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#e5a93b]">示例高像素底片</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-zinc-100">
                切换测试原片或上传您的照片
              </h2>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#141418] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors duration-150 hover:border-[#e5a93b]/50 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" />
              <span>从设备选择照片</span>
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {SAMPLE_PHOTOS.map((sample) => {
              const isCurrent = activeSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => loadNewImageSource(sample.url, sample.title, sample.id)}
                  className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                    isCurrent
                      ? 'border-[#e5a93b] bg-[#161513]'
                      : 'border-white/8 bg-[#121215] hover:border-white/20'
                  }`}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#0a0a0d]">
                    <img
                      src={sample.url}
                      alt={sample.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold text-zinc-100">{sample.title}</h3>
                        <span className="font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                          {isCurrent ? '当前载入' : sample.location}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                        {sample.subtitle}
                      </p>
                    </div>
                    <p className="mt-2.5 text-[11px] text-zinc-500">{sample.recommendedNote}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Generated Crops Gallery */}
        <div className="mt-14">
          <GeneratedGallery
            crops={generatedCrops}
            exportOptions={exportOptions}
            onExportOptionsChange={setExportOptions}
            onRemoveCrop={(id) =>
              setGeneratedCrops((prev) => prev.filter((item) => item.id !== id))
            }
            onClearAll={() => setGeneratedCrops([])}
          />
        </div>

        {/* Recent Photography Exhibition Composition Reference */}
        <section id="exhibitions" className="mt-16 scroll-mt-24 border-t border-white/8 pt-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#e5a93b]">策展美学算法谱系</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-zinc-100">
              参考近期国际摄影大展的构图模型
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              系统将当代大型摄影展的视觉编辑经验拆解为可执行的构图权重——在「纪实模式」中优先保证环境叙事与人物呼吸感，在「社媒模式」中放大光影反差与移动端首图抓力。
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {EXHIBITION_PHILOSOPHIES.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-white/8 bg-[#121215] p-5"
              >
                <div>
                  <p className="font-mono text-xs text-zinc-500 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}. {item.englishName}
                  </p>
                  <h3 className="mt-1.5 font-serif text-lg font-semibold text-zinc-100">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#e5a93b]">
                    {item.modeFocus} · {item.yearTag}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-zinc-400">
                    {item.principles}
                  </p>
                </div>
                <div className="mt-5 border-t border-white/6 pt-3 font-mono text-[11px] text-zinc-500 tabular-nums">
                  常用画幅 · {item.keyRatios}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-white/8 bg-[#09090b] py-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-zinc-500">
          <span>帧序 · FrameCuration — 摄影大展构图多图智能切分暗房</span>
          <span>本地无损裁剪导出 · 图像不留存云端</span>
        </div>
      </footer>

      {/* Crisp Action Toast */}
      {toastMessage && (
        <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-lg border border-white/12 bg-[#16161b]/95 px-4 py-3 text-xs text-zinc-100 shadow-2xl backdrop-blur-md">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#e5a93b]" />
          <span>{toastMessage}</span>
          {generatedCrops.length > 0 && (
            <a
              href="#gallery"
              className="ml-1 font-semibold text-[#e5a93b] hover:underline whitespace-nowrap"
            >
              查看画廊
            </a>
          )}
        </div>
      )}
    </div>
  );
}
