import { PostcardEntry, PostcardTheme } from '../types';
import { CARD_EDITION_MAP, resolveCardEdition } from '../data/cardEditions';

export type PrintSpecId = 'china-post-bleed' | 'china-post-trim' | 'photo-6inch';

export interface PrintSpec {
  id: PrintSpecId;
  label: string;
  shortLabel: string;
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  widthPx: number;
  heightPx: number;
  bleedPx: number;
  safeMarginPx: number;
  desc: string;
}

export const PRINT_SPECS: Record<PrintSpecId, PrintSpec> = {
  'china-post-bleed': {
    id: 'china-post-bleed',
    label: '国标印刷厂规范（148×100mm + 3mm出血）',
    shortLabel: '148×100mm 含3mm出血',
    trimWidthMm: 148,
    trimHeightMm: 100,
    bleedMm: 3,
    widthPx: 1819,
    heightPx: 1252,
    bleedPx: 35,
    safeMarginPx: 65,
    desc: '154×106mm（1819×1252px @ 300DPI）· 含四边3mm出血位与裁切线，可直接交付印刷厂',
  },
  'china-post-trim': {
    id: 'china-post-trim',
    label: '国标净尺寸（148×100mm 无出血）',
    shortLabel: '148×100mm 净尺寸',
    trimWidthMm: 148,
    trimHeightMm: 100,
    bleedMm: 0,
    widthPx: 1748,
    heightPx: 1181,
    bleedPx: 0,
    safeMarginPx: 65,
    desc: '148×100mm（1748×1181px @ 300DPI）· 中国邮政通用成品尺寸',
  },
  'photo-6inch': {
    id: 'photo-6inch',
    label: '6寸照相馆冲印版（152×102mm / 3:2）',
    shortLabel: '6寸相纸冲印',
    trimWidthMm: 152,
    trimHeightMm: 102,
    bleedMm: 0,
    widthPx: 1800,
    heightPx: 1200,
    bleedPx: 0,
    safeMarginPx: 65,
    desc: '152×102mm（1800×1200px @ 300DPI）· 照相馆/线上冲印通用 4×6 英寸相纸',
  },
};

export interface PrintExportOptions {
  specId: PrintSpecId;
  theme: PostcardTheme;
  photoFilter?: string;
  showCropMarks?: boolean;
  includePostalArea?: boolean;
}

const THEME_PALETTES: Record<
  PostcardTheme,
  { bg: string; text: string; sub: string; hairline: string }
