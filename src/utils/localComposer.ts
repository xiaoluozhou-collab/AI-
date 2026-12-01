import type {
  CompositionGuideType,
  CropCandidate,
  CropMode,
  NormalizedBox,
} from '../types/crop';
import { CROP_FRAME_PALETTE } from '../data/samples';

interface TemplateSpec {
  aspectRatio: number; // width / height
  aspectRatioLabel: string;
  scaleRange: [number, number]; // min/max fraction of bounding dimension
  exhibitionRef: string;
  compositionRule: string;
  guideType: CompositionGuideType;
  usageTag: string;
  titlePrefix: string;
  rationale: string;
  preferNegativeSpace: boolean;
  zoneBias?: 'left' | 'center' | 'right' | 'wide' | 'any';
}

const DOCUMENTARY_TEMPLATES: TemplateSpec[] = [
  {
    aspectRatio: 3 / 2,
    aspectRatioLabel: '3:2',
    scaleRange: [0.58, 0.84],
    exhibitionRef: '荷赛 World Press Photo',
    compositionRule: '三分法环境叙事',
    guideType: 'rule-of-thirds',
    usageTag: '纪实主帧',
    titlePrefix: '环境叙事主视角',
    rationale: '保留主体周边的空间语境与视线呼吸区，呈现经典的 35mm 纪实新闻张力。',
    preferNegativeSpace: true,
    zoneBias: 'wide',
  },
  {
    aspectRatio: 4 / 3,
    aspectRatioLabel: '4:3',
    scaleRange: [0.42, 0.64],
    exhibitionRef: '玛格南 Magnum 当代展',
    compositionRule: '左翼视觉锚点',
    guideType: 'frame-in-frame',
    usageTag: '左侧场景切分',
    titlePrefix: '左侧现场切片',
    rationale: '将画面左侧独立光影与人物动态剥离成篇，利用中画幅 4:3 稳住纵深结构。',
    preferNegativeSpace: true,
    zoneBias: 'left',
  },
  {
    aspectRatio: 4 / 3,
    aspectRatioLabel: '4:3',
    scaleRange: [0.42, 0.64],
    exhibitionRef: '阿尔勒国际摄影节',
    compositionRule: '右翼空间纵深',
    guideType: 'diagonal',
    usageTag: '右侧空间切分',
    titlePrefix: '右侧光影结构',
    rationale: '提取右侧几何线条与空间层次，营造克制冷静的当代画廊观看秩序。',
    preferNegativeSpace: true,
    zoneBias: 'right',
  },
  {
    aspectRatio: 16 / 9,
    aspectRatioLabel: '16:9',
    scaleRange: [0.62, 0.88],
    exhibitionRef: '荷赛长篇视觉叙事',
    compositionRule: '电影感宽幅平衡',
    guideType: 'rule-of-thirds',
    usageTag: '宽画幅定场',
    titlePrefix: '宽银幕定场镜头',
    rationale: '上下适度裁切冗余边缘，强化横向视线流动与故事现场的电影氛围。',
    preferNegativeSpace: true,
    zoneBias: 'center',
  },
  {
    aspectRatio: 4 / 5,
    aspectRatioLabel: '4:5',
    scaleRange: [0.48, 0.72],
    exhibitionRef: '阿尔勒肖像与建筑单元',
    compositionRule: '垂直建筑框式构图',
    guideType: 'frame-in-frame',
    usageTag: '展墙竖幅',
    titlePrefix: '中景静观竖帧',
    rationale: '利用垂直立面与人物比例形成静谧张力，适合画册跨页或展厅单幅装裱。',
    preferNegativeSpace: true,
    zoneBias: 'center',
  },
  {
    aspectRatio: 2.35,
    aspectRatioLabel: '2.35:1',
    scaleRange: [0.7, 0.94],
    exhibitionRef: '玛格南宽银幕群像',
    compositionRule: '水平多层人物呼应',
    guideType: 'diagonal',
    usageTag: '超宽幅叙事',
    titlePrefix: '全景视觉长卷',
    rationale: '收束天地留白并串联横向多组细节，突出多人物、多线索同时发生的现场感。',
    preferNegativeSpace: false,
    zoneBias: 'wide',
  },
  {
    aspectRatio: 3 / 2,
    aspectRatioLabel: '3:2',
    scaleRange: [0.34, 0.52],
    exhibitionRef: '荷赛细节隐喻',
    compositionRule: '黄金分割局部聚焦',
    guideType: 'golden-ratio',
    usageTag: '局部特写',
    titlePrefix: '焦点情绪局部',
    rationale: '深入画面高信息密度区域，以局部光影细节替代宏大全景完成叙事留白。',
    preferNegativeSpace: false,
    zoneBias: 'any',
  },
  {
    aspectRatio: 1,
    aspectRatioLabel: '1:1',
    scaleRange: [0.38, 0.58],
    exhibitionRef: '阿尔勒中画幅方框',
    compositionRule: '对称平衡方画幅',
    guideType: 'symmetry',
    usageTag: '哈苏方画幅',
    titlePrefix: '克制方框切片',
    rationale: '借由 1:1 等边边界弱化方向偏移，突出纹理质感与安静的视觉停顿。',
    preferNegativeSpace: true,
    zoneBias: 'any',
  },
  {
    aspectRatio: 2 / 3,
    aspectRatioLabel: '2:3',
    scaleRange: [0.45, 0.68],
    exhibitionRef: '玛格南街头竖幅',
    compositionRule: '纵深引导线构图',
    guideType: 'diagonal',
    usageTag: '经典竖画幅',
    titlePrefix: '街头纵深竖框',
    rationale: '顺应画面纵向建筑或光线走势，拉升画面高度感与现场沉浸度。',
    preferNegativeSpace: true,
    zoneBias: 'any',
  },
];

