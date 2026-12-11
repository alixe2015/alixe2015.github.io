import React, { useState, useEffect, lazy, Suspense } from 'react';
import { CardEdition, PostcardEntry, ResonanceComment } from './types';
import { INITIAL_POSTCARDS } from './data/seedData';
import { CARD_EDITIONS, CARD_EDITION_MAP, resolveCardEdition } from './data/cardEditions';
import { generatePostcardQR } from './utils/qrHelper';
import { dataUrlToBlob, saveAudioBlob } from './utils/audioStore';
import { TopNav, NavTab } from './components/TopNav';
import { PostcardView } from './components/PostcardView';
import { YearRetrospective } from './components/YearRetrospective';
import { VoiceReelView } from './components/VoiceReelView';
import { PhilosophyView } from './components/PhilosophyView';
import { SensoryDock } from './components/SensoryDock';
import { SakuraBackdrop } from './components/SakuraBackdrop';
import { imageThumbUrl } from './utils/imageUrl';

const ListenRoomModal = lazy(() =>
  import('./components/ListenRoomModal').then((m) => ({ default: m.ListenRoomModal }))
);
const CreatePostcardModal = lazy(() =>
  import('./components/CreatePostcardModal').then((m) => ({ default: m.CreatePostcardModal }))
);
const EmbodiedShopModal = lazy(() =>
  import('./components/EmbodiedShopModal').then((m) => ({ default: m.EmbodiedShopModal }))
);
const GoogleDriveModal = lazy(() =>
  import('./components/GoogleDriveModal').then((m) => ({ default: m.GoogleDriveModal }))
);
const SomaticBreathworkModal = lazy(() =>
  import('./components/SomaticBreathworkModal').then((m) => ({ default: m.SomaticBreathworkModal }))
);
const SilverMountainStudioModal = lazy(() =>
  import('./components/SilverMountainStudioModal').then((m) => ({ default: m.SilverMountainStudioModal }))
);
const CircularCarousel = lazy(() =>
  import('./components/CircularCarousel').then((m) => ({ default: m.CircularCarousel }))
);
import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  HeartHandshake,
  Building2,
  X,
  Sun,
  Moon,
  Flower2,
} from 'lucide-react';

const STORAGE_KEY = 'embodied_echo_postcards_v3';
const LEGACY_STORAGE_KEY = 'embodied_echo_postcards_v2';
const THEME_STORAGE_KEY = 'embodied_echo_theme_v1';
const LEGACY_IMAGE_PREFIX = '/src/assets/images/';