> = {
  'warm-paper': {
    bg: '#f7f3eb',
    text: '#261f17',
    sub: '#6b5e4e',
    hairline: 'rgba(38, 31, 23, 0.14)',
  },
  polaroid: {
    bg: '#faf8f5',
    text: '#1f1d1a',
    sub: '#5c564e',
    hairline: 'rgba(31, 29, 26, 0.12)',
  },
  darkroom: {
    bg: '#16161a',
    text: '#f2ece1',
    sub: '#aba293',
    hairline: 'rgba(242, 236, 225, 0.16)',
  },
  'cool-mist': {
    bg: '#f3f6f9',
    text: '#1e293b',
    sub: '#5d6b7d',
    hairline: 'rgba(30, 41, 59, 0.14)',
  },
  sepia: {
    bg: '#f5eedc',
    text: '#382818',
    sub: '#78624a',
    hairline: 'rgba(56, 40, 24, 0.15)',
  },
};

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 12
): string[] {
  const clean = text.replace(/\r/g, '');
  const paragraphs = clean.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const char of Array.from(para)) {
      const test = current + char;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = char;
        if (lines.length >= maxLines) break;
      } else {
        current = test;
      }
    }
    if (current && lines.length < maxLines) {
      lines.push(current);
    }
    if (lines.length >= maxLines) break;
  }

  if (lines.length === maxLines && clean.length > lines.join('').length + 2) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.slice(0, Math.max(0, last.length - 1)) + '…';
  }
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  filterCss?: string
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const targetRatio = dw / dh;
  const sourceRatio = iw / ih;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (sourceRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) / 2;
  }

  ctx.save();
  if (filterCss && filterCss !== 'none') {
    ctx.filter = filterCss;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

function drawPaperBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bgColor: string,
  isDark: boolean
) {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Subtle archival fiber texture
  ctx.save();
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.025)' : 'rgba(60,40,20,0.025)';
  for (let i = 0; i < 650; i++) {
    const x = ((i * 197) % 1009) / 1009 * width;
    const y = ((i * 313) % 997) / 997 * height;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

function drawCropMarksAndBleedGuide(
  ctx: CanvasRenderingContext2D,
  spec: PrintSpec,
  isDark: boolean
) {
  const b = spec.bleedPx;
  if (b <= 0) return;

  const trimRight = spec.widthPx - b;
  const trimBottom = spec.heightPx - b;
  const markColor = isDark ? 'rgba(255,255,255,0.85)' : 'rgba(20,20,20,0.85)';

  ctx.save();
  ctx.strokeStyle = markColor;
  ctx.lineWidth = 2;

  const gap = 8;
  const corners = [
    { x: b, y: b, dx: -1, dy: -1 },
    { x: trimRight, y: b, dx: 1, dy: -1 },
    { x: b, y: trimBottom, dx: -1, dy: 1 },
    { x: trimRight, y: trimBottom, dx: 1, dy: 1 },
  ];

  for (const c of corners) {
    // Horizontal tick strictly outside trim edge
    ctx.beginPath();
    ctx.moveTo(c.x + c.dx * gap, c.y);
    ctx.lineTo(c.x + c.dx * (b - 2), c.y);
    ctx.stroke();

    // Vertical tick strictly outside trim edge
    ctx.beginPath();
    ctx.moveTo(c.x, c.y + c.dy * gap);
    ctx.lineTo(c.x, c.y + c.dy * (b - 2));
    ctx.stroke();
  }

  // Subtle outer bleed label outside trim (gets trimmed off by guillotine)
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(40,40,40,0.45)';
  ctx.font = '18px "Space Mono", monospace';
  ctx.fillText(
    `PRINT 300DPI · ${spec.trimWidthMm}x${spec.trimHeightMm}MM + ${spec.bleedMm}MM BLEED`,
    b + 20,
    24
  );
  ctx.restore();
}

function drawEditionSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  colorHex: string,
  englishTop: string,
  titleCenter: string,
  dateBottom: string
) {
  ctx.save();
  ctx.strokeStyle = colorHex;
  ctx.fillStyle = colorHex;

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 17px "Space Mono", monospace';
  ctx.fillText(englishTop, cx, cy - radius * 0.42);

  ctx.font = 'bold 28px "Noto Serif SC", serif';
  ctx.fillText(titleCenter, cx, cy);

  ctx.font = '17px "Space Mono", monospace';
  ctx.fillText(dateBottom, cx, cy + radius * 0.44);
  ctx.restore();
}