const SOCIAL_TEMPLATES: TemplateSpec[] = [
  {
    aspectRatio: 3 / 4,
    aspectRatioLabel: '3:4',
    scaleRange: [0.56, 0.86],
    exhibitionRef: '索尼世界摄影奖视觉单元',
    compositionRule: '黄金视觉中心聚焦',
    guideType: 'golden-ratio',
    usageTag: '小红书 3:4 首图',
    titlePrefix: '高赞封面竖构图',
    rationale: '锁死画面核心主体与最强光影反差，适配移动端瀑布流首图一眼吸睛。',
    preferNegativeSpace: false,
    zoneBias: 'center',
  },
  {
    aspectRatio: 3 / 4,
    aspectRatioLabel: '3:4',
    scaleRange: [0.48, 0.78],
    exhibitionRef: '索尼奖街头创意光影',
    compositionRule: '左翼光影氛围特写',
    guideType: 'rule-of-thirds',
    usageTag: '小红书组图 #2',
    titlePrefix: '左侧氛围感单帧',
    rationale: '截取左侧高质感局部与光影纹理，适合作为社媒图文第二张节奏切换页。',
    preferNegativeSpace: false,
    zoneBias: 'left',
  },
  {
    aspectRatio: 4 / 5,
    aspectRatioLabel: '4:5',
    scaleRange: [0.5, 0.82],
    exhibitionRef: '阿尔勒当代视觉编辑',
    compositionRule: '右翼建筑几何线条',
    guideType: 'diagonal',
    usageTag: 'Instagram 4:5',
    titlePrefix: '右侧线条质感帧',
    rationale: '充分占满社媒竖屏视觉面积，以干净的几何光影塑造高级编辑部调性。',
    preferNegativeSpace: false,
    zoneBias: 'right',
  },
  {
    aspectRatio: 9 / 16,
    aspectRatioLabel: '9:16',
    scaleRange: [0.68, 0.96],
    exhibitionRef: '索尼奖垂直动态美学',
    compositionRule: '满屏纵深引导线',
    guideType: 'symmetry',
    usageTag: '手机壁纸 / 短视频',
    titlePrefix: '全屏沉浸竖版',
    rationale: '贴合 9:16 全屏竖向浏览习惯，顶部适度留白便于排版标题或作为壁纸。',
    preferNegativeSpace: true,
    zoneBias: 'any',
  },
  {
    aspectRatio: 1,
    aspectRatioLabel: '1:1',
    scaleRange: [0.36, 0.62],
    exhibitionRef: '索尼奖色彩情绪特写',
    compositionRule: '高对比中心方框',
    guideType: 'symmetry',
    usageTag: '九宫格 / 头像细节',
    titlePrefix: '高张力色彩特写',
    rationale: '浓缩画面色彩对比最鲜明的视觉片段，极适合朋友圈九宫格或视觉封面点缀。',
    preferNegativeSpace: false,
    zoneBias: 'any',
  },
  {
    aspectRatio: 3 / 4,
    aspectRatioLabel: '3:4',
    scaleRange: [0.34, 0.56],
    exhibitionRef: '当代杂志情绪空镜',
    compositionRule: '三分法局部情绪',
    guideType: 'rule-of-thirds',
    usageTag: '社媒细节空镜',
    titlePrefix: '情绪细节特写',
    rationale: '从大场景中提炼极具松弛感的局部细节，为社媒图文补足叙事节奏。',
    preferNegativeSpace: false,
    zoneBias: 'any',
  },
  {
    aspectRatio: 4 / 5,
    aspectRatioLabel: '4:5',
    scaleRange: [0.42, 0.68],
    exhibitionRef: '索尼奖明暗对照',
    compositionRule: '框中框视觉聚焦',
    guideType: 'frame-in-frame',
    usageTag: 'IG 精修单图',
    titlePrefix: '明暗反差焦点',
    rationale: '突出明暗过渡最锋利的区域，在手机高亮度屏幕上呈现强烈立体层次。',
    preferNegativeSpace: false,
    zoneBias: 'any',
  },
  {
    aspectRatio: 16 / 9,
    aspectRatioLabel: '16:9',
    scaleRange: [0.62, 0.88],
    exhibitionRef: '电影感社媒横图',
    compositionRule: '横向电影氛围裁切',
    guideType: 'diagonal',
    usageTag: '公众号 / 封面横图',
    titlePrefix: '电影感宽幅封面',
    rationale: '保留完整氛围横构图，兼顾公众号头图、B站封面与横屏分享场景。',
    preferNegativeSpace: true,
    zoneBias: 'wide',
  },
  {
    aspectRatio: 9 / 16,
    aspectRatioLabel: '9:16',
    scaleRange: [0.55, 0.85],
    exhibitionRef: '索尼奖街头瞬间',
    compositionRule: '竖屏黄金分割点',
    guideType: 'golden-ratio',
    usageTag: 'Story / 快拍竖图',
    titlePrefix: '快拍瞬间竖切',
    rationale: '把核心视觉落点置于下三分之一或黄金交点，兼顾上方文字叠加空间。',
    preferNegativeSpace: true,
    zoneBias: 'any',
  },
];

