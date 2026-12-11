import React, { useState, useEffect, useRef } from 'react';
import {
  CardEdition,
  PostcardEntry,
  PostcardTheme,
  SensoryDimension,
  SomaticAnchors,
} from '../types';
import { CARD_EDITIONS, CARD_EDITION_MAP } from '../data/cardEditions';
import { generatePostcardQR } from '../utils/qrHelper';
import { imageFileToDataUrl } from '../utils/imageFile';
import { VoiceRecorder } from './VoiceRecorder';
import { SomaticAwakeningStudio } from './SomaticAwakeningStudio';
import {
  X,
  Upload,
  Sparkles,
  Check,
  Compass,
  HeartHandshake,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface CreatePostcardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPostcard: (newPostcard: PostcardEntry) => void;
  initialEdition?: CardEdition;
  onOpenSilverStudio?: () => void;
}

export const CreatePostcardModal: React.FC<CreatePostcardModalProps> = ({
  isOpen,
  onClose,
  onAddPostcard,
  initialEdition = 'fushou',
  onOpenSilverStudio,
}) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const nowTime = new Date().toTimeString().slice(0, 5);

  const [edition, setEdition] = useState<CardEdition>(initialEdition);
  const initialConfig = CARD_EDITION_MAP[initialEdition];

  const [title, setTitle] = useState('');
  const [location, setLocation] = useState(initialConfig.defaultLocation);
  const [date] = useState(todayStr);
  const [time] = useState(nowTime);
  const [imageUrl, setImageUrl] = useState<string>(initialConfig.presetImages[0].url);
  const [moodTag, setMoodTag] = useState(initialConfig.defaultMoodTag);
  const [moodTemperature, setMoodTemperature] = useState<number>(8);
  const [selectedDimension, setSelectedDimension] = useState<SensoryDimension>(
    initialConfig.defaultDimension
  );
  const [selectedPrompt, setSelectedPrompt] = useState<string>(initialConfig.prompts[0]);
  const [reflectionText, setReflectionText] = useState('');
  const [recipientOrAge, setRecipientOrAge] = useState('');
  const [milestoneOrOccasion, setMilestoneOrOccasion] = useState('');
  const [senderRole, setSenderRole] = useState('');
  const [theme, setTheme] = useState<PostcardTheme>(initialConfig.defaultTheme);
  const [audioUrl, setAudioUrl] = useState<string | undefined>(undefined);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [waveform, setWaveform] = useState<number[]>([
    30, 45, 60, 80, 50, 70, 40, 30, 65, 85, 45, 30,
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const imageUploadSeq = useRef(0);
  const [showAdvancedRitual, setShowAdvancedRitual] = useState(false);
  const [isSomaticModalOpen, setIsSomaticModalOpen] = useState(false);
  const [enableDarkroomDelay, setEnableDarkroomDelay] = useState(false);
  const [somaticAnchors, setSomaticAnchors] = useState<SomaticAnchors>({
    skinTemp: 7,
    breathState: 7,
    heartRhythm: 5,
    vulnerability: 6,
    scentNote: '纸张与日光气息',
  });

  useEffect(() => {
    if (isOpen) {
      applyEditionDefaults(initialEdition);
    }
  }, [isOpen, initialEdition]);

  const applyEditionDefaults = (nextEdition: CardEdition) => {
    const cfg = CARD_EDITION_MAP[nextEdition];
    setEdition(nextEdition);
    setLocation(cfg.defaultLocation);
    setMoodTag(cfg.defaultMoodTag);
    setSelectedDimension(cfg.defaultDimension);
    setSelectedPrompt(cfg.prompts[0]);
    setTheme(cfg.defaultTheme);
    setImageUrl(cfg.presetImages[0].url);
  };

  if (!isOpen) return null;

  const activeConfig = CARD_EDITION_MAP[edition];
  const coreEditions = CARD_EDITIONS.filter((e) => e.isPriorityCore);
  const companionEditions = CARD_EDITIONS.filter((e) => !e.isPriorityCore);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const seq = ++imageUploadSeq.current;
    setIsProcessingImage(true);
    try {
      const url = await imageFileToDataUrl(file);
      if (seq === imageUploadSeq.current) {
        setImageUrl(url);
      }
    } finally {
      if (seq === imageUploadSeq.current) {
        setIsProcessingImage(false);
      }
    }
  };

  const handleAudioSaved = (url: string, duration: number, wf: number[]) => {
    setAudioUrl(url);
    setAudioDuration(duration);
    setWaveform(wf);
  };

  const handleAudioCleared = () => {
    setAudioUrl(undefined);
    setAudioDuration(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl || isProcessingImage) return;

    setIsSubmitting(true);
    const newId = `echo-${edition}-${Date.now()}`;
    const qrCodeDataUrl = await generatePostcardQR(newId);

    const newEntry: PostcardEntry = {
      id: newId,
      date,
      time,
      location: location.trim() || activeConfig.defaultLocation,
      imageUrl,
      title: title.trim(),
      theme,
      edition,
      editionMeta: {
        recipientOrAge: recipientOrAge.trim() || undefined,
        milestoneOrOccasion: milestoneOrOccasion.trim() || activeConfig.focusDirection,
        senderRole: senderRole.trim() || undefined,
        sealWish: activeConfig.sealTitle,
      },
      welfareMode: edition === 'fushou',
      elderMeta:
        edition === 'fushou'
          ? {
              honoredName: recipientOrAge.trim() || title.trim(),
              hometown: location.trim(),
            }
          : undefined,
      moodTag: moodTag.trim() || activeConfig.defaultMoodTag,
      moodTemperature,
      sensoryDimension: selectedDimension,
      promptQuestion: selectedPrompt,
      reflectionText: reflectionText.trim() || activeConfig.notePlaceholder,
      audioUrl: audioUrl || 'synth-voice://ambient-warmth',
      audioDuration: audioDuration || 18,
      audioWaveformData: waveform,
      qrCodeDataUrl,
      listenCount: 1,
      resonances: [],
      somaticAnchors,
      isDeveloping: enableDarkroomDelay,
      developedAt: enableDarkroomDelay ? Date.now() + 30 * 60 * 1000 : undefined,
      fingerprintStamped: edition === 'fushou' || edition === 'fusui',
      fingerprintStyle: edition === 'fushou' ? 'seal' : 'rings',
    };

    onAddPostcard(newEntry);
    setTitle('');
    setReflectionText('');
    setRecipientOrAge('');
    setMilestoneOrOccasion('');
    setSenderRole('');
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-[#fffcf7] dark:bg-[#191624] border border-[#e3d9c8] dark:border-[#322c42] rounded-2xl shadow-2xl overflow-hidden my-auto text-[#241e18] dark:text-[#efeae2]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8dfd0] dark:border-[#2c2738] bg-[#f7f1e6] dark:bg-[#14111d]">
          <div>
            <h3 className="text-base sm:text-lg font-serif-sc font-semibold text-[#241e18] dark:text-[#fbf4f6]">
              制作有声明信片 · 照片 + 说明 + 音频
            </h3>
            <p className="text-xs text-[#6e6459] dark:text-[#a89eb2] font-serif-sc">
              按人生阶段挑选专属版式与引导语，一老一少记忆留存最有温度
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#6e6459] dark:text-[#a89eb2] hover:text-[#241e18] dark:hover:text-white hover:bg-[#ebe2d3] dark:hover:bg-[#272236] rounded-lg transition-colors"
            aria-label="关闭制作窗口"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {/* Step 0: Four-Fortune Edition Selector (Highlighting One Old & One Young) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-serif-sc font-semibold text-[#3d342c] dark:text-[#e8dfec]">
                选择明信片年龄版式（一老一小核心推荐）
              </span>
              <span className="text-[11px] font-serif-sc text-[#a34866] dark:text-[#f2b8ca]">
                当前已选：{activeConfig.name}
              </span>
            </div>

            {/* Priority Core Row: Elder Fushou & Youth Fusui */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {coreEditions.map((item) => {
                const active = edition === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyEditionDefaults(item.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-[#f8ebf0] dark:bg-[#281f33] border-[#b85a79] dark:border-[#f2b8ca] shadow-sm'
                        : 'bg-[#f4ede2]/75 dark:bg-[#211c2d]/75 border-[#e3d9c8] dark:border-[#322c42] hover:border-[#c99ca9] dark:hover:border-[#55466b]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-serif-sc font-bold text-[#241e18] dark:text-[#fbf4f6]">
                        {item.name} · {item.stageLabel}
                      </span>
                      <span
                        className="text-[11px] font-serif-sc font-medium whitespace-nowrap shrink-0"
                        style={{ color: item.sealColorHex }}
                      >
                        {item.priorityTag}
                      </span>
                    </div>
                    <p className="text-xs font-serif-sc text-[#5e5449] dark:text-[#bfb5ca] mt-1">
                      {item.focusDirection}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Companion Row: Young Romance Fuxin & Adult Blessing Fule */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {companionEditions.map((item) => {
                const active = edition === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyEditionDefaults(item.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-[#f8ebf0] dark:bg-[#281f33] border-[#b85a79] dark:border-[#f2b8ca] shadow-sm'
                        : 'bg-[#faf6ef] dark:bg-[#1e1a29] border-[#e3d9c8] dark:border-[#2e293d] hover:border-[#c99ca9] dark:hover:border-[#55466b]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-serif-sc font-semibold text-[#241e18] dark:text-[#fbf4f6]">
                        {item.name} · {item.stageLabel}
                      </span>
                      <span className="text-[11px] font-serif-sc text-[#756b60] dark:text-[#9c92a8]">
                        {item.sealTitle}
                      </span>
                    </div>
                    <p className="text-xs font-serif-sc text-[#6e6459] dark:text-[#a89eb2] mt-0.5">
                      {item.focusDirection}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Direct Link to Silver Scenic Compositor when Fushou is selected */}
            {edition === 'fushou' && onOpenSilverStudio && (
              <div className="p-3 rounded-xl bg-[#fbf2e4] dark:bg-[#271f28] border border-[#e6cfa8] dark:border-[#4b3848] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-serif-sc text-[#6b461b] dark:text-[#f2d0d6]">
                  想把医院/居家长辈近照一键融入天安门或万里长城背景？
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSilverStudio();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#9b2c2c] hover:bg-[#7f2323] text-white text-xs font-serif-sc font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  <HeartHandshake className="w-3.5 h-3.5" />
                  <span>进入银发山河合图工坊</span>
                </button>
              </div>
            )}
          </div>

          {/* Step 1: Front Photo & Card Identity */}
          <div className="pt-4 border-t border-[#e8dfd0] dark:border-[#2c2738] space-y-3">
            <label className="block text-xs font-serif-sc font-semibold text-[#3d342c] dark:text-[#e8dfec]">
              1. 照片（明信片正面画面）
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-[#dfd3bf] dark:border-[#38314b] bg-[#ebe2d3] dark:bg-[#14111d]">
                <img
                  src={imageUrl}
                  alt="明信片正面预览"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <label className="absolute inset-0 bg-black/50 hover:bg-black/60 opacity-0 hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-xs font-serif-sc text-white gap-2">
                  <Upload className="w-5 h-5" />
                  <span>上传本地照片</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
                {isProcessingImage && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/60 text-xs font-serif-sc text-white">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    正在优化照片…
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <span className="text-[11px] text-[#756b60] dark:text-[#a89eb2] font-serif-sc block">
                  {activeConfig.name}推荐摄影参考（点击图片可上传自有照片）：
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {activeConfig.presetImages.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className={`p-1.5 rounded-lg border text-[11px] font-serif-sc text-left transition-all truncate ${
                        imageUrl === preset.url
                          ? 'border-[#b85a79] dark:border-[#f2b8ca] bg-[#f8ebf0] dark:bg-[#2b2236] text-[#241e18] dark:text-[#fce0e8] font-medium'
                          : 'border-[#e3d9c8] dark:border-[#322c42] bg-[#faf6ef] dark:bg-[#201b2c] text-[#6e6459] dark:text-[#a89eb2]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-serif-sc text-[#5e5449] dark:text-[#bfb5ca] mb-1">
                    明信片标题 *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      edition === 'fushou'
                        ? '如：张爷爷 · 金秋北京留念'
                        : edition === 'fusui'
                        ? '如：八岁秋日与小画本'
                        : edition === 'fuxin'
                        ? '如：暮色花束与第一封有声信'
                        : '如：灯笼庭院与中秋热茶'
                    }
                    className="w-full px-3 py-2 bg-[#faf6ef] dark:bg-[#13101a] border border-[#dfd3bf] dark:border-[#342e47] rounded-lg text-xs text-[#241e18] dark:text-[#fbf4f6] focus:outline-none focus:ring-1 focus:ring-[#b85a79] dark:focus:ring-[#f2b8ca]"
                  />
                </div>
              </div>
            </div>

            {/* Age / Recipient / Occasion / Location */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-serif-sc text-[#6e6459] dark:text-[#a89eb2] mb-1">
                  岁数 / 接收人
                </label>
                <input
                  type="text"
                  value={recipientOrAge}
                  onChange={(e) => setRecipientOrAge(e.target.value)}
                  placeholder={activeConfig.recipientPlaceholder}
                  className="w-full px-3 py-2 bg-[#faf6ef] dark:bg-[#13101a] border border-[#dfd3bf] dark:border-[#342e47] rounded-lg text-xs text-[#241e18] dark:text-[#fbf4f6] focus:outline-none focus:ring-1 focus:ring-[#b85a79]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-serif-sc text-[#6e6459] dark:text-[#a89eb2] mb-1">
                  纪念场合 / 节点
                </label>
                <input
                  type="text"
                  value={milestoneOrOccasion}
                  onChange={(e) => setMilestoneOrOccasion(e.target.value)}
                  placeholder={activeConfig.occasionPlaceholder}
                  className="w-full px-3 py-2 bg-[#faf6ef] dark:bg-[#13101a] border border-[#dfd3bf] dark:border-[#342e47] rounded-lg text-xs text-[#241e18] dark:text-[#fbf4f6] focus:outline-none focus:ring-1 focus:ring-[#b85a79]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-serif-sc text-[#6e6459] dark:text-[#a89eb2] mb-1">
                  录制人 / 地点
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={activeConfig.defaultLocation}
                  className="w-full px-3 py-2 bg-[#faf6ef] dark:bg-[#13101a] border border-[#dfd3bf] dark:border-[#342e47] rounded-lg text-xs text-[#241e18] dark:text-[#fbf4f6] focus:outline-none focus:ring-1 focus:ring-[#b85a79]"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Audio Recording */}
          <div className="pt-4 border-t border-[#e8dfd0] dark:border-[#2c2738] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-serif-sc font-semibold text-[#3d342c] dark:text-[#e8dfec]">
                2. 音频（扫码可永久回听原声）
              </label>
              <span className="text-[11px] font-serif-sc text-[#756b60] dark:text-[#a89eb2]">
                {activeConfig.audioGuideHint}
              </span>
            </div>

            {/* Guided Inspiration Prompts for this Age Stage */}
            <div className="flex flex-wrap gap-1.5">
              {activeConfig.prompts.map((promptText, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedPrompt(promptText)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-serif-sc text-left transition-colors ${
                    selectedPrompt === promptText
                      ? 'bg-[#2a211d] dark:bg-[#f4c6d5] text-[#faf6ef] dark:text-[#19131d] font-medium'
                      : 'bg-[#f4ede2] dark:bg-[#231e30] text-[#5e5449] dark:text-[#bfb5ca] hover:text-[#241e18] dark:hover:text-white'
                  }`}
                >
                  引导 {idx + 1}：{promptText.slice(0, 22)}...
                </button>
              ))}
            </div>

            <div className="p-3 rounded-xl bg-[#f4ede2] dark:bg-[#231e30] border border-[#e3d9c8] dark:border-[#342e47] text-xs font-serif-sc text-[#3d342c] dark:text-[#f2e8f0]">
              “{selectedPrompt}”
            </div>

            <VoiceRecorder onAudioSaved={handleAudioSaved} onAudioCleared={handleAudioCleared} />
          </div>

          {/* Step 3: Explanation & Message */}
          <div className="pt-4 border-t border-[#e8dfd0] dark:border-[#2c2738] space-y-2.5">
            <label className="block text-xs font-serif-sc font-semibold text-[#3d342c] dark:text-[#e8dfec]">
              3. 说明（明信片背面文字记录）
            </label>
            <textarea
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
              placeholder={activeConfig.notePlaceholder}
              rows={3}
              className="w-full p-3 bg-[#faf6ef] dark:bg-[#13101a] border border-[#dfd3bf] dark:border-[#342e47] rounded-xl text-xs sm:text-sm font-serif-sc text-[#241e18] dark:text-[#fbf4f6] focus:outline-none focus:ring-1 focus:ring-[#b85a79] leading-relaxed resize-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-serif-sc text-[#6e6459] dark:text-[#a89eb2] mb-1">
                  心绪关键词
                </label>
                <input
                  type="text"
                  value={moodTag}
                  onChange={(e) => setMoodTag(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#faf6ef] dark:bg-[#13101a] border border-[#dfd3bf] dark:border-[#342e47] rounded-lg text-xs text-[#241e18] dark:text-[#fbf4f6]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-serif-sc text-[#6e6459] dark:text-[#a89eb2] mb-1">
                  署名 / 录制身份
                </label>
                <input
                  type="text"
                  value={senderRole}
                  onChange={(e) => setSenderRole(e.target.value)}
                  placeholder={activeConfig.senderPlaceholder}
                  className="w-full px-3 py-1.5 bg-[#faf6ef] dark:bg-[#13101a] border border-[#dfd3bf] dark:border-[#342e47] rounded-lg text-xs text-[#241e18] dark:text-[#fbf4f6]"
                />
              </div>
            </div>
          </div>

          {/* Optional Advanced Somatic & Darkroom Section */}
          <div className="pt-2 border-t border-[#e8dfd0] dark:border-[#2c2738]">
            <button
              type="button"
              onClick={() => setShowAdvancedRitual((prev) => !prev)}
              className="text-xs font-serif-sc text-[#6e6459] dark:text-[#a89eb2] hover:text-[#241e18] dark:hover:text-white flex items-center gap-1.5"
            >
              {showAdvancedRitual ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>进阶设置（心绪温度、身体读数锚定与暗房显影）</span>
            </button>

            {showAdvancedRitual && (
              <div className="mt-3 space-y-3 p-3.5 rounded-xl bg-[#f4ede2]/80 dark:bg-[#211c2d] border border-[#e3d9c8] dark:border-[#322c42]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-serif-sc text-[#3d342c] dark:text-[#ded8cb]">
                    心绪温度：{moodTemperature}° · 体表 {somaticAnchors.skinTemp}° · 呼吸{' '}
                    {somaticAnchors.breathState}/10
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSomaticModalOpen(true)}
                    className="px-3 py-1 bg-white dark:bg-[#2f2840] border border-[#dfd3bf] dark:border-[#423a59] rounded-lg text-xs font-serif-sc text-[#241e18] dark:text-[#fce0e8] flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>调整身体读数</span>
                  </button>
                </div>

                <input
                  type="range"
                  min="1"
                  max="10"
                  value={moodTemperature}
                  onChange={(e) => setMoodTemperature(Number(e.target.value))}
                  className="w-full accent-[#b85a79] dark:accent-[#f2b8ca]"
                />

                <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
                  <span className="text-xs font-serif-sc text-[#5e5449] dark:text-[#bfb5ca] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#a34866] dark:text-[#f2b8ca]" />
                    <span>开启 30 分钟时间暗房显影仪式</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={enableDarkroomDelay}
                    onChange={(e) => setEnableDarkroomDelay(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#b85a79]"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Submit Action */}
          <div className="pt-3 border-t border-[#e8dfd0] dark:border-[#2c2738] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-serif-sc text-[#6e6459] dark:text-[#a89eb2] hover:text-[#241e18] dark:hover:text-white"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isProcessingImage || !title.trim()}
              className="px-5 py-2.5 bg-[#2a211d] dark:bg-[#f4c6d5] hover:bg-[#3b2f2a] dark:hover:bg-[#fad5e1] active:scale-[0.98] disabled:opacity-40 text-[#faf6ef] dark:text-[#19131d] rounded-lg text-xs font-serif-sc font-semibold transition-all shadow-md flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? '生成中...'
                  : isProcessingImage
                  ? '照片处理中...'
                  : `生成${activeConfig.name}并保存`}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* Somatic Awakening Studio Modal */}
      <SomaticAwakeningStudio
        isOpen={isSomaticModalOpen}
        onClose={() => setIsSomaticModalOpen(false)}
        initialAnchors={somaticAnchors}
        onApplyAnchors={(anchors) => setSomaticAnchors(anchors)}
      />
    </div>
  );
};
