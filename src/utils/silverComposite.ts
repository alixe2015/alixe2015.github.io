export interface SilverScenicLandmark {
  id: string;
  title: string;
  subtitle: string;
  blessing: string;
  imageUrl: string;
  locationLabel: string;
  warmTint: string;
}

export interface SilverArtStylePreset {
  id: 'warm-portrait' | 'watercolor-heritage' | 'oil-monument';
  name: string;
  desc: string;
  scenicFilter: string;
  portraitFilter: string;
  warmOverlayAlpha: number;
}

export interface SilverDignityPrompt {
  id: string;
  label: string;
  question: string;
  starterNote: string;
}

export const ELDER_DEFAULT_PORTRAIT =
  '/images/elder_sample_portrait_1796788222076.jpg';

export const SILVER_SCENIC_LANDMARKS: SilverScenicLandmark[] = [
  {
    id: 'tiananmen',
    title: '北京 · 天安门金秋晨曦',
    subtitle: '红墙华表 · 时代荣光',
    blessing: '山河安澜 · 岁月托举',
    imageUrl: '/images/scenic_tiananmen_autumn_1796788221680.jpg',
    locationLabel: '北京 · 天安门广场',
    warmTint: 'rgba(235, 178, 92, 0.14)',
  },
  {
    id: 'great-wall',
    title: '万里长城 · 云海日出雄关',
    subtitle: '千峰披金 · 脊梁巍峨',
    blessing: '福寿绵长 · 精神永驻',
    imageUrl: '/images/scenic_great_wall_sunrise_1796788219503.jpg',
    locationLabel: '北京 · 慕田峪长城',
    warmTint: 'rgba(224, 165, 85, 0.16)',
  },
  {
    id: 'guilin',
    title: '桂林漓江 · 烟雨清风山水',
    subtitle: '碧水青峦 · 如画江山',
    blessing: '江山清宁 · 平安顺遂',
    imageUrl: '/images/scenic_guilin_river_mist_1796788220118.jpg',
    locationLabel: '广西 · 桂林漓江',
    warmTint: 'rgba(218, 184, 120, 0.12)',
  },
  {
    id: 'wheat-homeland',
    title: '故乡原野 · 丰收麦浪家园',
    subtitle: '沃野千里 · 炊烟暖阳',
    blessing: '春华秋实 · 根脉绵延',
    imageUrl: '/images/scenic_golden_wheat_homeland_1796788220847.jpg',
    locationLabel: '中原故土 · 丰收麦田',
    warmTint: 'rgba(240, 185, 86, 0.15)',
  },
];

export const SILVER_ART_PRESETS: SilverArtStylePreset[] = [
  {
    id: 'warm-portrait',
    name: '暖阳写实融光',
    desc: '自然柔化病房边缘，统一金色晨光，保留长辈清晰慈祥面容',
    scenicFilter: 'contrast(104%) saturate(108%) brightness(98%)',
    portraitFilter: 'contrast(104%) saturate(102%) sepia(10%) brightness(102%)',
    warmOverlayAlpha: 0.12,
  },
  {
    id: 'watercolor-heritage',
    name: '手绘水彩山河',
    desc: '将环境与服饰化为温润水彩笔触，优雅淡化医院病服细节',
    scenicFilter: 'saturate(116%) contrast(106%) brightness(104%) blur(0.4px)',
    portraitFilter: 'saturate(110%) contrast(108%) sepia(18%) brightness(104%)',
    warmOverlayAlpha: 0.16,
  },
  {
    id: 'oil-monument',
    name: '典藏油画荣光',
    desc: '厚重暖金历史画卷质感，适合装裱相框与家族传世收藏',
    scenicFilter: 'contrast(118%) saturate(120%) sepia(18%) brightness(96%)',
    portraitFilter: 'contrast(112%) saturate(108%) sepia(24%) brightness(98%)',
    warmOverlayAlpha: 0.2,
  },
];