function computeIoU(a: NormalizedBox, b: NormalizedBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  if (x2 <= x1 || y2 <= y1) return 0;
  const inter = (x2 - x1) * (y2 - y1);
  const union = a.width * a.height + b.width * b.height - inter;
  return union > 0 ? inter / union : 0;
}

interface SaliencyMaps {
  width: number;
  height: number;
  /** Integral image of combined visual energy (edge + contrast + chroma) */
  integralEnergy: Float64Array;
  /** Integral image of Sobel edge magnitude */
  integralEdge: Float64Array;
  /** Integral image of luminance */
  integralLuma: Float64Array;
  /** Integral image of squared luminance (for variance / contrast) */
  integralLumaSq: Float64Array;
}

function buildSaliencyMaps(img: HTMLImageElement): SaliencyMaps {
  const maxDim = 220;
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const w = aspect >= 1 ? maxDim : Math.max(64, Math.round(maxDim * aspect));
  const h = aspect >= 1 ? Math.max(64, Math.round(maxDim / aspect)) : maxDim;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('无法初始化本地画布上下文');
  }

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const luma = new Float32Array(w * h);
  const chroma = new Float32Array(w * h);
  let meanR = 0;
  let meanG = 0;
  let meanB = 0;

  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    meanR += r;
    meanG += g;
    meanB += b;
    luma[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    chroma[i] = (maxC - minC) / 255;
  }

  meanR /= w * h;
  meanG /= w * h;
  meanB /= w * h;

  const edge = new Float32Array(w * h);
  const energy = new Float32Array(w * h);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const gx =
        -luma[(y - 1) * w + (x - 1)] +
        luma[(y - 1) * w + (x + 1)] -
        2 * luma[y * w + (x - 1)] +
        2 * luma[y * w + (x + 1)] -
        luma[(y + 1) * w + (x - 1)] +
        luma[(y + 1) * w + (x + 1)];
      const gy =
        -luma[(y - 1) * w + (x - 1)] -
        2 * luma[(y - 1) * w + x] -
        luma[(y - 1) * w + (x + 1)] +
        luma[(y + 1) * w + (x - 1)] +
        2 * luma[(y + 1) * w + x] +
        luma[(y + 1) * w + (x + 1)];

      const mag = Math.min(1, Math.hypot(gx, gy) * 0.65);
      edge[idx] = mag;

      const r = data[idx * 4];
      const g = data[idx * 4 + 1];
      const b = data[idx * 4 + 2];
      // Chromatic uniqueness vs global average + warm focal emphasis (skin/tungsten/sunlight)
      const colorDist = Math.hypot(r - meanR, g - meanG, b - meanB) / 442;
      const warmth = Math.max(0, (r - b) / 255) * 0.35;

      energy[idx] = mag * 0.52 + colorDist * 0.28 + chroma[idx] * 0.14 + warmth * 0.06;
    }
  }

  const stride = w + 1;
  const integralEnergy = new Float64Array(stride * (h + 1));
  const integralEdge = new Float64Array(stride * (h + 1));
  const integralLuma = new Float64Array(stride * (h + 1));
  const integralLumaSq = new Float64Array(stride * (h + 1));

  for (let y = 1; y <= h; y++) {
    let rowE = 0;
    let rowEd = 0;
    let rowL = 0;
    let rowLSq = 0;
    for (let x = 1; x <= w; x++) {
      const i = (y - 1) * w + (x - 1);
      rowE += energy[i];
      rowEd += edge[i];
      rowL += luma[i];
      rowLSq += luma[i] * luma[i];
      const ii = y * stride + x;
      const above = (y - 1) * stride + x;
      integralEnergy[ii] = integralEnergy[above] + rowE;
      integralEdge[ii] = integralEdge[above] + rowEd;
      integralLuma[ii] = integralLuma[above] + rowL;
      integralLumaSq[ii] = integralLumaSq[above] + rowLSq;
    }
  }

  return {
    width: w,
    height: h,
    integralEnergy,
    integralEdge,
    integralLuma,
    integralLumaSq,
  };
}