export async function renderPrintFrontCanvas(
  postcard: PostcardEntry,
  options: PrintExportOptions
): Promise<string> {
  const spec = PRINT_SPECS[options.specId];
  const palette = THEME_PALETTES[options.theme] || THEME_PALETTES['warm-paper'];
  const isDark = options.theme === 'darkroom';
  const edition = CARD_EDITION_MAP[resolveCardEdition(postcard)];

  const canvas = document.createElement('canvas');
  canvas.width = spec.widthPx;
  canvas.height = spec.heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // 1. Full-bleed background
  drawPaperBackground(ctx, spec.widthPx, spec.heightPx, palette.bg, isDark);

  const safeLeft = spec.bleedPx + spec.safeMarginPx;
  const safeTop = spec.bleedPx + spec.safeMarginPx;
  const safeRight = spec.widthPx - spec.bleedPx - spec.safeMarginPx;
  const safeBottom = spec.heightPx - spec.bleedPx - spec.safeMarginPx;
  const safeWidth = safeRight - safeLeft;
  const safeHeight = safeBottom - safeTop;

  // Inner editorial hairline frame
  ctx.save();
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 2;
  ctx.strokeRect(safeLeft - 14, safeTop - 14, safeWidth + 28, safeHeight + 28);
  ctx.restore();

  // 2. Left Column: High-res 4:3 Photograph inside crisp mat frame (64% width)
  const photoBoxWidth = Math.round(safeWidth * 0.64);
  const photoBoxHeight = safeHeight;
  const photoX = safeLeft;
  const photoY = safeTop;

  ctx.save();
  ctx.fillStyle = isDark ? '#202026' : '#ffffff';
  ctx.fillRect(photoX, photoY, photoBoxWidth, photoBoxHeight);
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 2;
  ctx.strokeRect(photoX, photoY, photoBoxWidth, photoBoxHeight);
  ctx.restore();

  const img = await loadImageSafe(postcard.imageUrl);
  const inset = 16;
  if (img) {
    drawCoverImage(
      ctx,
      img,
      photoX + inset,
      photoY + inset,
      photoBoxWidth - inset * 2,
      photoBoxHeight - inset * 2,
      options.photoFilter
    );
  }

  // 3. Right Column: Edition Stamp, Title, Metadata & Front Caption
  const colX = photoX + photoBoxWidth + 40;
  const colW = safeRight - colX;

  // Edition Seal at top right of column
  drawEditionSeal(
    ctx,
    safeRight - 72,
    safeTop + 72,
    68,
    edition.sealColorHex,
    edition.sealEnglish,
    edition.sealTitle,
    postcard.date.slice(5)
  );

  ctx.save();
  ctx.fillStyle = edition.sealColorHex;
  ctx.font = 'bold 26px "Noto Serif SC", serif';
  ctx.fillText(edition.name, colX, safeTop + 34);

  ctx.fillStyle = palette.sub;
  ctx.font = '21px "Noto Serif SC", serif';
  ctx.fillText(edition.stageLabel.split('·')[0].trim(), colX, safeTop + 72);

  // Title (wrapped cleanly)
  ctx.fillStyle = palette.text;
  ctx.font = 'bold 42px "Noto Serif SC", serif';
  const titleLines = wrapTextLines(ctx, postcard.title, colW, 3);
  let cursorY = safeTop + 195;
  for (const line of titleLines) {
    ctx.fillText(line, colX, cursorY);
    cursorY += 54;
  }

  // Divider
  cursorY += 10;
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(colX, cursorY);
  ctx.lineTo(safeRight, cursorY);
  ctx.stroke();
  cursorY += 40;

  // Date & Location & Recipient
  ctx.fillStyle = palette.sub;
  ctx.font = '23px "Noto Serif SC", serif';
  const metaItems = [
    `${postcard.date} · ${postcard.moodTag}`,
    postcard.location,
    postcard.editionMeta?.recipientOrAge ||
      (postcard.elderMeta
        ? `${postcard.elderMeta.honoredName}${postcard.elderMeta.age ? `（${postcard.elderMeta.age}岁）` : ''}`
        : ''),
    postcard.editionMeta?.milestoneOrOccasion || '',
  ].filter(Boolean);

  for (const m of metaItems) {
    const mLines = wrapTextLines(ctx, m, colW, 2);
    for (const ml of mLines) {
      ctx.fillText(ml, colX, cursorY);
      cursorY += 34;
    }
    cursorY += 6;
  }

  // Bottom audio cue on front
  ctx.fillStyle = edition.sealColorHex;
  ctx.font = 'bold 21px "Noto Serif SC", serif';
  ctx.fillText('翻看背面扫码 · 听原声', colX, safeBottom - 38);
  ctx.fillStyle = palette.sub;
  ctx.font = '19px "Space Mono", monospace';
  ctx.fillText(`${spec.trimWidthMm}x${spec.trimHeightMm}MM · 300DPI`, colX, safeBottom - 8);
  ctx.restore();

  if (options.showCropMarks !== false) {
    drawCropMarksAndBleedGuide(ctx, spec, isDark);
  }

  return canvas.toDataURL('image/png');
}