export const SILVER_DIGNITY_PROMPTS: SilverDignityPrompt[] = [
  {
    id: 'tiananmen-wish',
    label: '山河寄语',
    question: '如果站在天安门广场或祖国山河前，最想对家里小辈叮嘱哪句贴心话？',
    starterNote:
      '孩子们，我这辈子赶上了好时候，看山河一天天好起来心里踏实。你们好好吃饭、彼此照应，平平安安就是我最大的福气。',
  },
  {
    id: 'lifelong-pride',
    label: '一生荣光',
    question: '回望八十载岁月，这辈子最让您心里踏实、最感到自豪的一件事是什么？',
    starterNote:
      '一辈子勤勤恳恳把一大家子拉扯大，看着儿孙堂堂正正做人、热热闹闹过日子，这辈子值了，没留啥遗憾。',
  },
  {
    id: 'hometown-echo',
    label: '乡音留念',
    question: '如果给孩子留一段能一直听到的乡音或叮咛，您最想在话筒前说什么？',
    starterNote:
      '听见我的声音就当我在身边呢。逢年过节别忘了回老屋走走，院子里的太阳还跟从前一样暖和。',
  },
  {
    id: 'family-blessing',
    label: '传家家训',
    question: '留给重孙辈一句最朴实的祝愿，希望他们记住这个家的什么模样？',
    starterNote:
      '做人要心宽，干活要实在。无论走多远，心里都要装得下祖国这么大的好山好水，也装得下一家人围坐的那盏灯。',
  },
];

export interface SilverCompositeOptions {
  scenic: SilverScenicLandmark;
  portraitUrl: string;
  artPreset: SilverArtStylePreset;
  honoredName: string;
  age?: number;
  hospitalName?: string;
  portraitScale: number; // 0.65 - 1.35
  portraitOffsetX: number; // -25 to 25 (%)
  portraitOffsetY: number; // -20 to 20 (%)
  featherStrength: number; // 0.35 - 0.85
  warmthBlend: number; // 0 - 100
}

export interface SilverCompositeRenderOptions {
  width?: number;
  format?: 'png' | 'jpeg';
  quality?: number;
  targetCanvas?: HTMLCanvasElement;
  shouldCommit?: () => boolean;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
  imageCache.set(src, promise);
  if (imageCache.size > 12) {
    const oldest = imageCache.keys().next().value;
    if (oldest) imageCache.delete(oldest);
  }
  promise.catch(() => imageCache.delete(src));
  return promise;
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetX: number,
  targetY: number,
  targetW: number,
  targetH: number
) {
  const imgRatio = img.width / img.height;
  const targetRatio = targetW / targetH;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, targetX, targetY, targetW, targetH);
}

/**
 * Composites an elder portrait into a solemn Chinese scenic backdrop with
 * feathered radial masking, warm key-light matching, and museum brass seal.
 */