function rectSum(integral: Float64Array, stride: number, x0: number, y0: number, x1: number, y1: number): number {
  return (
    integral[y1 * stride + x1] -
    integral[y0 * stride + x1] -
    integral[y1 * stride + x0] +
    integral[y0 * stride + x0]
  );
}

function scoreCandidateBox(
  maps: SaliencyMaps,
  box: NormalizedBox,
  spec: TemplateSpec,
  mode: CropMode
): number {
  const { width: w, height: h, integralEnergy, integralEdge, integralLuma, integralLumaSq } = maps;
  const stride = w + 1;

  const x0 = Math.max(0, Math.min(w - 2, Math.floor(box.x * w)));
  const y0 = Math.max(0, Math.min(h - 2, Math.floor(box.y * h)));
  const x1 = Math.max(x0 + 2, Math.min(w, Math.ceil((box.x + box.width) * w)));
  const y1 = Math.max(y0 + 2, Math.min(h, Math.ceil((box.y + box.height) * h)));

  const area = Math.max(1, (x1 - x0) * (y1 - y0));
  const bw = x1 - x0;
  const bh = y1 - y0;

  const meanEnergy = rectSum(integralEnergy, stride, x0, y0, x1, y1) / area;
  const meanLuma = rectSum(integralLuma, stride, x0, y0, x1, y1) / area;
  const meanLumaSq = rectSum(integralLumaSq, stride, x0, y0, x1, y1) / area;
  const contrastStd = Math.sqrt(Math.max(0, meanLumaSq - meanLuma * meanLuma));

  // Rule-of-thirds power points energy (4 intersections)
  const thirdX1 = Math.round(x0 + bw / 3);
  const thirdX2 = Math.round(x0 + (2 * bw) / 3);
  const thirdY1 = Math.round(y0 + bh / 3);
  const thirdY2 = Math.round(y0 + (2 * bh) / 3);
  const patchR = Math.max(2, Math.round(Math.min(bw, bh) * 0.12));

  let powerPointScore = 0;
  const points: Array<[number, number]> = [
    [thirdX1, thirdY1],
    [thirdX2, thirdY1],
    [thirdX1, thirdY2],
    [thirdX2, thirdY2],
  ];
  for (const [px, py] of points) {
    const rx0 = Math.max(x0, px - patchR);
    const ry0 = Math.max(y0, py - patchR);
    const rx1 = Math.min(x1, px + patchR);
    const ry1 = Math.min(y1, py + patchR);
    const pArea = Math.max(1, (rx1 - rx0) * (ry1 - ry0));
    powerPointScore = Math.max(
      powerPointScore,
      rectSum(integralEnergy, stride, rx0, ry0, rx1, ry1) / pArea
    );
  }

  // Border cleanliness penalty (avoid slicing awkwardly right through a busy focal subject)
  const borderThick = Math.max(2, Math.round(Math.min(bw, bh) * 0.06));
  const innerX0 = Math.min(x1 - 1, x0 + borderThick);
  const innerY0 = Math.min(y1 - 1, y0 + borderThick);
  const innerX1 = Math.max(innerX0 + 1, x1 - borderThick);
  const innerY1 = Math.max(innerY0 + 1, y1 - borderThick);
  const innerArea = Math.max(1, (innerX1 - innerX0) * (innerY1 - innerY0));
  const innerEdge = rectSum(integralEdge, stride, innerX0, innerY0, innerX1, innerY1);
  const totalEdge = rectSum(integralEdge, stride, x0, y0, x1, y1);
  const borderArea = Math.max(1, area - innerArea);
  const borderEdgeDensity = Math.max(0, totalEdge - innerEdge) / borderArea;
  const innerEdgeDensity = innerEdge / innerArea;

  // Negative space balance: compare left/right or top/bottom halves for breathing room
  const midX = Math.round((x0 + x1) / 2);
  const leftE = rectSum(integralEnergy, stride, x0, y0, midX, y1) / Math.max(1, (midX - x0) * bh);
  const rightE = rectSum(integralEnergy, stride, midX, y0, x1, y1) / Math.max(1, (x1 - midX) * bh);
  const asymmetry = Math.abs(leftE - rightE);

  // Zone bias bonus so crops naturally span left, center, right vignettes across the scene
  const centerX = box.x + box.width / 2;
  let zoneBonus = 0;
  if (spec.zoneBias === 'left') {
    zoneBonus = Math.max(0, 1 - Math.abs(centerX - 0.24) * 2.4) * 0.28;
  } else if (spec.zoneBias === 'right') {
    zoneBonus = Math.max(0, 1 - Math.abs(centerX - 0.76) * 2.4) * 0.28;
  } else if (spec.zoneBias === 'center') {
    zoneBonus = Math.max(0, 1 - Math.abs(centerX - 0.5) * 2.5) * 0.22;
  } else if (spec.zoneBias === 'wide') {
    zoneBonus = box.width * 0.15;
  }

  let score =
    meanEnergy * (mode === 'social' ? 1.45 : 1.05) +
    powerPointScore * 0.95 +
    contrastStd * (mode === 'social' ? 0.85 : 0.45) +
    innerEdgeDensity * 0.45 -
    borderEdgeDensity * (mode === 'documentary' ? 0.55 : 0.35) +
    zoneBonus;

  if (spec.preferNegativeSpace) {
    // Reward tasteful documentary breathing room (moderate asymmetry)
    score += Math.min(0.18, asymmetry * 0.9);
  }

  return score;
}

