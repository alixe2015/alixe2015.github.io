import React, { useState } from 'react';
import { PostcardEntry, SensoryDimension } from '../types';
import { 
  Calendar, 
  Flame, 
  HeartPulse, 
  HandMetal, 
  Wind, 
  Sparkles, 
  Share2, 
  Volume2, 
  ChevronRight, 
  Download,
  Filter
} from 'lucide-react';
import { EmotionRadarChart } from './EmotionRadarChart';

interface YearRetrospectiveProps {
  entries: PostcardEntry[];
  onSelectEntry: (entry: PostcardEntry) => void;
  onOpenListenRoom: (entry: PostcardEntry) => void;
}

export const YearRetrospective: React.FC<YearRetrospectiveProps> = ({
  entries,
  onSelectEntry,
  onOpenListenRoom,
}) => {
  const [timeFilter, setTimeFilter] = useState<'all' | 'mid-year' | 'year-end'>('all');
  const [reportSaved, setReportSaved] = useState(false);

  // Filter entries based on period
  const filteredEntries = entries.filter((e) => {
    if (timeFilter === 'mid-year') {
      const month = parseInt(e.date.split('-')[1], 10);
      return month <= 6;
    }
    if (timeFilter === 'year-end') {
      const month = parseInt(e.date.split('-')[1], 10);
      return month > 6;
    }
    return true;
  });

  // Calculate sensory distribution
  const sensoryCounts: Record<SensoryDimension, number> = {
    tactile: 0,
    breath: 0,
    scent: 0,
    unspoken: 0,
    adventure: 0,
  };

  let totalTemp = 0;
  filteredEntries.forEach((e) => {
    if (e.sensoryDimension) sensoryCounts[e.sensoryDimension]++;
    totalTemp += e.moodTemperature || 7;
  });

  const avgTemp = filteredEntries.length > 0 ? (totalTemp / filteredEntries.length).toFixed(1) : '7.2';
  const totalAudios = filteredEntries.filter((e) => e.audioUrl).length;
  const totalListens = filteredEntries.reduce((acc, curr) => acc + (curr.listenCount || 0), 0);

  const dimensionLabels: Record<SensoryDimension, { name: string; icon: typeof Flame; color: string }> = {
    tactile: { name: '触觉与温度', icon: HandMetal, color: 'text-amber-400' },
    breath: { name: '呼吸与心跳', icon: HeartPulse, color: 'text-rose-400' },
    scent: { name: '气味与氛围', icon: Wind, color: 'text-emerald-400' },
    unspoken: { name: '隐秘的情绪', icon: Sparkles, color: 'text-indigo-400' },
    adventure: { name: '关系中的冒险', icon: Flame, color: 'text-orange-400' },
  };

  // Mock monthly temperature wave points
  const months = ['4月', '5月', '6月', '7月', '8月', '9月', '10月'];
  const monthScores = [8.5, 6.2, 5.8, 5.0, 7.4, 6.8, 8.0];

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-fade-in pb-16">
      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#e3d9c8] dark:border-[#2c2738] pb-6">
        <div>
          <span className="text-xs font-mono-data text-[#a34866] dark:text-[#f2b8ca] tracking-wider uppercase">
            ANNUAL EMBODIED MEMOIR · 2026
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif-sc font-semibold text-[#241e18] dark:text-[#fbf4f6] mt-1">
            心情年鉴 · 具身心绪变化轨迹
          </h2>
          <p className="text-xs text-[#6e6459] dark:text-[#a89eb2] font-serif-sc mt-1">
            AI 生成了一万页严谨的报告，而这里珍藏着你肉身真实经历过的温度与颤动
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-[#f0e8da]/90 dark:bg-[#191624]/90 rounded-lg border border-[#dfd3bf] dark:border-[#322c42]">
          <button
            onClick={() => setTimeFilter('all')}
            className={`px-3 py-1.5 text-xs font-serif-sc rounded-md transition-colors whitespace-nowrap shrink-0 ${
              timeFilter === 'all'
                ? 'bg-white dark:bg-[#332944] text-[#241e18] dark:text-[#fce0e8] font-medium shadow-sm'
                : 'text-[#6e6459] dark:text-[#9c92a8] hover:text-[#241e18] dark:hover:text-[#ede8de]'
            }`}
          >
            整年全览
          </button>
          <button
            onClick={() => setTimeFilter('mid-year')}
            className={`px-3 py-1.5 text-xs font-serif-sc rounded-md transition-colors whitespace-nowrap shrink-0 ${
              timeFilter === 'mid-year'
                ? 'bg-white dark:bg-[#332944] text-[#241e18] dark:text-[#fce0e8] font-medium shadow-sm'
                : 'text-[#6e6459] dark:text-[#9c92a8] hover:text-[#241e18] dark:hover:text-[#ede8de]'
            }`}
          >
            年中回望 (1-6月)
          </button>
          <button
            onClick={() => setTimeFilter('year-end')}
            className={`px-3 py-1.5 text-xs font-serif-sc rounded-md transition-colors whitespace-nowrap shrink-0 ${
              timeFilter === 'year-end'
                ? 'bg-white dark:bg-[#332944] text-[#241e18] dark:text-[#fce0e8] font-medium shadow-sm'
                : 'text-[#6e6459] dark:text-[#9c92a8] hover:text-[#241e18] dark:hover:text-[#ede8de]'
            }`}
          >
            年末盘点 (7-12月)
          </button>
        </div>
      </div>

      {/* Hero Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 bg-[#fffcf7]/90 dark:bg-[#191624]/90 border border-[#e3d9c8] dark:border-[#2e293d] rounded-xl">
          <span className="text-xs font-serif-sc text-[#6e6459] dark:text-[#a89eb2] block mb-1">已留存具身切片</span>
          <div className="text-3xl font-mono-data font-semibold text-[#241e18] dark:text-[#fbf4f6] tabular-nums">
            {filteredEntries.length} <span className="text-sm font-serif-sc text-[#756b60] dark:text-[#9c92a8]">天</span>
          </div>
          <span className="text-[11px] font-serif-sc text-[#756b60] dark:text-[#9c92a8] mt-1 block">平均每周记录 3.2 次身体触感</span>
        </div>

        <div className="p-5 bg-[#fffcf7]/90 dark:bg-[#191624]/90 border border-[#e3d9c8] dark:border-[#2e293d] rounded-xl">
          <span className="text-xs font-serif-sc text-[#6e6459] dark:text-[#a89eb2] block mb-1">年度心绪平均温度</span>
          <div className="text-3xl font-mono-data font-semibold text-[#a34866] dark:text-[#f2b8ca] tabular-nums">
            {avgTemp}° <span className="text-sm font-serif-sc text-[#756b60] dark:text-[#9c92a8]">暖调</span>
          </div>
          <span className="text-[11px] font-serif-sc text-[#756b60] dark:text-[#9c92a8] mt-1 block">从春日的微涩到深秋的释然</span>
        </div>

        <div className="p-5 bg-[#fffcf7]/90 dark:bg-[#191624]/90 border border-[#e3d9c8] dark:border-[#2e293d] rounded-xl">
          <span className="text-xs font-serif-sc text-[#6e6459] dark:text-[#a89eb2] block mb-1">原声回响总时长</span>
          <div className="text-3xl font-mono-data font-semibold text-[#241e18] dark:text-[#fbf4f6] tabular-nums">
            105 <span className="text-sm font-serif-sc text-[#756b60] dark:text-[#9c92a8]">秒</span>
          </div>
          <span className="text-[11px] font-serif-sc text-[#756b60] dark:text-[#9c92a8] mt-1 block">录下真实呼吸、叹息与语调</span>
        </div>

        <div className="p-5 bg-[#fffcf7]/90 dark:bg-[#191624]/90 border border-[#e3d9c8] dark:border-[#2e293d] rounded-xl">
          <span className="text-xs font-serif-sc text-[#6e6459] dark:text-[#a89eb2] block mb-1">扫码倾听共鸣数</span>
          <div className="text-3xl font-mono-data font-semibold text-[#b85a79] dark:text-[#f5c7d5] tabular-nums">
            {totalListens} <span className="text-sm font-serif-sc text-[#756b60] dark:text-[#9c92a8]">次</span>
          </div>
          <span className="text-[11px] font-serif-sc text-[#756b60] dark:text-[#9c92a8] mt-1 block">在这个孤岛世界里的真实连结</span>
        </div>
      </div>

      {/* Interactive Annual Emotion Radar Chart */}
      <EmotionRadarChart
        entries={entries}
        onSelectKeyword={(keyword) => {
          const match = entries.find((e) =>
            `${e.moodTag} ${e.title} ${e.reflectionText}`.includes(keyword)
          );
          if (match) {
            onSelectEntry(match);
          }
        }}
      />

      {/* Mood Temperature Fluctuations Chart */}
      <div className="p-6 bg-[#fffcf7]/92 dark:bg-[#191624]/90 border border-[#e3d9c8] dark:border-[#2e293d] rounded-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-serif-sc font-medium text-[#241e18] dark:text-[#fbf4f6]">
              心绪温度波动曲线 · 情绪的有机波澜
            </h3>
            <p className="text-xs text-[#6e6459] dark:text-[#a89eb2] font-serif-sc">
              AI追求稳定的逻辑，而人类的生命力正在于时而低回、时而丰盈的心情起伏
            </p>
          </div>
          <span className="text-xs font-mono-data text-[#a34866] dark:text-[#f2b8ca]">2026 MOOD RHYTHM</span>
        </div>

        {/* Minimalist SVG Curve Line */}
        <div className="h-44 w-full pt-4">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 700 120" preserveAspectRatio="none">
            <line x1="0" y1="20" x2="700" y2="20" stroke="currentColor" className="text-[#e3d9c8] dark:text-[#2f2a3d]" strokeDasharray="3 3" />
            <line x1="0" y1="60" x2="700" y2="60" stroke="currentColor" className="text-[#e3d9c8] dark:text-[#2f2a3d]" strokeDasharray="3 3" />
            <line x1="0" y1="100" x2="700" y2="100" stroke="currentColor" className="text-[#e3d9c8] dark:text-[#2f2a3d]" strokeDasharray="3 3" />

            <defs>
              <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d47392" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#d47392" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            <path
              d="M 50,25 C 130,55 180,68 250,75 C 320,85 360,35 440,40 C 520,50 580,30 650,28"
              fill="none"
              stroke="#d47392"
              strokeWidth="2.5"
            />
            <path
              d="M 50,25 C 130,55 180,68 250,75 C 320,85 360,35 440,40 C 520,50 580,30 650,28 L 650,110 L 50,110 Z"
              fill="url(#moodGrad)"
            />

            {[
              { x: 50, y: 25, label: '4月 · 辞职决心 (8.5°)' },
              { x: 250, y: 75, label: '7月 · 海边深呼吸 (5.0°)' },
              { x: 440, y: 40, label: '8月 · 重获安宁 (7.4°)' },
              { x: 650, y: 28, label: '10月 · 陶杯之温 (8.0°)' },
            ].map((pt, i) => (
              <g key={i}>
                <circle cx={pt.x} cy={pt.y} r="4.5" fill="#fffcf7" stroke="#b85a79" strokeWidth="2" />
                <text
                  x={pt.x}
                  y={pt.y - 10}
                  textAnchor="middle"
                  fill="currentColor"
                  className="text-[#5e5449] dark:text-[#d8cedf]"
                  fontSize="10"
                  fontFamily="Space Mono"
                >
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="flex items-center justify-between text-[11px] font-serif-sc text-[#756b60] dark:text-[#a89eb2] pt-2 border-t border-[#e8dfd0] dark:border-[#2c2738]">
          <span>初春：直面未知与内心的试探</span>
          <span>盛夏：在冰冷海水中重拾具身感知</span>
          <span>深秋：在粗陶杯与落叶脉络中体会踏实与安宁</span>
        </div>
      </div>

      {/* Sensory Radar Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-[#fffcf7]/92 dark:bg-[#191624]/90 border border-[#e3d9c8] dark:border-[#2e293d] rounded-xl space-y-4">
          <h3 className="text-base font-serif-sc font-medium text-[#241e18] dark:text-[#fbf4f6]">
            五大具身感知觉醒度
          </h3>
          <p className="text-xs text-[#6e6459] dark:text-[#a89eb2] font-serif-sc">
            你在哪些感官维度上找回了被数字世界钝化的知觉？
          </p>

          <div className="space-y-3 pt-2">
            {(Object.keys(dimensionLabels) as SensoryDimension[]).map((dimKey) => {
              const info = dimensionLabels[dimKey];
              const count = sensoryCounts[dimKey];
              const percentage = Math.min(100, Math.max(15, (count / (filteredEntries.length || 1)) * 100));

              return (
                <div key={dimKey} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-serif-sc">
                    <span className="text-[#3d342c] dark:text-[#e5dce0] flex items-center gap-1.5">
                      <info.icon className={`w-3.5 h-3.5 ${info.color}`} />
                      {info.name}
                    </span>
                    <span className="font-mono-data text-[#756b60] dark:text-[#a89eb2]">{count} 次记录</span>
                  </div>
                  <div className="h-2 w-full bg-[#ede4d6] dark:bg-[#242033] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#b85a79] dark:bg-[#f2b8ca] transition-all duration-500 rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Embodied Philosophy Reflection Note */}
        <div className="p-6 bg-[#fffcf7]/92 dark:bg-[#191624]/90 border border-[#e3d9c8] dark:border-[#2e293d] rounded-xl flex flex-col justify-between space-y-4">
          <div>
            <span className="text-xs font-serif-sc text-[#a34866] dark:text-[#f2b8ca] tracking-wider uppercase block mb-1">
              年度心语 · 具身之重
            </span>
            <h3 className="text-lg font-serif-sc font-semibold text-[#241e18] dark:text-[#fbf4f6] leading-relaxed">
              “机器计算概率，而人类承担后果；算法模拟共情，而你用肉身经历岁月。”
            </h3>
            <p className="text-xs text-[#5e5449] dark:text-[#b2a8bc] font-serif-sc mt-3 leading-relaxed">
              这一年来，当你放下无休止的信息流与AI对话框，走入雨中握紧热茶，或是踩进冰冷的潮汐，那些瞬间并不是无意义的空白——它们是你作为鲜活人类，最不可替代的证明。
            </p>
          </div>

          <div className="pt-4 border-t border-[#e8dfd0] dark:border-[#2c2738] flex items-center justify-between">
            <span className="text-xs font-mono-data text-[#756b60] dark:text-[#9c92a8]">
              {reportSaved ? '已生成年度心绪报告 ✓' : '2026 年度年鉴'}
            </span>
            <button
              type="button"
              onClick={() => {
                setReportSaved(true);
                setTimeout(() => setReportSaved(false), 3000);
              }}
              className="px-3.5 py-1.5 bg-[#f3ece0] dark:bg-[#262135] hover:bg-[#eae0cf] dark:hover:bg-[#322b45] border border-[#dcd0bc] dark:border-[#3e3654] rounded-lg text-xs font-serif-sc text-[#241e18] dark:text-[#fce0e8] transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{reportSaved ? '报告已就绪' : '保存心绪报告'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid of All Postcards in this Period */}
      <div className="space-y-4">
        <h3 className="text-lg font-serif-sc font-medium text-[#241e18] dark:text-[#fbf4f6]">
          切片长廊 · 点击查看明信片或倾听原声
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {filteredEntries.map((entry) => (
            <div
              key={entry.id}
              onClick={() => onSelectEntry(entry)}
              className="group bg-[#fffcf7]/95 dark:bg-[#191624]/92 border border-[#e3d9c8] dark:border-[#2e293d] hover:border-[#b85a79] dark:hover:border-[#f2b8ca] rounded-xl overflow-hidden cursor-pointer transition-all hover:shadow-xl flex flex-col"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#e8dfd0] dark:bg-black/40">
                <img
                  src={entry.imageUrl}
                  alt={entry.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute top-2 right-2 px-2 py-0.5 bg-black/60 backdrop-blur-sm rounded text-[10px] font-mono-data text-[#ecd4a4]">
                  {entry.date}
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[11px] font-serif-sc text-[#a34866] dark:text-[#f2b8ca] block mb-0.5">
                    {entry.moodTag} · {entry.location}
                  </span>
                  <h4 className="text-sm font-serif-sc font-semibold text-[#241e18] dark:text-[#fbf4f6] group-hover:text-[#a34866] dark:group-hover:text-[#f5c7d5] transition-colors">
                    {entry.title}
                  </h4>
                  <p className="text-xs text-[#6e6459] dark:text-[#a89eb2] font-serif-sc mt-1.5 line-clamp-2 leading-relaxed">
                    “{entry.reflectionText}”
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#e8dfd0] dark:border-[#2c2738] flex items-center justify-between text-xs">
                  <span className="text-[11px] font-mono-data text-[#756b60] dark:text-[#9c92a8] flex items-center gap-1">
                    <Volume2 className="w-3 h-3 text-[#a34866] dark:text-[#f2b8ca]" />
                    {entry.audioDuration}s 原声
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenListenRoom(entry);
                    }}
                    className="text-[11px] font-serif-sc text-[#a34866] dark:text-[#f2b8ca] hover:underline flex items-center gap-1"
                  >
                    <span>倾听</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