export async function composeSilverPostcardImage(
  options: SilverCompositeOptions,
  render: SilverCompositeRenderOptions = {}
): Promise<string> {
  const width = render.width ?? 1200;
  const height = Math.round(width * 0.75);
  const scale = width / 1200;
  // Each composite draws on its own canvas so overlapping async runs can never
  // accumulate multiple offset copies of the portrait on a shared canvas.
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Base warm parchment background fallback
  ctx.fillStyle = '#241d15';
  ctx.fillRect(0, 0, width, height);

  // 1. Draw Scenic Background
  try {
    const scenicImg = await loadImage(options.scenic.imageUrl);
    ctx.save();
    ctx.filter = options.artPreset.scenicFilter;
    drawImageCover(ctx, scenicImg, 0, 0, width, height);
    ctx.restore();
  } catch {
    const fallbackGrad = ctx.createLinearGradient(0, 0, 0, height);
    fallbackGrad.addColorStop(0, '#8f5d38');
    fallbackGrad.addColorStop(1, '#261b12');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle scenic warm atmospheric veil
  ctx.fillStyle = options.scenic.warmTint;
  ctx.fillRect(0, 0, width, height);

  // Bottom warm vignette to ground portrait naturally
  const bottomVignette = ctx.createLinearGradient(0, height * 0.45, 0, height);
  bottomVignette.addColorStop(0, 'rgba(28, 20, 14, 0)');
  bottomVignette.addColorStop(1, 'rgba(20, 14, 10, 0.58)');
  ctx.fillStyle = bottomVignette;
  ctx.fillRect(0, 0, width, height);

  // 2. Prepare Feathered Portrait Layer on Offscreen Canvas
  const centerX = width * (0.5 + options.portraitOffsetX / 100);
  const centerY = height * (0.58 + options.portraitOffsetY / 100);
  const boxW = Math.round(520 * options.portraitScale * scale);
  const boxH = Math.round(660 * options.portraitScale * scale);

  // Soft warm rim halo behind the elder portrait ("山河暖阳托举感")
  const haloGrad = ctx.createRadialGradient(
    centerX,
    centerY - boxH * 0.08,
    boxW * 0.15,
    centerX,
    centerY,
    boxW * 0.72
  );
  haloGrad.addColorStop(0, `rgba(252, 222, 162, ${0.26 + (options.warmthBlend / 100) * 0.18})`);
  haloGrad.addColorStop(0.6, 'rgba(235, 180, 100, 0.08)');
  haloGrad.addColorStop(1, 'rgba(235, 180, 100, 0)');
  ctx.fillStyle = haloGrad;
  ctx.fillRect(0, 0, width, height);

  try {
    const portraitImg = await loadImage(options.portraitUrl);
    const offscreen = document.createElement('canvas');
    offscreen.width = boxW;
    offscreen.height = boxH;
    const octx = offscreen.getContext('2d');

    if (octx) {
      octx.save();
      octx.filter = `${options.artPreset.portraitFilter} sepia(${Math.round(
        (options.warmthBlend / 100) * 18
      )}%)`;
      drawImageCover(octx, portraitImg, 0, 0, boxW, boxH);
      octx.restore();

      // Match warm golden light onto portrait
      octx.fillStyle = `rgba(245, 195, 120, ${
        options.artPreset.warmOverlayAlpha * (options.warmthBlend / 100)
      })`;
      octx.globalCompositeOperation = 'soft-light';
      octx.fillRect(0, 0, boxW, boxH);

      // Feathered elliptical edge mask so ward edges dissolve gracefully
      octx.globalCompositeOperation = 'destination-in';
      const innerR = boxW * Math.max(0.18, 0.45 - options.featherStrength * 0.22);
      const outerR = boxW * 0.5;
      const maskGrad = octx.createRadialGradient(
        boxW * 0.5,
        boxH * 0.44,
        innerR,
        boxW * 0.5,
        boxH * 0.48,
        outerR
      );
      maskGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      maskGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.92)');
      maskGrad.addColorStop(0.82, 'rgba(0, 0, 0, 0.42)');
      maskGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      octx.fillStyle = maskGrad;
      octx.fillRect(0, 0, boxW, boxH);

      // Soft bottom fade to integrate lower torso cleanly with landscape
      const bottomMask = octx.createLinearGradient(0, boxH * 0.65, 0, boxH);
      bottomMask.addColorStop(0, 'rgba(0, 0, 0, 1)');
      bottomMask.addColorStop(1, 'rgba(0, 0, 0, 0)');
      octx.fillStyle = bottomMask;
      octx.fillRect(0, 0, boxW, boxH);

      ctx.drawImage(offscreen, centerX - boxW / 2, centerY - boxH / 2);
    }
  } catch {
    // Silent fallback if portrait URL could not load
  }

  // 3. Subtle museum gold inner hairline frame
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 224, 178, 0.45)';
  ctx.lineWidth = 2 * scale;
  ctx.strokeRect(24 * scale, 24 * scale, width - 48 * scale, height - 48 * scale);

  // Corner archival inscription (bottom-left)
  const displayName = options.honoredName.trim() || '敬爱的长辈';
  const ageSuffix = options.age ? `（${options.age}岁）` : '';
  const hospitalSuffix = options.hospitalName?.trim()
    ? ` · ${options.hospitalName.trim()}`
    : '';

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 244, 222, 0.92)';
  ctx.font = `600 ${28 * scale}px "Noto Serif SC", serif`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
  ctx.shadowBlur = 12 * scale;
  ctx.fillText(
    `${displayName}${ageSuffix} · ${options.scenic.title}`,
    52 * scale,
    height - 86 * scale
  );

  ctx.fillStyle = 'rgba(230, 195, 130, 0.95)';
  ctx.font = `500 ${20 * scale}px "Noto Serif SC", serif`;
  ctx.fillText(
    `岁月山河 · 敬老荣光纪念${hospitalSuffix}`,
    52 * scale,
    height - 52 * scale
  );

  // Corner brass tribute seal (bottom-right)
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255, 244, 222, 0.85)';
  ctx.font = `500 ${19 * scale}px "Noto Serif SC", serif`;
  ctx.fillText(options.scenic.blessing, width - 52 * scale, height - 56 * scale);
  ctx.restore();

  if (render.targetCanvas) {
    if (render.shouldCommit && !render.shouldCommit()) return '';
    const target = render.targetCanvas;
    if (target.width !== width) target.width = width;
    if (target.height !== height) target.height = height;
    target.getContext('2d')?.drawImage(canvas, 0, 0);
    return '';
  }

  const format = render.format ?? 'png';
  return canvas.toDataURL(
    format === 'jpeg' ? 'image/jpeg' : 'image/png',
    render.quality ?? (format === 'jpeg' ? 0.82 : 0.94)
  );
}
