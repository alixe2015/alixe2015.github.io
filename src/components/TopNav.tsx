import React from 'react';
import { Plus } from 'lucide-react';

export type NavTab = 'today' | 'archive' | 'voicereel' | 'silver';

interface TopNavProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  onOpenCreate: () => void;
  onOpenShop: () => void;
  entriesCount: number;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenCreate,
  onOpenShop,
  entriesCount,
}) => {
  const navItems: { id: NavTab; label: string }[] = [
    { id: 'today', label: '每日明信片' },
    { id: 'archive', label: `心情年鉴 (${entriesCount})` },
    { id: 'voicereel', label: '声音胶卷' },
    { id: 'silver', label: '银发公益' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#faf6ef]/85 dark:bg-[#14121e]/80 backdrop-blur-md border-b border-[#e4dac8] dark:border-[#2c273a] transition-colors">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('today')}
          className="font-serif-sc font-semibold tracking-tight text-lg text-[#241e18] dark:text-[#f5eff2] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
        >
          具身回响
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-serif-sc text-[#6e6459] dark:text-[#b2a8bc]">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 relative transition-colors ${
                  isActive
                    ? 'text-[#241e18] dark:text-[#fff7fa] font-semibold'
                    : 'hover:text-[#241e18] dark:hover:text-[#f3eaf0]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#b85a79] dark:bg-[#f2b8ca]" />
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenShop}
            className="whitespace-nowrap shrink-0 py-1 hover:text-[#241e18] dark:hover:text-[#f3eaf0] transition-colors"
          >
            心绪商店
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCreate}
            className="px-4 py-2 text-xs font-serif-sc font-medium text-[#faf6ef] dark:text-[#19131d] bg-[#2a211d] dark:bg-[#f4c6d5] hover:bg-[#3b2f2a] dark:hover:bg-[#fad5e1] active:scale-[0.98] rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>记录此刻</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav className="md:hidden border-t border-[#e8dfd0] dark:border-[#242031] px-4 py-2 flex items-center gap-5 overflow-x-auto text-xs font-serif-sc text-[#6e6459] dark:text-[#b2a8bc]">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`whitespace-nowrap shrink-0 py-0.5 ${
              activeTab === item.id ? 'text-[#a34866] dark:text-[#f4c6d5] font-semibold' : ''
            }`}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={onOpenShop}
          className="whitespace-nowrap shrink-0 py-0.5"
        >
          心绪商店
        </button>
      </nav>
    </header>
  );
};
