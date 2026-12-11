import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Upload,
  Sparkles,
  Check,
  Download,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  HeartHandshake,
  Printer,
  Volume2,
  Sliders,
  MapPin,
  QrCode,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import confetti from 'canvas-confetti';
import { PostcardEntry } from '../types';
import { imageFileToDataUrl } from '../utils/imageFile';
import {
  ELDER_DEFAULT_PORTRAIT,
  SILVER_SCENIC_LANDMARKS,
  SILVER_ART_PRESETS,
  SILVER_DIGNITY_PROMPTS,
  composeSilverPostcardImage,
  type SilverCompositeOptions,
} from '../utils/silverComposite';
import { generatePostcardQR } from '../utils/qrHelper';
import { computeFingerprintMetrics } from '../utils/voiceFingerprintHelper';
import {
  renderPrintFrontCanvas,
  renderPrintBackCanvas,
  triggerPngDownload,
} from '../utils/printExport';
import { VoiceRecorder } from './VoiceRecorder';
import { EmotionFingerprint } from './EmotionFingerprint';

interface SilverMountainStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPostcard: (newPostcard: PostcardEntry) => void;
}

const PREVIEW_WIDTH = 640;
const PREVIEW_QUALITY = 0.82;
const PREVIEW_INTERVAL_MS = 30;

