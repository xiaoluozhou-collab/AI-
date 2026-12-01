import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const CROP_PALETTE = [
  '#E5A93B',
  '#38BDF8',
  '#F472B6',
  '#4ADE80',
  '#FB923C',
  '#A78BFA',
  '#2DD4BF',
  '#F87171',
  '#FACC15',
];

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface RawAiCrop {
  title: string;
  aspectRatioLabel: string;
  exhibitionRef: string;
  compositionRule: string;
  guideType: 'rule-of-thirds' | 'golden-ratio' | 'diagonal' | 'symmetry' | 'frame-in-frame';
  usageTag: string;
  rationale: string;
  box_2d: [number, number, number, number];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function computeIoU(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  if (x2 <= x1 || y2 <= y1) return 0;
  const inter = (x2 - x1) * (y2 - y1);
  const union = a.width * a.height + b.width * b.height - inter;
  return union > 0 ? inter / union : 0;
}

function formatAspectRatio(pixelW: number, pixelH: number): string {
  const ratio = pixelW / Math.max(1, pixelH);
  const presets: Array<{ label: string; value: number }> = [
    { label: '2.35:1', value: 2.35 },
    { label: '16:9', value: 16 / 9 },
    { label: '3:2', value: 1.5 },
    { label: '4:3', value: 4 / 3 },
    { label: '5:4', value: 1.25 },
    { label: '1:1', value: 1.0 },
    { label: '4:5', value: 0.8 },
    { label: '3:4', value: 0.75 },
    { label: '2:3', value: 2 / 3 },
    { label: '9:16', value: 9 / 16 },
  ];
  let best = presets[0];
  let bestDiff = Math.abs(ratio - best.value);
  for (const p of presets) {
    const diff = Math.abs(ratio - p.value);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = p;
    }
  }
  return bestDiff < 0.14 ? best.label : `${ratio.toFixed(2)}:1`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/analyze-crops', async (req: Request, res: Response) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: '未检测到服务端 GEMINI_API_KEY，请在设置面板配置密钥，或切换到「本地极速算法」进行离线切图。',
        });
        return;
      }

      const { imageBase64, mimeType, width, height, mode, count } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        width?: number;
        height?: number;
        mode?: 'documentary' | 'social';
        count?: number;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: '缺少有效的图像数据。' });
        return;
      }

      const safeMode = mode === 'social' ? 'social' : 'documentary';
      const targetCount = clamp(Number(count) || 7, 4, 9);
      const imgW = Math.max(100, Number(width) || 1600);
      const imgH = Math.max(100, Number(height) || 1000);

      const modeInstructions =
        safeMode === 'documentary'
          ? `当前模式：【纪实模式 (Documentary Mode)】
构图与策展准则（参考 2025–2026 荷赛 World Press Photo、阿尔勒国际摄影节 Les Rencontres d'Arles、玛格南 Magnum Contemporary 展览语言）：
1. 叙事完整性优先：避免生硬截断人物头部、眼神或关键动作；为人物视线前方留出充足呼吸空间（Lead Room）。
2. 画幅偏向经典展览画幅：以 3:2、4:3、16:9、2.35:1（宽画幅叙事）为主，辅以 1–2 张克制的 4:5 或 2:3 环境肖像/建筑局部。
3. 空间层次与留白：主动发掘画面中的“框中框（Frame-in-Frame）”、前景遮挡纵深、建筑光影斜切、大面积情绪负空间，以及远近人物呼应关系。
4. 禁止无意义的全图重复框选：每一张切图必须讲述不同的视觉故事或聚焦于原图的不同区域/尺度（全景叙事、中景人物、局部隐喻、建筑几何等）。`
          : `当前模式：【社媒模式 (Social Media Mode)】
构图与策展准则（参考 2025–2026 索尼世界摄影奖 Sony World Photography Awards 视觉冲击单元、小红书/Instagram 当代编辑部高赞摄影美学）：
1. 小屏视觉抓力优先：主体占比充分（约 45%–68%），确保在手机瀑布流缩略图中 0.5 秒内即有清晰主体、高反差光影或强烈色彩碰撞。
2. 画幅偏向移动端爆款比例：优先规划 3:4（小红书黄金首图）、4:5（Instagram 竖屏）、9:16（短视频/壁纸竖屏）和 1:1（正方形组图/细节特写），最多保留 1 张 16:9 横屏电影感氛围图。
3. 情绪焦点与局部美学：大胆发掘光影倒影、局部色彩对比、人物剪影、独特纹理或建筑曲线，打造可以直接发布社媒图文九宫格或封面的高颜值单帧。
4. 多样化机位感：每一张切图必须落在原图不同位置或不同景别（特写、竖构图人物、建筑线条、倒影对称、氛围空镜等），避免高度重叠。`;

      const prompt = `你是一位曾担任荷赛（World Press Photo）、阿尔勒摄影节与索尼世界摄影奖初审评委的资深图片编辑兼视觉构图策展人。
这张输入原图的实际像素尺寸为 ${imgW} x ${imgH}。

${modeInstructions}

任务要求：
请一次性在这张原图上规划出恰好 ${targetCount} 张高质量、彼此差异显著的独立切图方案。
对于每张切图，请输出准确的归一化边界框 box_2d = [ymin, xmin, ymax, xmax]（整数，范围 0 到 1000，其中 0 表示最上/最左，1000 表示最下/最右）。

严格几何约束：
- box_2d 必须精确贴合你所描述的画面真实元素位置（严禁编造画面中不存在的主体！）。
- 每个框的宽度 (xmax - xmin) 和高度 (ymax - ymin) 至少为 180（避免过小失真），且不要全部都是整张原图（面积占比分布在 18% 到 85% 之间，形成丰富的景别梯度）。
- 任意两个切图框的重叠度尽量低（IoU < 0.55），让用户能在一张大片里切出多张视角迥异的作品。
- 所有文案使用简洁、优雅、有专业摄影审美的中文。`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'image/jpeg',
                data: imageBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              crops: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: {
                      type: Type.STRING,
                      description: '4到10个字的优雅中文切图标题，准确描述该框内的真实画面主体',
                    },
                    aspectRatioLabel: {
                      type: Type.STRING,
                      description: '画幅比例标签，例如 3:2, 4:3, 16:9, 3:4, 4:5, 9:16, 1:1',
                    },
                    exhibitionRef: {
                      type: Type.STRING,
                      description: '参考的近期摄影大展流派，例如 荷赛环境叙事、阿尔勒建筑光影、索尼奖高反差视觉、玛格南框中框',
                    },
                    compositionRule: {
                      type: Type.STRING,
                      description: '核心构图法则，例如 三分法视线留白、对角线光影分割、黄金螺旋焦点、镜面倒影对称、前景框式构图',
                    },
                    guideType: {
                      type: Type.STRING,
                      description: '必须是以下之一: rule-of-thirds, golden-ratio, diagonal, symmetry, frame-in-frame',
                    },
                    usageTag: {
                      type: Type.STRING,
                      description: '简短场景定位，例如 展览主图、叙事中景、小红书封面、IG竖屏、手机壁纸',
                    },
                    rationale: {
                      type: Type.STRING,
                      description: '1到2句精炼的策展点评（35字以内），解释为什么这样切构图出彩',
                    },
                    box_2d: {
                      type: Type.ARRAY,
                      items: { type: Type.INTEGER },
                      description: '[ymin, xmin, ymax, xmax] 范围 0-1000',
                    },
                  },
                  required: [
                    'title',
                    'aspectRatioLabel',
                    'exhibitionRef',
                    'compositionRule',
                    'guideType',
                    'usageTag',
                    'rationale',
                    'box_2d',
                  ],
                },
              },
            },
            required: ['crops'],
          },
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        res.status(502).json({ error: '视觉模型未返回有效构图数据，请重试或切换本地视觉算法。' });
        return;
      }

      const parsed = JSON.parse(rawText) as { crops?: RawAiCrop[] };
      const rawCrops = Array.isArray(parsed.crops) ? parsed.crops : [];

      const validGuideTypes = new Set([
        'rule-of-thirds',
        'golden-ratio',
        'diagonal',
        'symmetry',
        'frame-in-frame',
      ]);

      const accepted: Array<{
        id: string;
        index: number;
        title: string;
        aspectRatioLabel: string;
        exhibitionRef: string;
        compositionRule: string;
        guideType: RawAiCrop['guideType'];
        usageTag: string;
        rationale: string;
        accentColor: string;
        box: { x: number; y: number; width: number; height: number };
      }> = [];

      for (const item of rawCrops) {
        if (!Array.isArray(item.box_2d) || item.box_2d.length !== 4) continue;
        const [rawYmin, rawXmin, rawYmax, rawXmax] = item.box_2d;
        const ymin = clamp(Math.min(rawYmin, rawYmax) / 1000, 0, 0.92);
        const xmin = clamp(Math.min(rawXmin, rawXmax) / 1000, 0, 0.92);
        const ymax = clamp(Math.max(rawYmin, rawYmax) / 1000, ymin + 0.12, 1);
        const xmax = clamp(Math.max(rawXmin, rawXmax) / 1000, xmin + 0.12, 1);

        const box = {
          x: Number(xmin.toFixed(4)),
          y: Number(ymin.toFixed(4)),
          width: Number((xmax - xmin).toFixed(4)),
          height: Number((ymax - ymin).toFixed(4)),
        };

        // Filter out near-duplicate boxes
        const duplicate = accepted.some((prev) => computeIoU(prev.box, box) > 0.78);
        if (duplicate) continue;

        const pixelW = box.width * imgW;
        const pixelH = box.height * imgH;
        const idx = accepted.length + 1;

        accepted.push({
          id: `ai-${safeMode}-${idx}-${Date.now()}`,
          index: idx,
          title: item.title?.trim() || `构图方案 ${idx}`,
          aspectRatioLabel: formatAspectRatio(pixelW, pixelH),
          exhibitionRef: item.exhibitionRef?.trim() || (safeMode === 'documentary' ? '荷赛纪实构图' : '索尼奖视觉美学'),
          compositionRule: item.compositionRule?.trim() || '三分法平衡',
          guideType: validGuideTypes.has(item.guideType) ? item.guideType : 'rule-of-thirds',
          usageTag: item.usageTag?.trim() || (safeMode === 'documentary' ? '纪实单帧' : '社媒首图'),
          rationale: item.rationale?.trim() || '基于画面主体与光影层次提取的独立视觉帧。',
          accentColor: CROP_PALETTE[(idx - 1) % CROP_PALETTE.length],
          box,
        });

        if (accepted.length >= targetCount) break;
      }

      if (accepted.length === 0) {
        res.status(502).json({ error: '未能从模型响应中解析出有效切图框，请重新尝试。' });
        return;
      }

      res.json({ crops: accepted, engine: 'ai', mode: safeMode });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '未知服务端错误';
      console.error('[analyze-crops] error:', err);
      let status = 500;
      let userMessage = `AI 构图分析请求失败：${message}`;

      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
        status = 403;
        userMessage = 'API 密钥无效或无权限，请在 Settings > Secrets 面板检查 GEMINI_API_KEY，或先使用「本地极速算法」。';
      } else if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        status = 429;
        userMessage = 'AI 模型配额暂时耗尽，请稍后重试，或切换到「本地极速算法」继续离线切图。';
      }

      res.status(status).json({ error: userMessage });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[FrameCuration] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
