import type { SamplePhoto } from '../types/crop';

export const SAMPLE_PHOTOS: SamplePhoto[] = [
  {
    id: 'museum-atrium',
    title: '光影美术馆中庭',
    subtitle: '建筑几何、观展人物、咖啡吧台与旋转楼梯的多层叙事空间',
    url: '/src/assets/images/sample_museum_atrium_1796112103398.jpg',
    location: 'Brutalist Gallery · 28mm',
    recommendedNote: '适合体验建筑线条切分、人物留白与竖屏氛围特写',
  },
  {
    id: 'rainy-avenue',
    title: '蓝调时刻雨夜街巷',
    subtitle: '暖光拉面馆、雨伞行人、水洼倒影与雾气石阶的冷暖碰撞',
    url: '/src/assets/images/sample_rainy_avenue_1796112100824.jpg',
    location: 'Blue Hour Alley · 35mm',
    recommendedNote: '适合体验明暗对比、倒影对称与电影宽画幅切片',
  },
  {
    id: 'harbor-market',
    title: '晨雾海港集市三景',
    subtitle: '渔夫理网、暖灯花摊与逆光骑行者的多人物街头纪实素材',
    url: '/src/assets/images/sample_harbor_market_1796112099977.jpg',
    location: 'Coastal Market · 35mm',
    recommendedNote: '适合一次性从多人物大场景中提取独立肖像与叙事单帧',
  },
];

export interface ExhibitionPhilosophy {
  id: string;
  name: string;
  englishName: string;
  yearTag: string;
  modeFocus: '纪实模式核心参考' | '社媒模式核心参考' | '双模式通用构图母题';
  principles: string;
  keyRatios: string;
}

export const EXHIBITION_PHILOSOPHIES: ExhibitionPhilosophy[] = [
  {
    id: 'wpp',
    name: '荷赛世界新闻摄影展',
    englishName: 'World Press Photo',
    yearTag: '2025–2026 年度策展语言',
    modeFocus: '纪实模式核心参考',
    principles:
      '强调人物与环境的共生关系而非孤立特写；保留视线前方呼吸空间（Lead Room），优先采用非对称平衡与纵深前景框定叙事现场。',
    keyRatios: '3:2 · 4:3 · 16:9',
  },
  {
    id: 'arles',
    name: '阿尔勒国际摄影节',
    englishName: "Les Rencontres d'Arles",
    yearTag: '当代建筑与空间影像单元',
    modeFocus: '双模式通用构图母题',
    principles:
      '克制的客观平视与大面积负空间留白，擅长利用建筑墙面、斜向窗影与走廊切线将复杂大场景拆解为极具秩序感的独立画面。',
    keyRatios: '4:5 · 3:2 · 1:1',
  },
  {
    id: 'swpa',
    name: '索尼世界摄影奖',
    englishName: 'Sony World Photography Awards',
    yearTag: '视觉叙事与街头创意单元',
    modeFocus: '社媒模式核心参考',
    principles:
      '高动态冷暖光影反差（Chiaroscuro）、水面倒影对称与强视觉引导线，让移动端小屏首图在 0.5 秒内建立清晰视觉锚点。',
    keyRatios: '3:4 · 4:5 · 9:16',
  },
  {
    id: 'magnum',
    name: '玛格南当代群展',
    englishName: 'Magnum Contemporary',
    yearTag: '35mm 决定性瞬间与多层次群像',
    modeFocus: '纪实模式核心参考',
    principles:
      '在一张宽视角底片里寻找“框中框”与前景/中景/远景的多重呼应，拒绝生硬截断人物动态，让每张切图都具备独立成篇的故事性。',
    keyRatios: '3:2 · 2.35:1 · 4:3',
  },
];

export const CROP_FRAME_PALETTE = [
  '#E5A93B', // Leica brass amber
  '#38BDF8', // Cool editorial cyan
  '#F472B6', // Darkroom magenta
  '#4ADE80', // Contact-sheet emerald
  '#FB923C', // Tungsten warm orange
  '#A78BFA', // Blue-hour violet
  '#2DD4BF', // Teal highlight
  '#F87171', // Safelight coral
  '#FACC15', // Warm cadmium yellow
];