export const SilverMountainStudioModal: React.FC<SilverMountainStudioModalProps> = ({
  isOpen,
  onClose,
  onAddPostcard,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Portrait & Scenery Compositor
  const [selectedScenicId, setSelectedScenicId] = useState<string>(SILVER_SCENIC_LANDMARKS[0].id);
  const [selectedArtId, setSelectedArtId] = useState<string>(SILVER_ART_PRESETS[1].id);
  const [portraitUrl, setPortraitUrl] = useState<string>(ELDER_DEFAULT_PORTRAIT);
  const [isProcessingPortrait, setIsProcessingPortrait] = useState(false);
  const portraitUploadSeq = useRef(0);
  const [honoredName, setHonoredName] = useState<string>('张桂兰奶奶');
  const [age, setAge] = useState<number>(84);
  const [hospitalName, setHospitalName] = useState<string>('青松镇中心卫生院');
  const [hometown, setHometown] = useState<string>('河北保定 · 寄予儿孙');
  const [portraitScale, setPortraitScale] = useState<number>(0.92);
  const [portraitOffsetX, setPortraitOffsetX] = useState<number>(0);
  const [portraitOffsetY, setPortraitOffsetY] = useState<number>(4);
  const [featherStrength, setFeatherStrength] = useState<number>(0.65);
  const [warmthBlend, setWarmthBlend] = useState<number>(65);
  const [compositedDataUrl, setCompositedDataUrl] = useState<string>('');
  const [hasPreview, setHasPreview] = useState<boolean>(false);
  const [isCompositing, setIsCompositing] = useState<boolean>(false);

  // Step 2: Dignity Prompt, Dialect Audio & Large-Type Family Letter
  const [selectedPromptId, setSelectedPromptId] = useState<string>(SILVER_DIGNITY_PROMPTS[0].id);
  const [reflectionText, setReflectionText] = useState<string>(SILVER_DIGNITY_PROMPTS[0].starterNote);
  const [audioUrl, setAudioUrl] = useState<string | undefined>(undefined);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [waveform, setWaveform] = useState<number[]>([
    26, 38, 52, 68, 58, 76, 62, 48, 56, 70, 44, 32,
  ]);

  // Step 3: Preview, QR & Export
  const [previewId] = useState<string>(() => `silver-${Date.now()}`);
  const [previewQrUrl, setPreviewQrUrl] = useState<string>('');
  const [isExportingSheet, setIsExportingSheet] = useState<boolean>(false);
  const [isSavingArchive, setIsSavingArchive] = useState<boolean>(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const doublePrintRef = useRef<HTMLDivElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewTimer = useRef<number | null>(null);
  const previewSeq = useRef(0);
  const hiresSeq = useRef(0);
  const latestOptions = useRef<SilverCompositeOptions | null>(null);

  const selectedScenic =
    SILVER_SCENIC_LANDMARKS.find((s) => s.id === selectedScenicId) || SILVER_SCENIC_LANDMARKS[0];
  const selectedArt =
    SILVER_ART_PRESETS.find((a) => a.id === selectedArtId) || SILVER_ART_PRESETS[0];
  const selectedPrompt =
    SILVER_DIGNITY_PROMPTS.find((p) => p.id === selectedPromptId) || SILVER_DIGNITY_PROMPTS[0];

  const buildCompositeOptions = (): SilverCompositeOptions => ({
    scenic: selectedScenic,
    portraitUrl,
    artPreset: selectedArt,
    honoredName,
    age,
    hospitalName,
    portraitScale,
    portraitOffsetX,
    portraitOffsetY,
    featherStrength,
    warmthBlend,
  });

  // 拖动参数时只做低分辨率预览合成，高清成图只在进入第三步或导出时生成
  useEffect(() => {
    if (!isOpen) return;
    const options = buildCompositeOptions();
    latestOptions.current = options;

    if (previewTimer.current === null) {
      previewTimer.current = window.setTimeout(() => {
        previewTimer.current = null;
        const runId = ++previewSeq.current;
        setIsCompositing(true);
        const target = previewCanvasRef.current;
        composeSilverPostcardImage(latestOptions.current!, {
          width: PREVIEW_WIDTH,
          format: 'jpeg',
          quality: PREVIEW_QUALITY,
          targetCanvas: target ?? undefined,
          shouldCommit: () => runId === previewSeq.current,
        }).then((dataUrl) => {
          if (runId !== previewSeq.current) return;
          if (target) setHasPreview(true);
          setIsCompositing(false);
        });
      }, PREVIEW_INTERVAL_MS);
    }
  }, [
    isOpen,
    selectedScenic,
    selectedArt,
    portraitUrl,
    honoredName,
    age,
    hospitalName,
    portraitScale,
    portraitOffsetX,
    portraitOffsetY,
    featherStrength,
    warmthBlend,
  ]);

  useEffect(() => {
    return () => {
      if (previewTimer.current !== null) window.clearTimeout(previewTimer.current);
      previewTimer.current = null;
      ++previewSeq.current;
      ++hiresSeq.current;
    };
  }, []);

  // Generate QR for preview
  useEffect(() => {
    if (!isOpen) return;
    generatePostcardQR(previewId).then((url) => {
      if (url) setPreviewQrUrl(url);
    });
  }, [isOpen, previewId]);

  if (!isOpen) return null;

  const todayStr = new Date().toISOString().split('T')[0];

  // 导出、入档、进入第三步前才按当前参数补一张 1200×900 高清图
  const ensureHiRes = async (): Promise<string> => {
    const runId = ++hiresSeq.current;
    const dataUrl = await composeSilverPostcardImage(buildCompositeOptions());
    if (runId === hiresSeq.current && dataUrl) {
      setCompositedDataUrl(dataUrl);
    }
    return dataUrl;
  };

  const handleStepSelect = async (nextStep: 1 | 2 | 3) => {
    if (nextStep === 3) {
      await ensureHiRes();
    }
    setStep(nextStep);
  };

  const handlePortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const seq = ++portraitUploadSeq.current;
    setIsProcessingPortrait(true);
    try {
      const url = await imageFileToDataUrl(file);
      if (seq === portraitUploadSeq.current) {
        setPortraitUrl(url);
      }
    } finally {
      if (seq === portraitUploadSeq.current) {
        setIsProcessingPortrait(false);
      }
    }
  };

  const handleSelectPrompt = (promptId: string) => {
    setSelectedPromptId(promptId);
    const found = SILVER_DIGNITY_PROMPTS.find((p) => p.id === promptId);
    if (found) {
      setReflectionText(found.starterNote);
    }
  };

  const handleResetFraming = () => {
    setPortraitScale(0.92);
    setPortraitOffsetX(0);
    setPortraitOffsetY(4);
    setFeatherStrength(0.65);
    setWarmthBlend(65);
  };

  const handleDownloadFrontOnly = async () => {
    const imageUrl = await ensureHiRes();
    if (!imageUrl) return;
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `银发山河_正面合影_${honoredName || '长辈'}_${todayStr}.png`;
    a.click();
    setExportFeedback('已保存高清正面山河肖像 (PNG)');
    setTimeout(() => setExportFeedback(null), 2600);
  };

  const handleDownloadDoubleSheet = async () => {
    if (!doublePrintRef.current) return;
    setIsExportingSheet(true);
    try {
      await ensureHiRes();
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
      const printImage = doublePrintRef.current.querySelector('img');
      if (printImage) {
        try {
          await printImage.decode();
        } catch {}
      }
      const dataUrl = await toPng(doublePrintRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#f4efe6',
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `银发山河_双面敬老冲印版_${honoredName || '长辈'}_${todayStr}.png`;
      a.click();
      setExportFeedback('双面高清冲印版已下载，可直接交打印店印制 350g 棉卡');
      setTimeout(() => setExportFeedback(null), 3200);
    } catch (err) {
      console.error('Double sheet export error', err);
    } finally {
      setIsExportingSheet(false);
    }
  };

  const handleExportSilverPrintSpecs = async () => {
    setIsExportingSheet(true);
    try {
      const qr = previewQrUrl || (await generatePostcardQR(previewId));
      const finalImage = await ensureHiRes();
      const silverPrintCard: PostcardEntry = {
        ...previewPostcardForPrint,
        imageUrl: finalImage || selectedScenic.imageUrl,
        edition: 'fushou',
        welfareMode: true,
        qrCodeDataUrl: qr,
        elderMeta: {
          honoredName,
          age,
          hospitalName,
          hometown,
          scenicTitle: selectedScenic.title,
        },
        editionMeta: {
          recipientOrAge: `${age}岁 · ${hometown || '留予儿孙'}`,
          milestoneOrOccasion: '《福寿卡》银发山河敬老档案',
          senderRole: `${hospitalName || '基层卫生院'}陪同留声`,
          sealWish: '福寿安康',
        },
      };
      const opts = {
        specId: 'china-post-bleed' as const,
        theme: 'warm-paper' as const,
        showCropMarks: true,
        includePostalArea: false,
      };
      const [frontUrl, backUrl] = await Promise.all([
        renderPrintFrontCanvas(silverPrintCard, opts),
        renderPrintBackCanvas(silverPrintCard, opts),
      ]);
      const base = `福寿卡_300DPI含出血_${honoredName || '长辈'}_${todayStr}`;
      triggerPngDownload(frontUrl, `${base}_正面.png`);
      setTimeout(() => triggerPngDownload(backUrl, `${base}_背面.png`), 280);
      setExportFeedback('已导出 148×100mm+3mm出血 (1819×1252px @ 300DPI) 正反双面印刷文件');
      setTimeout(() => setExportFeedback(null), 3800);
    } finally {
      setIsExportingSheet(false);
    }
  };

  const handleSaveToArchive = async () => {
    setIsSavingArchive(true);
    try {
      const qr = previewQrUrl || (await generatePostcardQR(previewId));
      const finalImage = (await ensureHiRes()) || selectedScenic.imageUrl;
      const newEntry: PostcardEntry = {
        id: previewId,
        date: todayStr,
        time: new Date().toTimeString().slice(0, 5),
        location: `${selectedScenic.locationLabel} · ${hospitalName || '基层卫生院公益档案'}`,
        imageUrl: finalImage,
        title: `${honoredName || '敬爱长辈'} · ${selectedScenic.title}`,
        theme: 'warm-paper',
        edition: 'fushou',
        editionMeta: {
          recipientOrAge: `${age}岁 · ${hometown.trim() || '留予儿孙后辈'}`,
          milestoneOrOccasion: '《福寿卡》银发山河敬老档案',
          senderRole: `${hospitalName || '基层卫生院'}陪同留声`,
          sealWish: '福寿安康',
        },
        moodTag: '岁月荣光',
        moodTemperature: 9,
        sensoryDimension: 'unspoken',
        promptQuestion: selectedPrompt.question,
        reflectionText: reflectionText.trim() || selectedPrompt.starterNote,
        audioUrl: audioUrl || 'synth-voice://ambient-warmth',
        audioDuration: audioDuration || 24,
        audioWaveformData: waveform,
        qrCodeDataUrl: qr,
        listenCount: 1,
        resonances: [],
        somaticAnchors: {
          skinTemp: 8,
          breathState: 8,
          heartRhythm: 6,
          vulnerability: 9,
          scentNote: '阳光晒过棉被的踏实暖意',
        },
        fingerprintStamped: true,
        fingerprintStyle: 'seal',
        welfareMode: true,
        elderMeta: {
          honoredName: honoredName.trim() || '敬爱长辈',
          age,
          hospitalName: hospitalName.trim() || '基层卫生院',
          hometown: hometown.trim(),
          scenicTitle: selectedScenic.title,
        },
      };

      onAddPostcard(newEntry);
      try {
        confetti({
          particleCount: 55,
          spread: 75,
          origin: { y: 0.6 },
          colors: ['#e6c382', '#d4af37', '#f7f4ed', '#c85a3a'],
        });
      } catch {}
      onClose();
    } finally {
      setIsSavingArchive(false);
    }
  };

  // Preview card object for EmotionFingerprint
  const previewPostcardForPrint: PostcardEntry = {
    id: previewId,
    date: todayStr,
    time: '09:30',
    location: selectedScenic.locationLabel,
    imageUrl: compositedDataUrl || selectedScenic.imageUrl,
    title: `${honoredName} · ${selectedScenic.title}`,
    theme: 'warm-paper',
    moodTag: '岁月荣光',
    moodTemperature: 9,
    sensoryDimension: 'unspoken',
    promptQuestion: selectedPrompt.question,
    reflectionText,
    audioUrl,
    audioDuration: audioDuration || 24,
    audioWaveformData: waveform,
    listenCount: 1,
    resonances: [],
    somaticAnchors: {
      skinTemp: 8,
      breathState: 8,
      heartRhythm: 6,
      vulnerability: 9,
    },
  };

  const fpMetrics = computeFingerprintMetrics(previewPostcardForPrint);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-xl overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-[#131417] border border-[#3a342a] rounded-2xl shadow-2xl overflow-hidden my-auto text-[#ece7dc]">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-[#262420] bg-[#0f1012]">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono-data text-[#d4af37] uppercase tracking-wider">
              <span>SILVER HERITAGE PROJECT</span>
              <span aria-hidden="true">·</span>
              <span>80+ 敬老公益工作台</span>
            </div>
            <h3 className="text-lg font-serif-sc font-bold text-[#f7f2e7] mt-0.5">
              银发山河 · 医护协助敬老记忆明信片工坊
            </h3>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <div className="hidden md:flex items-center gap-1.5 text-xs font-serif-sc text-[#9c9486]">
              <ShieldCheck className="w-4 h-4 text-[#e6c382]" />
              <span>纯本地离线合成 · 院内隐私无外传</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#9c9486] hover:text-white hover:bg-[#242320] rounded-lg transition-colors"
              aria-label="关闭工作台"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3-Step Navigation Tabs */}
        <div className="px-6 py-3 border-b border-[#24221e] bg-[#16171b] flex items-center gap-2 overflow-x-auto">
          {[
            { num: 1, title: '第一步 · 选山河底图与融合肖像' },
            { num: 2, title: '第二步 · 温情引导、方言录音与大字家书' },
            { num: 3, title: '第三步 · 双面冲印预览与入藏档案' },
          ].map((item) => {
            const active = step === item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => handleStepSelect(item.num as 1 | 2 | 3)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-serif-sc whitespace-nowrap shrink-0 transition-all flex items-center gap-2 ${
                  active
                    ? 'bg-[#e6c382] text-[#141416] font-semibold shadow-sm'
                    : 'bg-[#1d1e23] text-[#a69d8e] hover:text-[#f2ece0] border border-[#2c2a24]'
                }`}
              >
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[74vh] overflow-y-auto">
          {exportFeedback && (
            <div className="p-3 bg-emerald-950/80 border border-emerald-600/40 rounded-xl text-emerald-200 text-xs sm:text-sm font-serif-sc flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{exportFeedback}</span>
            </div>
          )}

          {/* ================= STEP 1: SCENERY + PORTRAIT COMPOSITOR ================= */}
          {step === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 7 Cols: Live Composite Preview & Scenery Selector */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-serif-sc font-semibold text-[#f5efe4]">
                    正面合成实时预览（祖国山河托举肖像）
                  </span>
                  <span className="text-xs font-mono-data text-[#9c9486]">
                    {isCompositing ? '合成光影中...' : '1200×900 高清冲印比例'}
                  </span>
                </div>

                {/* Live Result Image */}
                <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-[#423b2f] bg-[#1a1815] shadow-xl">
                  <canvas
                    ref={previewCanvasRef}
                    width={PREVIEW_WIDTH}
                    height={PREVIEW_WIDTH * 0.75}
                    aria-label="山河肖像实时合成"
                    className="block w-full h-full"
                  />
                  {!hasPreview && (
                    <div className="absolute inset-0 flex items-center justify-center text-sm font-serif-sc text-[#9c9486]">
                      正在融光合成山河肖像...
                    </div>
                  )}
                </div>

                {/* 4 Iconic Scenic Landmarks */}
                <div className="space-y-2">
                  <span className="text-xs font-serif-sc text-[#bcb3a4] block">
                    选择象征祖国大好河山的背景底图：
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {SILVER_SCENIC_LANDMARKS.map((landmark) => {
                      const active = landmark.id === selectedScenicId;
                      return (
                        <button
                          key={landmark.id}
                          type="button"
                          onClick={() => setSelectedScenicId(landmark.id)}
                          className={`rounded-xl overflow-hidden border text-left transition-all ${
                            active
                              ? 'border-[#e6c382] ring-1 ring-[#e6c382]/60 bg-[#262119]'
                              : 'border-[#2e2b24] bg-[#18191d] opacity-80 hover:opacity-100'
                          }`}
                        >
                          <div className="aspect-[4/3] w-full bg-[#24201a] overflow-hidden">
                            <img
                              src={landmark.imageUrl}
                              alt={landmark.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-2">
                            <div className="text-xs font-serif-sc font-semibold text-[#f3ede2] truncate">
                              {landmark.title.split('·')[1] || landmark.title}
                            </div>
                            <div className="text-[11px] font-serif-sc text-[#a39a8b] truncate">
                              {landmark.subtitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right 5 Cols: Portrait Upload, Art Treatment & Honoree Info */}
              <div className="lg:col-span-5 space-y-4">
                {/* Portrait Upload */}
                <div className="p-4 bg-[#18191d] border border-[#2d2a24] rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-serif-sc font-semibold text-[#f5efe4]">
                      1. 上传长辈近照
                    </span>
                    <button
                      type="button"
                      onClick={() => setPortraitUrl(ELDER_DEFAULT_PORTRAIT)}
                      className="text-xs font-serif-sc text-[#e6c382] hover:underline"
                    >
                      恢复示例长辈肖像
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-16 h-20 rounded-lg overflow-hidden border border-[#3d372d] bg-[#221f1a] shrink-0">
                      <img
                        src={portraitUrl}
                        alt="长辈原照"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <label className="flex-1 py-3 px-4 rounded-lg border border-dashed border-[#5c513f] hover:border-[#e6c382] bg-[#131417] cursor-pointer text-center transition-colors">
                      <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-serif-sc text-[#edd8b4]">
                        <Upload className="w-4 h-4" />
                        <span>
                          {isProcessingPortrait ? '正在优化照片…' : '点击拍选或上传长辈照片'}
                        </span>
                      </div>
                      <span className="text-[11px] font-serif-sc text-[#8f8778] block mt-1">
                        {isProcessingPortrait
                          ? '正在压缩尺寸，稍候即可预览'
                          : '自动柔化病房背景，融入山河金色晨光'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePortraitUpload}
                        disabled={isProcessingPortrait}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Art Style Blending */}
                <div className="p-4 bg-[#18191d] border border-[#2d2a24] rounded-xl space-y-2.5">
                  <span className="text-sm font-serif-sc font-semibold text-[#f5efe4] block">
                    2. 艺术融图与病服柔化笔触
                  </span>
                  <div className="space-y-2">
                    {SILVER_ART_PRESETS.map((preset) => {
                      const active = preset.id === selectedArtId;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setSelectedArtId(preset.id)}
                          className={`w-full p-2.5 rounded-lg border text-left transition-all ${
                            active
                              ? 'bg-[#262119] border-[#e6c382] text-[#f5efe4]'
                              : 'bg-[#141519] border-[#292722] text-[#a39a8b] hover:text-[#ebe5d9]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-serif-sc font-semibold">
                            <span>{preset.name}</span>
                            {active && <Check className="w-3.5 h-3.5 text-[#e6c382]" />}
                          </div>
                          <p className="text-[11px] font-serif-sc opacity-80 mt-0.5 leading-snug">
                            {preset.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Fine-tuning Sliders */}
                <div className="p-4 bg-[#18191d] border border-[#2d2a24] rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif-sc font-semibold text-[#e6c382] flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5" />
                      <span>微调人像构图与边缘柔化</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleResetFraming}
                      className="text-[11px] font-serif-sc text-[#9c9486] hover:text-white flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>复位</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs font-serif-sc">
                    <div>
                      <div className="flex justify-between text-[#bcb3a4] mb-1">
                        <span>人物大小</span>
                        <span className="font-mono-data">{Math.round(portraitScale * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.65"
                        max="1.3"
                        step="0.02"
                        value={portraitScale}
                        onChange={(e) => setPortraitScale(Number(e.target.value))}
                        className="w-full accent-[#e6c382]"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[#bcb3a4] mb-1">
                        <span>边缘羽化</span>
                        <span className="font-mono-data">{Math.round(featherStrength * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.35"
                        max="0.85"
                        step="0.02"
                        value={featherStrength}
                        onChange={(e) => setFeatherStrength(Number(e.target.value))}
                        className="w-full accent-[#e6c382]"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[#bcb3a4] mb-1">
                        <span>左右位置</span>
                        <span className="font-mono-data">{portraitOffsetX}%</span>
                      </div>
                      <input
                        type="range"
                        min="-25"
                        max="25"
                        step="1"
                        value={portraitOffsetX}
                        onChange={(e) => setPortraitOffsetX(Number(e.target.value))}
                        className="w-full accent-[#e6c382]"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[#bcb3a4] mb-1">
                        <span>上下位置</span>
                        <span className="font-mono-data">{portraitOffsetY}%</span>
                      </div>
                      <input
                        type="range"
                        min="-20"
                        max="20"
                        step="1"
                        value={portraitOffsetY}
                        onChange={(e) => setPortraitOffsetY(Number(e.target.value))}
                        className="w-full accent-[#e6c382]"
                      />
                    </div>
                  </div>
                </div>

                {/* Honoree Info */}
                <div className="p-4 bg-[#18191d] border border-[#2d2a24] rounded-xl space-y-2.5">
                  <span className="text-sm font-serif-sc font-semibold text-[#f5efe4] block">
                    3. 长辈尊称与院内印记
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="text-[11px] font-serif-sc text-[#9c9486] block mb-1">
                        长辈称呼
                      </label>
                      <input
                        type="text"
                        value={honoredName}
                        onChange={(e) => setHonoredName(e.target.value)}
                        placeholder="如：张桂兰奶奶"
                        className="w-full px-3 py-2 bg-[#111215] border border-[#302d26] rounded-lg text-sm font-serif-sc text-[#f7f2e7] focus:outline-none focus:ring-1 focus:ring-[#e6c382]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-serif-sc text-[#9c9486] block mb-1">
                        高龄岁数
                      </label>
                      <input
                        type="number"
                        min="60"
                        max="115"
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value) || 80)}
                        className="w-full px-3 py-2 bg-[#111215] border border-[#302d26] rounded-lg text-sm font-mono-data text-[#f7f2e7] focus:outline-none focus:ring-1 focus:ring-[#e6c382]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-serif-sc text-[#9c9486] block mb-1">
                        公益医院 / 病房印记
                      </label>
                      <input
                        type="text"
                        value={hospitalName}
                        onChange={(e) => setHospitalName(e.target.value)}
                        placeholder="如：青松镇中心卫生院"
                        className="w-full px-3 py-2 bg-[#111215] border border-[#302d26] rounded-lg text-xs font-serif-sc text-[#f7f2e7] focus:outline-none focus:ring-1 focus:ring-[#e6c382]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-serif-sc text-[#9c9486] block mb-1">
                        故乡 / 寄语对象
                      </label>
                      <input
                        type="text"
                        value={hometown}
                        onChange={(e) => setHometown(e.target.value)}
                        placeholder="如：河北保定 · 寄予儿孙"
                        className="w-full px-3 py-2 bg-[#111215] border border-[#302d26] rounded-lg text-xs font-serif-sc text-[#f7f2e7] focus:outline-none focus:ring-1 focus:ring-[#e6c382]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 2: VOICE + DIGNITY LARGE-TYPE LETTER ================= */}
          {step === 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 6 Cols: Dignity Prompts & Large-type Transcription */}
              <div className="lg:col-span-6 space-y-4">
                <div className="p-4 bg-[#18191d] border border-[#2d2a24] rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-sm font-serif-sc font-semibold text-[#f5efe4]">
                    <HeartHandshake className="w-4 h-4 text-[#e6c382]" />
                    <span>选择温和的尊严访谈引导词（医护/家属轻声念给长辈）</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {SILVER_DIGNITY_PROMPTS.map((p) => {
                      const active = p.id === selectedPromptId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectPrompt(p.id)}
                          className={`p-3 rounded-lg border text-left transition-all ${
                            active
                              ? 'bg-[#262119] border-[#e6c382] text-[#f7f2e7]'
                              : 'bg-[#121316] border-[#2b2923] text-[#a39a8b] hover:text-[#ebe5d9]'
                          }`}
                        >
                          <div className="text-xs font-serif-sc font-semibold text-[#e6c382]">
                            {p.label}
                          </div>
                          <div className="text-xs font-serif-sc mt-1 line-clamp-2 leading-snug">
                            {p.question}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Large-font Letter Input */}
                <div className="p-4 bg-[#18191d] border border-[#2d2a24] rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-serif-sc font-semibold text-[#f5efe4]">
                      大字传家家书（将印于明信片背面）
                    </label>
                    <span className="text-xs font-serif-sc text-[#9c9486]">
                      建议 40–100 字 · 清晰大字排版
                    </span>
                  </div>
                  <textarea
                    value={reflectionText}
                    onChange={(e) => setReflectionText(e.target.value)}
                    rows={5}
                    placeholder="请由医护或家属协助记录长辈最想留给家人的一句贴心话..."
                    className="w-full p-4 bg-[#101114] border border-[#3a342a] rounded-xl text-base sm:text-lg font-serif-sc text-[#faf5ea] leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#e6c382] resize-none"
                  />
                </div>
              </div>

              {/* Right 6 Cols: Bedside Voice Recorder & Live Emotion Fingerprint */}
              <div className="lg:col-span-6 space-y-4">
                <div className="p-4 bg-[#18191d] border border-[#2d2a24] rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-serif-sc font-semibold text-[#f5efe4] flex items-center gap-2">
                      <Volume2 className="w-4 h-4 text-[#e6c382]" />
                      <span>录制长辈乡音、呼吸与原声叮咛</span>
                    </span>
                    <span className="text-xs font-serif-sc text-[#9c9486]">
                      生成背面永久可扫二维码
                    </span>
                  </div>
                  <VoiceRecorder
                    initialAudioUrl={audioUrl}
                    initialDuration={audioDuration}
                    onAudioSaved={(url, dur, wf) => {
                      setAudioUrl(url);
                      setAudioDuration(dur);
                      setWaveform(wf);
                    }}
                    onAudioCleared={() => {
                      setAudioUrl(undefined);
                      setAudioDuration(0);
                    }}
                  />
                </div>

                {/* Live Emotion Fingerprint Seal Preview */}
                <div className="p-4 bg-[#18191d] border border-[#2d2a24] rounded-xl flex items-center gap-4">
                  <div className="shrink-0 bg-[#fbf7ef] p-2 rounded-xl border border-[#d6c9b2]">
                    <EmotionFingerprint
                      postcard={previewPostcardForPrint}
                      size={92}
                      style="seal"
                      showOuterText={false}
                      transparentBg={true}
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-mono-data text-[#d4af37] uppercase tracking-wider block">
                      VOICEPRINT HEIRLOOM SEAL
                    </span>
                    <h4 className="text-sm font-serif-sc font-semibold text-[#f5efe4]">
                      声纹情绪图腾印章 · 已绑定长辈原声
                    </h4>
                    <p className="text-xs font-serif-sc text-[#a39a8b] leading-relaxed">
                      声音频谱温暖度 {fpMetrics.warmthIndex}° · 家族子孙不仅能听见长辈乡音，还能将这段独一无二的心跳与声纹图腾珍藏在传家卡片上。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 3: DOUBLE-SIDED PRINT PREVIEW & EXPORT ================= */}
          {step === 3 && (
            <div className="space-y-5">
              {/* Printable Double-Sided Sheet Container */}
              <div
                ref={doublePrintRef}
                className="p-5 sm:p-8 bg-[#f4efe6] text-[#261f17] rounded-2xl border border-[#dfd4c1] shadow-xl space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#d6c9b3] pb-3">
                  <div>
                    <span className="text-xs font-mono-data tracking-widest text-[#8f6a2f] uppercase">
                      SILVER MOUNTAIN & RIVER · DOUBLE-SIDED ARCHIVAL CARD
                    </span>
                    <h4 className="text-base sm:text-lg font-serif-sc font-bold text-[#261f17]">
                      岁月山河敬老传家卡 · 350g 特种棉卡正反双面冲印样张
                    </h4>
                  </div>
                  <span className="text-xs font-serif-sc text-[#6b5e4c]">
                    {hospitalName || '基层卫生院公益项目'} · {todayStr}
                  </span>
                </div>

                {/* Front & Back Side-by-Side */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Front Side */}
                  <div className="bg-[#fbf8f2] p-4 rounded-xl border border-[#dcd0bc] shadow-sm flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between text-xs font-serif-sc text-[#7d6c56]">
                      <span>正面 · 祖国山河托举肖像</span>
                      <span className="font-mono-data">FRONT SIDE</span>
                    </div>
                    <div className="aspect-[4/3] w-full rounded-lg overflow-hidden border border-[#cfc1aa] bg-[#241d15]">
                      {compositedDataUrl && (
                        <img
                          src={compositedDataUrl}
                          alt="正面冲印预览"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-1 text-xs font-serif-sc">
                      <span className="font-semibold text-[#2a2219]">
                        敬呈 · {honoredName || '敬爱长辈'}（{age}岁）
                      </span>
                      <span className="text-[#7d6c56] flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>{selectedScenic.locationLabel}</span>
                      </span>
                    </div>
                  </div>

                  {/* Back Side */}
                  <div className="bg-[#fbf8f2] p-5 rounded-xl border border-[#dcd0bc] shadow-sm flex flex-col justify-between space-y-4">
                    <div className="flex items-start justify-between gap-3 border-b border-[#e4dac8] pb-3">
                      <div>
                        <span className="text-xs font-mono-data text-[#8f6a2f] uppercase tracking-wider block">
                          FAMILY HEIRLOOM LETTER
                        </span>
                        <h5 className="text-base font-serif-sc font-bold text-[#261f17] mt-0.5">
                          背面 · 传家家书与原声印记
                        </h5>
                        <p className="text-xs font-serif-sc text-[#6e604e] mt-0.5">
                          {hometown || '一脉相承 · 家族珍藏'}
                        </p>
                      </div>

                      {/* Hospital Postmark Circular Seal */}
                      <div className="w-16 h-16 rounded-full border border-dashed border-[#9c6f34] flex flex-col items-center justify-center text-center p-1 shrink-0 text-[#8a5d24]">
                        <span className="text-[9px] font-serif-sc font-semibold leading-tight line-clamp-2">
                          {hospitalName || '敬老公益'}
                        </span>
                        <span className="text-[9px] font-mono-data mt-0.5">
                          {todayStr.slice(0, 7)}
                        </span>
                      </div>
                    </div>

                    {/* Large-type Elder Message */}
                    <div className="flex-1 flex flex-col justify-center py-2">
                      <p className="text-xs font-serif-sc text-[#8c785c] mb-1.5">
                        〔 {selectedPrompt.label} 〕
                      </p>
                      <p className="text-base sm:text-lg font-serif-sc font-medium text-[#221a12] leading-relaxed">
                        “{reflectionText.trim() || selectedPrompt.starterNote}”
                      </p>
                    </div>

                    {/* Bottom QR + Emotion Fingerprint */}
                    <div className="pt-3 border-t border-[#e4dac8] flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 bg-white border border-[#d6c9b3] rounded-lg shrink-0">
                          {previewQrUrl ? (
                            <img
                              src={previewQrUrl}
                              alt="长辈原声二维码"
                              className="w-16 h-16 object-contain"
                            />
                          ) : (
                            <QrCode className="w-16 h-16 text-[#6e604e]" />
                          )}
                        </div>
                        <div className="text-xs font-serif-sc text-[#4f4334] space-y-0.5">
                          <div className="font-semibold text-[#261f17]">
                            微信扫码 · 永久重温长辈原声
                          </div>
                          <div>时长 {audioDuration || 24} 秒 · 乡音留存</div>
                          <div className="text-[11px] text-[#8a6a38]">
                            岁月山河 · 2026 敬老公益留念
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        <EmotionFingerprint
                          postcard={previewPostcardForPrint}
                          size={70}
                          style="seal"
                          showOuterText={false}
                          transparentBg={true}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportSilverPrintSpecs}
                    disabled={isExportingSheet}
                    className="px-4 py-2.5 bg-[#9b2c2c] hover:bg-[#7f2323] text-white rounded-xl text-xs sm:text-sm font-serif-sc font-medium transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-4 h-4" />
                    <span>导出 300DPI 印厂正反双文件 (含3mm出血)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadDoubleSheet}
                    disabled={isExportingSheet}
                    className="px-4 py-2.5 bg-[#24211b] hover:bg-[#302b22] border border-[#544835] text-[#f5efe4] rounded-xl text-xs sm:text-sm font-serif-sc font-medium transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4 text-[#e6c382]" />
                    <span>{isExportingSheet ? '正在生成...' : '下载双面同屏样张'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadFrontOnly}
                    className="px-4 py-2.5 bg-[#1b1c20] hover:bg-[#25262c] border border-[#34322b] text-[#ded8cb] rounded-xl text-xs sm:text-sm font-serif-sc transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4 text-[#e6c382]" />
                    <span>仅保存正面合影</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSaveToArchive}
                  disabled={isSavingArchive}
                  className="px-6 py-2.5 bg-[#e6c382] hover:bg-[#edd29b] active:scale-[0.99] text-[#141416] rounded-xl text-xs sm:text-sm font-serif-sc font-semibold transition-all shadow-lg flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isSavingArchive ? '保存建档中...' : '保存并存入明信片馆藏'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Step Controls */}
        <div className="px-6 py-4 border-t border-[#262420] bg-[#101114] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((step - 1) as 1 | 2 | 3) : onClose())}
            className="px-4 py-2 bg-[#1c1d21] hover:bg-[#26272c] border border-[#323029] text-[#ded8cb] rounded-lg text-xs sm:text-sm font-serif-sc flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{step === 1 ? '返回主页' : '上一步'}</span>
          </button>

          <span className="hidden sm:inline text-xs font-serif-sc text-[#8f8778]">
            献给用一生托举山河的每一位普通长辈
          </span>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => handleStepSelect((step + 1) as 1 | 2 | 3)}
              className="px-5 py-2 bg-[#e6c382] hover:bg-[#edd29b] text-[#141416] rounded-lg text-xs sm:text-sm font-serif-sc font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>{step === 1 ? '下一步：录制声音与家书' : '下一步：预览双面冲印版'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSaveToArchive}
              disabled={isSavingArchive}
              className="px-5 py-2 bg-[#e6c382] hover:bg-[#edd29b] text-[#141416] rounded-lg text-xs sm:text-sm font-serif-sc font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              <span>完成并上架明信片</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
