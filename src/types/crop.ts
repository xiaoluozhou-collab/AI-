export type CropMode = 'documentary' | 'social';

export type EngineType = 'ai' | 'local';

export type CompositionGuideType =
  | 'rule-of-thirds'
  | 'golden-ratio'
  | 'diagonal'
  | 'symmetry'
  | 'frame-in-frame';

export interface NormalizedBox {
  /** Left offset in [0, 1] relative to original image width */
  x: number;
  /** Top offset in [0, 1] relative to original image height */
  y: number;
  /** Box width in (0, 1] relative to original image width */
  width: number;
  /** Box height in (0, 1] relative to original image height */
  height: number;
}

export interface CropCandidate {
  id: string;
  index: number;
  title: string;
  aspectRatioLabel: string;
  exhibitionRef: string;
  compositionRule: string;
  guideType: CompositionGuideType;
  rationale: string;
  accentColor: string;
  box: NormalizedBox;
  /** Optional platform / usage hint (e.g., "小红书 3:4 封面" or "荷赛单幅纪实") */
  usageTag: string;
}

export interface GeneratedCrop {
  id: string;
  candidateId: string;
  index: number;
  title: string;
  aspectRatioLabel: string;
  exhibitionRef: string;
  compositionRule: string;
  rationale: string;
  mode: CropMode;
  box: NormalizedBox;
  pixelWidth: number;
  pixelHeight: number;
  dataUrl: string;
  framedDataUrl: string;
  createdAt: number;
}

export interface SamplePhoto {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  location: string;
  recommendedNote: string;
}

export interface ExportOptions {
  format: 'image/jpeg' | 'image/png';
  withGalleryMat: boolean;
}