function normalizeStoredPostcards(cards: PostcardEntry[]): PostcardEntry[] {
  return cards.map((card) => {
    if (typeof card.imageUrl !== 'string' || !card.imageUrl.startsWith(LEGACY_IMAGE_PREFIX)) {
      return card;
    }
    return {
      ...card,
      imageUrl: `/images/${card.imageUrl.slice(LEGACY_IMAGE_PREFIX.length)}`,
    };
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [showPhilosophy, setShowPhilosophy] = useState(false);
  const [show3DCarousel, setShow3DCarousel] = useState(false);
  const [editionFilter, setEditionFilter] = useState<'all' | CardEdition>('all');
  const [createInitialEdition, setCreateInitialEdition] = useState<CardEdition>('fushou');

  const [themeMode, setThemeMode] = useState<'twilight' | 'daylight'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'daylight' || saved === 'twilight') return saved;
    } catch {}
    return 'twilight';
  });
  const [petalsEnabled, setPetalsEnabled] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'twilight') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {}
  }, [themeMode]);

  const [postcards, setPostcards] = useState<PostcardEntry[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return normalizeStoredPostcards(JSON.parse(stored));
      }
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) {
        const legacyCards = JSON.parse(legacy) as PostcardEntry[];
        const userCreated = legacyCards.filter(
          (c) => !c.id.startsWith('echo-2026-10-') &&
                 !c.id.startsWith('echo-2026-07-') &&
                 !c.id.startsWith('echo-2026-04-') &&
                 !c.id.startsWith('echo-2026-02-') &&
                 !c.id.startsWith('echo-2026-01-')
        );
        if (userCreated.length > 0) {
          return normalizeStoredPostcards([...userCreated, ...INITIAL_POSTCARDS]);
        }
      }
    } catch {}
    return INITIAL_POSTCARDS;
  });

  const [currentPostcardIndex, setCurrentPostcardIndex] = useState(0);
  const [listenRoomEntry, setListenRoomEntry] = useState<PostcardEntry | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw && raw.includes(LEGACY_IMAGE_PREFIX)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeStoredPostcards(postcards)));
      }
    } catch {}
    // 仅在首次挂载时把旧路径写回，后续保存由各操作负责
  }, []);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isShopModalOpen, setIsShopModalOpen] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState<
    'poster' | 'handraw' | 'hospital' | 'all' | 'physical' | 'book' | 'capsule' | 'b2b' | 'calc'
  >('poster');
  const [isSilverStudioOpen, setIsSilverStudioOpen] = useState(false);
  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [isBreathworkModalOpen, setIsBreathworkModalOpen] = useState(false);
  const [isScreenAuraActive, setIsScreenAuraActive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const initStoredCards = async () => {
      let changed = false;
      const withQr = await Promise.all(
        postcards.map(async (card) => {
          if (!card.qrCodeDataUrl) {
            const qr = await generatePostcardQR(card.id);
            changed = true;
            return { ...card, qrCodeDataUrl: qr };
          }
          return card;
        })
      );

      // 把历史录音的内嵌 base64 迁到 IndexedDB，localStorage 里只留短 token
      let migratedAny = false;
      const migrated = await Promise.all(
        withQr.map(async (card) => {
          if (!card.audioUrl || !card.audioUrl.startsWith('data:audio')) return card;
          const blob = dataUrlToBlob(card.audioUrl);
          if (!blob) return card;
          try {
            const token = await saveAudioBlob(blob);
            migratedAny = true;
            return { ...card, audioUrl: token };
          } catch {
            return card;
          }
        })
      );

      if (cancelled || (!changed && !migratedAny)) return;
      setPostcards(migrated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      } catch {}
    };
    initStoredCards();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const listenId = params.get('listen');
      if (listenId) {
        const found = postcards.find((p) => p.id === listenId);
        if (found) {
          setListenRoomEntry(found);
        }
      }
    } catch {}
  }, [postcards]);

  const savePostcards = (updated: PostcardEntry[]) => {
    setPostcards(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Storage quota exceeded or unavailable', e);
    }
  };

  const handleUpdatePostcard = (updatedCard: PostcardEntry) => {
    const updated = postcards.map((card) => (card.id === updatedCard.id ? updatedCard : card));
    savePostcards(updated);
  };

  const handleAddPostcard = (newCard: PostcardEntry) => {
    const updated = [newCard, ...postcards];
    savePostcards(updated);
    setCurrentPostcardIndex(0);
    setShowPhilosophy(false);
    setActiveTab('today');
  };

  const handleAddResonance = (postcardId: string, resonance: ResonanceComment) => {
    const updated = postcards.map((card) => {
      if (card.id === postcardId) {
        return {
          ...card,
          listenCount: (card.listenCount || 0) + 1,
          resonances: [resonance, ...card.resonances],
        };
      }
      return card;
    });
    savePostcards(updated);
    if (listenRoomEntry && listenRoomEntry.id === postcardId) {
      setListenRoomEntry({
        ...listenRoomEntry,
        listenCount: (listenRoomEntry.listenCount || 0) + 1,
        resonances: [resonance, ...listenRoomEntry.resonances],
      });
    }
  };

  const visiblePostcards =
    editionFilter === 'all'
      ? postcards
      : postcards.filter((p) => resolveCardEdition(p) === editionFilter);
  const activeList = visiblePostcards.length > 0 ? visiblePostcards : postcards;
  const safeIndex = currentPostcardIndex < activeList.length ? currentPostcardIndex : 0;
  const currentPostcard = activeList[safeIndex] || postcards[0];
  const silverPostcards = postcards.filter((p) => p.welfareMode || resolveCardEdition(p) === 'fushou');

  const handleSelectEditionFilter = (next: 'all' | CardEdition) => {
    setEditionFilter(next);
    setCurrentPostcardIndex(0);
    if (next !== 'all') {
      setCreateInitialEdition(next);
    }
  };

  const handleNextPostcard = () => {
    setCurrentPostcardIndex((prev) => (prev + 1) % activeList.length);
  };

  const handlePrevPostcard = () => {
    setCurrentPostcardIndex((prev) => (prev - 1 + activeList.length) % activeList.length);
  };

  return (
    <div className="min-h-screen relative bg-[#faf6ef] dark:bg-[#13111c] text-[#241e18] dark:text-[#efeae2] flex flex-col selection:bg-[#f2b8ca]/30 transition-colors duration-300">
      {/* Night-Blooming / Daylight Cherry Blossom Backdrop & Drifting Petals */}
      <SakuraBackdrop themeMode={themeMode} petalsEnabled={petalsEnabled} />

      <div className="relative z-10 flex-1 flex flex-col">
        <TopNav
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setShowPhilosophy(false);
            setActiveTab(tab);
          }}
          onOpenCreate={() => {
            setCreateInitialEdition(editionFilter === 'all' ? 'fushou' : editionFilter);
            setIsCreateModalOpen(true);
          }}
          onOpenShop={() => {
            setShopInitialTab('poster');
            setIsShopModalOpen(true);
          }}
          entriesCount={postcards.length}
        />

        {/* Main Content Area */}
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20">
          {showPhilosophy ? (
            <div className="space-y-6 animate-fade-in">
              <div className="flex items-center justify-between border-b border-[#e3d9c8] dark:border-[#2c2738] pb-4">
                <span className="text-xs font-serif-sc text-[#756b60] dark:text-[#a89eb2]">
                  具身哲学宣言
                </span>
                <button
                  type="button"
                  onClick={() => setShowPhilosophy(false)}
                  className="text-xs font-serif-sc text-[#a34866] dark:text-[#f2b8ca] hover:underline flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>返回工作台</span>
                </button>
              </div>
              <PhilosophyView
                onStartToday={() => {
                  setShowPhilosophy(false);
                  setActiveTab('today');
                  setIsCreateModalOpen(true);
                }}
              />
            </div>
          ) : (
            <>
              {/* ================= TODAY: FOCUSED 3D POSTCARD STAGE ================= */}
              {activeTab === 'today' && currentPostcard && (
                <div className="space-y-8 animate-fade-in">
                  {/* Quiet Stage Header & Switcher */}
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e3d9c8] dark:border-[#2c2738] pb-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-mono-data text-[#756b60] dark:text-[#b4a9be]">
                        <span>{currentPostcard.date}</span>
                        <span aria-hidden="true">·</span>
                        <span>{currentPostcard.location}</span>
                      </div>
                      <h1 className="text-2xl sm:text-3xl font-serif-sc font-semibold text-[#241e18] dark:text-[#fbf4f6] mt-1">
                        今日感知明信片
                      </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
                      {/* Twilight / Daylight Theme Toggle */}
                      <div className="flex items-center gap-0.5 p-1 bg-[#f0e8da]/90 dark:bg-[#1d192b]/90 rounded-lg border border-[#dfd3bf] dark:border-[#342e47]">
                        <button
                          type="button"
                          onClick={() => setThemeMode('twilight')}
                          className={`px-2.5 py-1 rounded-md text-xs font-serif-sc transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 ${
                            themeMode === 'twilight'
                              ? 'bg-[#332944] text-[#fce0e8] font-medium shadow-sm'
                              : 'text-[#6e6459] dark:text-[#9c92a8] hover:text-[#241e18] dark:hover:text-white'
                          }`}
                          title="夜樱暮色画布"
                        >
                          <Moon className="w-3 h-3" />
                          <span>夜樱暮</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setThemeMode('daylight')}
                          className={`px-2.5 py-1 rounded-md text-xs font-serif-sc transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 ${
                            themeMode === 'daylight'
                              ? 'bg-white text-[#241e18] font-medium shadow-sm'
                              : 'text-[#6e6459] dark:text-[#9c92a8] hover:text-[#241e18] dark:hover:text-white'
                          }`}
                          title="暖阳昼樱明亮模式"
                        >
                          <Sun className="w-3 h-3" />
                          <span>暖阳昼</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPetalsEnabled((prev) => !prev)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-serif-sc transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 ${
                          petalsEnabled
                            ? 'bg-[#f8ebf0] dark:bg-[#2a2134] border-[#dfb5c4] dark:border-[#4b3852] text-[#9c3e5e] dark:text-[#f5c7d5]'
                            : 'bg-[#f3ece0] dark:bg-[#1a1724] border-[#dfd3bf] dark:border-[#2e293d] text-[#756b60] dark:text-[#9c92a8]'
                        }`}
                        title={petalsEnabled ? '暂停飘花动效' : '开启随风飘花'}
                      >
                        <Flower2 className="w-3.5 h-3.5" />
                        <span>{petalsEnabled ? '飘花中' : '静谧'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShow3DCarousel((prev) => !prev)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-serif-sc transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                          show3DCarousel
                            ? 'bg-[#2a211d] dark:bg-[#332944] border-[#2a211d] dark:border-[#f2b8ca] text-[#faf6ef] dark:text-[#fce0e8]'
                            : 'bg-[#f3ece0]/90 dark:bg-[#1c1828]/90 border-[#dfd3bf] dark:border-[#322c42] text-[#5e5449] dark:text-[#bfb5ca] hover:text-[#241e18] dark:hover:text-white'
                        }`}
                      >
                        <Disc3 className="w-3.5 h-3.5" />
                        <span>{show3DCarousel ? '收起环形展台' : '3D 环形'}</span>
                      </button>

                      <div className="flex items-center gap-1 pl-1.5 border-l border-[#e3d9c8] dark:border-[#2c2738]">
                        <span className="text-xs font-mono-data text-[#756b60] dark:text-[#a89eb2] mr-1 tabular-nums">
                          {safeIndex + 1} / {activeList.length}
                        </span>
                        <button
                          type="button"
                          onClick={handlePrevPostcard}
                          aria-label="上一张"
                          className="p-1.5 bg-[#f3ece0] dark:bg-[#1c1828] hover:bg-[#eae0cf] dark:hover:bg-[#272236] border border-[#dfd3bf] dark:border-[#322c42] rounded-lg text-[#3d342c] dark:text-[#ded8cb] transition-colors"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextPostcard}
                          aria-label="下一张"
                          className="p-1.5 bg-[#f3ece0] dark:bg-[#1c1828] hover:bg-[#eae0cf] dark:hover:bg-[#272236] border border-[#dfd3bf] dark:border-[#322c42] rounded-lg text-[#3d342c] dark:text-[#ded8cb] transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Four-Fortune Age Edition Switcher Bar (一老一小优先突出) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2.5 rounded-xl bg-[#fffcf7]/82 dark:bg-[#191624]/82 border border-[#e3d9c8] dark:border-[#2e293d]">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
                      <button
                        type="button"
                        onClick={() => handleSelectEditionFilter('all')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-serif-sc transition-colors whitespace-nowrap shrink-0 ${
                          editionFilter === 'all'
                            ? 'bg-[#2a211d] dark:bg-[#f4c6d5] text-[#faf6ef] dark:text-[#19131d] font-semibold'
                            : 'text-[#6e6459] dark:text-[#a89eb2] hover:bg-[#f0e8da] dark:hover:bg-[#241f31]'
                        }`}
                      >
                        全部四福 ({postcards.length})
                      </button>
                      {CARD_EDITIONS.map((ed) => {
                        const count = postcards.filter((p) => resolveCardEdition(p) === ed.id).length;
                        const active = editionFilter === ed.id;
                        return (
                          <button
                            key={ed.id}
                            type="button"
                            onClick={() => handleSelectEditionFilter(ed.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-serif-sc transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                              active
                                ? 'bg-[#f8ebf0] dark:bg-[#332944] text-[#241e18] dark:text-[#fce0e8] border border-[#cfa1b1] dark:border-[#f2b8ca]/60 font-semibold'
                                : 'text-[#5e5449] dark:text-[#b4a9be] hover:bg-[#f0e8da] dark:hover:bg-[#241f31]'
                            }`}
                          >
                            <span>{ed.name}</span>
                            <span className="text-[11px] opacity-75">
                              {ed.isPriorityCore ? (ed.id === 'fushou' ? '· 老年' : '· 青少年') : ed.id === 'fuxin' ? '· 青年' : '· 成年'}
                            </span>
                            <span className="font-mono-data text-[10px] opacity-65 tabular-nums">
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setCreateInitialEdition(editionFilter === 'all' ? 'fushou' : editionFilter);
                        setIsCreateModalOpen(true);
                      }}
                      className="text-xs font-serif-sc text-[#a34866] dark:text-[#f2b8ca] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto px-1"
                    >
                      {editionFilter === 'all'
                        ? '一老一小核心推荐：制作《福寿卡 / 福岁卡》→'
                        : `${CARD_EDITION_MAP[editionFilter].focusDirection} · 制作此卡 →`}
                    </button>
                  </div>

                  {/* Optional On-Demand 3D Circular Carousel */}
                  {show3DCarousel && (
                    <div className="animate-fade-in">
                      <Suspense fallback={null}>
                        <CircularCarousel
                          postcards={postcards}
                          onSelectPostcard={(selected) => {
                            const idx = postcards.findIndex((p) => p.id === selected.id);
                            if (idx !== -1) {
                              setEditionFilter('all');
                              setCurrentPostcardIndex(idx);
                              setShow3DCarousel(false);
                            }
                          }}
                          onOpenListenRoom={(selected) => setListenRoomEntry(selected)}
                        />
                      </Suspense>
                    </div>
                  )}

                  {/* Primary Focal Anchor: The 3D Flippable Postcard */}
                  <PostcardView
                    postcard={currentPostcard}
                    onOpenListenRoom={(entry) => setListenRoomEntry(entry)}
                    onUpdatePostcard={handleUpdatePostcard}
                    onOpenShop={() => {
                      setShopInitialTab('poster');
                      setIsShopModalOpen(true);
                    }}
                    onOpenBreathwork={() => setIsBreathworkModalOpen(true)}
                  />

                  {/* Quiet Horizontal Filmstrip Switcher */}
                  <div className="pt-4 border-t border-[#e3d9c8] dark:border-[#292436] space-y-3">
                    <div className="flex items-center justify-between text-xs font-serif-sc text-[#756b60] dark:text-[#a89eb2]">
                      <span>时间胶片 · 点击快速切换明信片</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('archive')}
                        className="text-[#a34866] dark:text-[#f2b8ca] hover:underline"
                      >
                        查看全部年鉴 →
                      </button>
                    </div>
                    <div className="flex items-center gap-3 overflow-x-auto pb-2">
                      {activeList.map((card, idx) => {
                        const active = idx === safeIndex;
                        const edCfg = CARD_EDITION_MAP[resolveCardEdition(card)];
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => setCurrentPostcardIndex(idx)}
                            className={`group flex items-center gap-2.5 p-2 rounded-xl border transition-all text-left shrink-0 max-w-[235px] ${
                              active
                                ? 'bg-[#fffcf7] dark:bg-[#241f31] border-[#b85a79] dark:border-[#f2b8ca] text-[#241e18] dark:text-[#fbf4f6] shadow-sm'
                                : 'bg-[#f4ede2]/85 dark:bg-[#191624]/85 border-[#e3d9c8] dark:border-[#2c273a] text-[#6e6459] dark:text-[#a89eb2] hover:border-[#c99ca9] dark:hover:border-[#524363]'
                            }`}
                          >
                            <img
                              src={imageThumbUrl(card.imageUrl)}
                              alt={card.title}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              decoding="async"
                              className="w-11 h-9 rounded-lg object-cover shrink-0 bg-[#e6ddd0] dark:bg-[#241f30]"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-serif-sc font-medium truncate">
                                {card.title}
                              </div>
                              <div className="text-[11px] font-mono-data opacity-75 truncate">
                                {edCfg.name} · {card.date.slice(5)}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ================= ARCHIVE ================= */}
              {activeTab === 'archive' && (
                <YearRetrospective
                  entries={postcards}
                  onSelectEntry={(entry) => {
                    const idx = postcards.findIndex((p) => p.id === entry.id);
                    if (idx !== -1) {
                      setEditionFilter('all');
                      setCurrentPostcardIndex(idx);
                      setActiveTab('today');
                    }
                  }}
                  onOpenListenRoom={(entry) => setListenRoomEntry(entry)}
                />
              )}

              {/* ================= VOICE REEL ================= */}
              {activeTab === 'voicereel' && (
                <VoiceReelView
                  entries={postcards}
                  onSelectEntry={(entry) => {
                    const idx = postcards.findIndex((p) => p.id === entry.id);
                    if (idx !== -1) {
                      setEditionFilter('all');
                      setCurrentPostcardIndex(idx);
                      setActiveTab('today');
                    }
                  }}
                  onUpdatePostcard={handleUpdatePostcard}
                />
              )}

              {/* ================= SILVER WELFARE DEDICATED TAB ================= */}
              {activeTab === 'silver' && (
                <div className="space-y-8 animate-fade-in">
                  <div className="border-b border-[#e3d9c8] dark:border-[#2c2738] pb-6 space-y-2">
                    <div className="text-xs font-mono-data text-[#a34866] dark:text-[#f2b8ca] uppercase tracking-wider">
                      SILVER HERITAGE · 院内 80+ 敬老公益专案
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-serif-sc font-bold text-[#241e18] dark:text-[#fbf4f6]">
                      银发山河 · 高龄长辈记忆明信片工坊
                    </h1>
                    <p className="text-sm font-serif-sc text-[#5e5449] dark:text-[#b2a8bc] max-w-2xl leading-relaxed">
                      专为基层医院与安宁疗护场景设计：将长辈近照融入天安门、万里长城等祖国大好河山，背面以大字号留存家族温情叮嘱与乡音二维码。全程在浏览器本地合成，保护长辈隐私。
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="p-6 rounded-2xl bg-[#fffcf7]/92 dark:bg-[#1c1828]/90 border border-[#e3d9c8] dark:border-[#3a3048] flex flex-col justify-between space-y-5 shadow-sm">
                      <div className="space-y-2">
                        <h2 className="text-lg font-serif-sc font-semibold text-[#241e18] dark:text-[#fbf4f6]">
                          1. 医护协助制作双面纪念卡
                        </h2>
                        <p className="text-xs sm:text-sm font-serif-sc text-[#5e5449] dark:text-[#b2a8bc] leading-relaxed">
                          三步完成山河肖像融合、温和尊严访谈录音、大字家书排版，可直接下载正反双面冲印高清图或存入档案。
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsSilverStudioOpen(true)}
                        className="w-full py-3 bg-[#2a211d] dark:bg-[#f4c6d5] hover:bg-[#3b2f2a] dark:hover:bg-[#fad5e1] text-[#faf6ef] dark:text-[#19131d] rounded-xl text-sm font-serif-sc font-semibold transition-all flex items-center justify-center gap-2"
                      >
                        <HeartHandshake className="w-4 h-4" />
                        <span>打开银发山河敬老工坊</span>
                      </button>
                    </div>

                    <div className="p-6 rounded-2xl bg-[#fffcf7]/92 dark:bg-[#191624]/90 border border-[#e3d9c8] dark:border-[#2f2a3d] flex flex-col justify-between space-y-5 shadow-sm">
                      <div className="space-y-2">
                        <h2 className="text-lg font-serif-sc font-semibold text-[#241e18] dark:text-[#fbf4f6]">
                          2. 基层医院公益采购与预算估算
                        </h2>
                        <p className="text-xs sm:text-sm font-serif-sc text-[#5e5449] dark:text-[#b2a8bc] leading-relaxed">
                          单张公益冲印低至 ¥2.8，含实木床头展架方案测算及可直接提交院领导/工会审批的立项书摘要。
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShopInitialTab('hospital');
                          setIsShopModalOpen(true);
                        }}
                        className="w-full py-3 bg-[#f3ece0] dark:bg-[#241f31] hover:bg-[#e9dfd0] dark:hover:bg-[#2f2940] border border-[#d8cbb7] dark:border-[#413954] text-[#241e18] dark:text-[#f3eaf0] rounded-xl text-sm font-serif-sc font-medium transition-colors flex items-center justify-center gap-2"
                      >
                        <Building2 className="w-4 h-4 text-[#a34866] dark:text-[#f2b8ca]" />
                        <span>查看医院公益合作专案</span>
                      </button>
                    </div>
                  </div>

                  {/* Saved Silver Welfare Cards List */}
                  <div className="space-y-4 pt-2">
                    <h3 className="text-sm font-serif-sc font-semibold text-[#3d342c] dark:text-[#ded8cb]">
                      已留存的银发山河纪念卡（{silverPostcards.length}）
                    </h3>
                    {silverPostcards.length === 0 ? (
                      <div className="p-8 rounded-2xl border border-dashed border-[#d8cbb7] dark:border-[#342e47] text-center text-xs font-serif-sc text-[#756b60] dark:text-[#a89eb2]">
                        暂未生成院内敬老卡片，点击上方「打开银发山河敬老工坊」即可体验制作第一张。
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {silverPostcards.map((card) => (
                          <div
                            key={card.id}
                            onClick={() => {
                              const idx = postcards.findIndex((p) => p.id === card.id);
                              if (idx !== -1) {
                                setEditionFilter('all');
                                setCurrentPostcardIndex(idx);
                                setActiveTab('today');
                              }
                            }}
                            className="rounded-xl overflow-hidden bg-[#fffcf7] dark:bg-[#1c1828] border border-[#e3d9c8] dark:border-[#322c42] hover:border-[#b85a79] dark:hover:border-[#f2b8ca] cursor-pointer transition-all shadow-sm"
                          >
                            <div className="aspect-[4/3] bg-[#ebe3d5] dark:bg-[#221d2d]">
                              <img
                                src={imageThumbUrl(card.imageUrl)}
                                alt={card.title}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="p-3.5 space-y-1">
                              <div className="text-sm font-serif-sc font-semibold text-[#241e18] dark:text-[#fbf4f6] truncate">
                                {card.title}
                              </div>
                              <div className="text-xs font-serif-sc text-[#756b60] dark:text-[#a89eb2] truncate">
                                {card.elderMeta?.hospitalName || card.location} · {card.date}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </main>

        {/* Modals */}
        <Suspense fallback={null}>
          {isCreateModalOpen && (
            <CreatePostcardModal
              isOpen={isCreateModalOpen}
              onClose={() => setIsCreateModalOpen(false)}
              initialEdition={createInitialEdition}
              onOpenSilverStudio={() => setIsSilverStudioOpen(true)}
              onAddPostcard={(newCard) => {
                setEditionFilter('all');
                handleAddPostcard(newCard);
              }}
            />
          )}

          {listenRoomEntry && (
            <ListenRoomModal
              postcard={listenRoomEntry}
              onClose={() => setListenRoomEntry(null)}
              onAddResonance={handleAddResonance}
              onUpdatePostcard={handleUpdatePostcard}
            />
          )}

          {isShopModalOpen && (
            <EmbodiedShopModal
              isOpen={isShopModalOpen}
              onClose={() => setIsShopModalOpen(false)}
              postcards={postcards}
              initialTab={shopInitialTab}
              onOpenSilverStudio={() => setIsSilverStudioOpen(true)}
            />
          )}

          {isSilverStudioOpen && (
            <SilverMountainStudioModal
              isOpen={isSilverStudioOpen}
              onClose={() => setIsSilverStudioOpen(false)}
              onAddPostcard={handleAddPostcard}
            />
          )}

          {isDriveModalOpen && (
            <GoogleDriveModal
              isOpen={isDriveModalOpen}
              onClose={() => setIsDriveModalOpen(false)}
              postcards={postcards}
              onRestorePostcards={(restored) => {
                savePostcards(restored);
                setCurrentPostcardIndex(0);
              }}
            />
          )}

          {isBreathworkModalOpen && (
            <SomaticBreathworkModal
              isOpen={isBreathworkModalOpen}
              onClose={() => setIsBreathworkModalOpen(false)}
              isScreenAuraActive={isScreenAuraActive}
              onToggleScreenAura={setIsScreenAuraActive}
            />
          )}
        </Suspense>

        {/* Minimal Floating Ambient Sound & Breath Pod */}
        <SensoryDock
          onOpenFullBreathwork={() => setIsBreathworkModalOpen(true)}
          isScreenAuraActive={isScreenAuraActive}
          onToggleScreenAura={setIsScreenAuraActive}
        />

        {/* Quiet Editorial Footer with Utility Actions */}
        <footer className="border-t border-[#e3d9c8] dark:border-[#282336] py-6 text-xs font-serif-sc text-[#756b60] dark:text-[#9c92a8] bg-[#faf6ef]/70 dark:bg-[#13111c]/70 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span>具身回响 · 守护人类肉身的温度与心潮</span>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() =>
                  setThemeMode((prev) => (prev === 'twilight' ? 'daylight' : 'twilight'))
                }
                className="hover:text-[#a34866] dark:hover:text-[#f2b8ca] transition-colors"
              >
                {themeMode === 'twilight' ? '切换暖阳昼色' : '切换夜樱暮色'}
              </button>
              <button
                type="button"
                onClick={() => setShowPhilosophy(true)}
                className="hover:text-[#a34866] dark:hover:text-[#f2b8ca] transition-colors"
              >
                具身宣言
              </button>
              <button
                type="button"
                onClick={() => setIsBreathworkModalOpen(true)}
                className="hover:text-[#a34866] dark:hover:text-[#f2b8ca] transition-colors"
              >
                呼吸定锚
              </button>
              <button
                type="button"
                onClick={() => setIsDriveModalOpen(true)}
                className="hover:text-[#a34866] dark:hover:text-[#f2b8ca] transition-colors"
              >
                数据导出与备份
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