function getBoxDimensionsForRatio(
  imgAspect: number,
  targetAspect: number,
  scale: number
): { width: number; height: number } {
  // Normalized box (w, h) has pixel aspect ratio: (w * imgW) / (h * imgH) = (w / h) * imgAspect = targetAspect
  // Therefore w / h = targetAspect / imgAspect
  const normRatio = targetAspect / imgAspect;
  let width: number;
  let height: number;
  if (normRatio >= 1) {
    width = Math.min(0.96, scale);
    height = width / normRatio;
    if (height > 0.96) {
      height = 0.96;
      width = height * normRatio;
    }
  } else {
    height = Math.min(0.96, scale);
    width = height * normRatio;
    if (width > 0.96) {
      width = 0.96;
      height = width / normRatio;
    }
  }
  return {
    width: Math.max(0.16, Math.min(0.96, width)),
    height: Math.max(0.16, Math.min(0.96, height)),
  };
}

export function generateLocalExhibitionCrops(
  img: HTMLImageElement,
  mode: CropMode,
  count: number
): CropCandidate[] {
  const maps = buildSaliencyMaps(img);
  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const templates = mode === 'documentary' ? DOCUMENTARY_TEMPLATES : SOCIAL_TEMPLATES;
  const targetCount = Math.max(4, Math.min(9, count));

  const selected: CropCandidate[] = [];

  for (let tIdx = 0; tIdx < templates.length && selected.length < targetCount; tIdx++) {
    const spec = templates[tIdx];
    let bestBox: NormalizedBox | null = null;
    let bestScore = -Infinity;

    const scales = [
      spec.scaleRange[0],
      (spec.scaleRange[0] + spec.scaleRange[1]) / 2,
      spec.scaleRange[1],
    ];

    for (const scale of scales) {
      const { width, height } = getBoxDimensionsForRatio(imgAspect, spec.aspectRatio, scale);
      const maxX = Math.max(0, 1 - width);
      const maxY = Math.max(0, 1 - height);
      const stepsX = maxX > 0.02 ? 12 : 1;
      const stepsY = maxY > 0.02 ? 10 : 1;

      for (let ix = 0; ix <= stepsX; ix++) {
        for (let iy = 0; iy <= stepsY; iy++) {
          const x = stepsX > 0 ? (ix / stepsX) * maxX : 0;
          const y = stepsY > 0 ? (iy / stepsY) * maxY : 0;
          const box: NormalizedBox = { x, y, width, height };

          // Penalize overlapping previously chosen frames to ensure rich spatial diversity
          let maxOverlap = 0;
          for (const prev of selected) {
            maxOverlap = Math.max(maxOverlap, computeIoU(prev.box, box));
          }
          if (maxOverlap > 0.62) continue;

          const baseScore = scoreCandidateBox(maps, box, spec, mode);
          const diversityAdjusted = baseScore - maxOverlap * 0.85;

          if (diversityAdjusted > bestScore) {
            bestScore = diversityAdjusted;
            bestBox = box;
          }
        }
      }
    }

    if (bestBox) {
      const idx = selected.length + 1;
      selected.push({
        id: `local-${mode}-${idx}-${Date.now()}`,
        index: idx,
        title: spec.titlePrefix,
        aspectRatioLabel: spec.aspectRatioLabel,
        exhibitionRef: spec.exhibitionRef,
        compositionRule: spec.compositionRule,
        guideType: spec.guideType,
        usageTag: spec.usageTag,
        rationale: spec.rationale,
        accentColor: CROP_FRAME_PALETTE[(idx - 1) % CROP_FRAME_PALETTE.length],
        box: {
          x: Number(bestBox.x.toFixed(4)),
          y: Number(bestBox.y.toFixed(4)),
          width: Number(bestBox.width.toFixed(4)),
          height: Number(bestBox.height.toFixed(4)),
        },
      });
    }
  }

  return selected;
}