export async function renderPrintBackCanvas(
  postcard: PostcardEntry,
  options: PrintExportOptions
): Promise<string> {
  const spec = PRINT_SPECS[options.specId];
  const palette = THEME_PALETTES[options.theme] || THEME_PALETTES['warm-paper'];
  const isDark = options.theme === 'darkroom';
  const edition = CARD_EDITION_MAP[resolveCardEdition(postcard)];
  const isElderLarge = edition.id === 'fushou' || Boolean(postcard.welfareMode);

  const canvas = document.createElement('canvas');
  canvas.width = spec.widthPx;
  canvas.height = spec.heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // 1. Full-bleed archival paper background
  drawPaperBackground(ctx, spec.widthPx, spec.heightPx, palette.bg, isDark);

  const safeLeft = spec.bleedPx + spec.safeMarginPx;
  const safeTop = spec.bleedPx + spec.safeMarginPx;
  const safeRight = spec.widthPx - spec.bleedPx - spec.safeMarginPx;
  const safeBottom = spec.heightPx - spec.bleedPx - spec.safeMarginPx;
  const safeWidth = safeRight - safeLeft;
  const safeHeight = safeBottom - safeTop;

  ctx.save();
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 2;
  ctx.strokeRect(safeLeft - 14, safeTop - 14, safeWidth + 28, safeHeight + 28);
  ctx.restore();

  // Left Column (Message + Audio QR) vs Right Column (Postal / Seal / Somatic)
  const splitX = options.includePostalArea
    ? safeLeft + Math.round(safeWidth * 0.58)
    : safeLeft + Math.round(safeWidth * 0.68);
  const leftW = splitX - safeLeft - 36;

  // Header
  ctx.save();
  ctx.fillStyle = edition.sealColorHex;
  ctx.font = 'bold 26px "Noto Serif SC", serif';
  ctx.fillText(`${edition.name} · ${edition.focusDirection}`, safeLeft, safeTop + 32);

  ctx.fillStyle = palette.sub;
  ctx.font = '21px "Noto Serif SC", serif';
  ctx.fillText(`${postcard.date} · ${postcard.location}`, safeLeft, safeTop + 68);

  // Divider
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(safeLeft, safeTop + 92);
  ctx.lineTo(splitX - 36, safeTop + 92);
  ctx.stroke();

  // Prompt Question
  ctx.fillStyle = palette.sub;
  ctx.font = 'italic 23px "Noto Serif SC", serif';
  const promptLines = wrapTextLines(ctx, `“${postcard.promptQuestion}”`, leftW, 2);
  let textY = safeTop + 136;
  for (const pl of promptLines) {
    ctx.fillText(pl, safeLeft, textY);
    textY += 34;
  }

  // Main Letter / Explanation (Large print for Fushou elder edition!)
  textY += 20;
  ctx.fillStyle = palette.text;
  const bodyFontSize = isElderLarge ? 36 : 31;
  const bodyLineHeight = isElderLarge ? 56 : 48;
  ctx.font = `${isElderLarge ? '500' : '400'} ${bodyFontSize}px "Noto Serif SC", serif`;
  const bodyLines = wrapTextLines(ctx, postcard.reflectionText, leftW, isElderLarge ? 9 : 10);
  for (const bl of bodyLines) {
    ctx.fillText(bl, safeLeft, textY);
    textY += bodyLineHeight;
  }

  // Footer Metadata on Left
  ctx.fillStyle = palette.sub;
  ctx.font = '20px "Noto Serif SC", serif';
  const senderLine = postcard.editionMeta?.senderRole
    ? `${postcard.editionMeta.senderRole} · 时长 ${postcard.audioDuration || 20}秒`
    : `原声时长 ${postcard.audioDuration || 20}秒 · 具身回响归档`;
  ctx.fillText(senderLine, safeLeft, safeBottom - 16);
  ctx.restore();

  // Vertical Center Divider
  ctx.save();
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(splitX, safeTop + 20);
  ctx.lineTo(splitX, safeBottom - 20);
  ctx.stroke();
  ctx.restore();

  // Right Column: Top Postal Stamp or Seal + Bottom High-Contrast 22x22mm QR Code
  const rightX = splitX + 36;
  const rightW = safeRight - rightX;

  if (options.includePostalArea) {
    // 25x30mm China Post Stamp Area (approx 295x354px at 300DPI) -> scaled cleanly inside right top
    const stampW = 210;
    const stampH = 250;
    const stampX = safeRight - stampW;
    const stampY = safeTop + 8;

    ctx.save();
    ctx.strokeStyle = palette.sub;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(stampX, stampY, stampW, stampH);
    ctx.setLineDash([]);
    ctx.fillStyle = palette.sub;
    ctx.textAlign = 'center';
    ctx.font = '22px "Noto Serif SC", serif';
    ctx.fillText('贴邮票处', stampX + stampW / 2, stampY + stampH / 2 - 12);
    ctx.font = '16px "Space Mono", monospace';
    ctx.fillText('POSTAGE', stampX + stampW / 2, stampY + stampH / 2 + 20);
    ctx.restore();

    // Address Lines in middle right
    ctx.save();
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 2;
    let lineY = stampY + stampH + 72;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(rightX, lineY);
      ctx.lineTo(safeRight, lineY);
      ctx.stroke();
      lineY += 68;
    }
    ctx.fillStyle = palette.sub;
    ctx.font = '19px "Noto Serif SC", serif';
    ctx.fillText('收件人 / 寄往：', rightX, stampY + stampH + 46);
    ctx.restore();
  } else {
    // Seal + Honoree / Recipient summary on top right
    drawEditionSeal(
      ctx,
      safeRight - 72,
      safeTop + 78,
      68,
      edition.sealColorHex,
      edition.sealEnglish,
      edition.sealTitle,
      postcard.date.slice(5)
    );

    ctx.save();
    ctx.fillStyle = palette.text;
    ctx.font = 'bold 26px "Noto Serif SC", serif';
    const recipientText =
      postcard.editionMeta?.recipientOrAge ||
      postcard.elderMeta?.honoredName ||
      edition.audienceSummary.split('/')[0];
    const rLines = wrapTextLines(ctx, recipientText, rightW - 155, 3);
    let ry = safeTop + 50;
    for (const rl of rLines) {
      ctx.fillText(rl, rightX, ry);
      ry += 38;
    }
    ctx.fillStyle = palette.sub;
    ctx.font = '20px "Noto Serif SC", serif';
    ctx.fillText(
      postcard.editionMeta?.milestoneOrOccasion || edition.sealTitle,
      rightX,
      ry + 12
    );
    ctx.restore();
  }

  // Bottom Right: Minimum 22x22mm High-Contrast QR Code with 2.5mm Pure White Quiet Zone
  const qrSize = 260; // 260px @ 300DPI = 22.0mm
  const quietPad = 24; // ~2.0mm pure white quiet zone
  const boxSize = qrSize + quietPad * 2;
  const qrBoxX = safeRight - boxSize;
  const qrBoxY = safeBottom - boxSize - 46;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(qrBoxX, qrBoxY, boxSize, boxSize);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(qrBoxX, qrBoxY, boxSize, boxSize);
  ctx.restore();

  const qrImg = await loadImageSafe(postcard.qrCodeDataUrl || '');
  if (qrImg) {
    ctx.drawImage(qrImg, qrBoxX + quietPad, qrBoxY + quietPad, qrSize, qrSize);
  }

  ctx.save();
  ctx.fillStyle = edition.sealColorHex;
  ctx.font = 'bold 21px "Noto Serif SC", serif';
  ctx.textAlign = 'right';
  ctx.fillText('微信扫码 · 听见真实原声', safeRight, safeBottom - 10);
  ctx.restore();

  if (options.showCropMarks !== false) {
    drawCropMarksAndBleedGuide(ctx, spec, isDark);
  }

  return canvas.toDataURL('image/png');
}

export function triggerPngDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}
