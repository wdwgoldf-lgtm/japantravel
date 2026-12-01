import React, { useMemo, useState } from 'react';
import { Flame, MapPin, Moon, Sparkles, Calendar, Car, TrainFront } from 'lucide-react';
import type { FoliageSpot, IlluminationEvent } from '../types/travel';

interface FoliageAndEventsPanelProps {
  foliageSpots: FoliageSpot[];
  illuminationEvents: IlluminationEvent[];
  onFocusMap: (coords: [number, number], zoom?: number) => void;
}

export const FoliageAndEventsPanel: React.FC<FoliageAndEventsPanelProps> = ({
  foliageSpots,
  illuminationEvents,
  onFocusMap,
}) => {
  const [activeTab, setActiveTab] = useState<'foliage' | 'events'>('foliage');
  const [onlyLateNovPeak, setOnlyLateNovPeak] = useState(false);
  const [onlyNightLightUp, setOnlyNightLightUp] = useState(false);

  const filteredFoliage = useMemo(() => {
    return foliageSpots.filter((spot) => {
      if (onlyLateNovPeak && spot.lateNovScore < 85) return false;
      if (onlyNightLightUp && !spot.nightIllumination?.available) return false;
      return true;
    });
  }, [foliageSpots, onlyLateNovPeak, onlyNightLightUp]);

  return (
    <section className="luxury-card rounded-2xl p-5 lg:p-6 flex flex-col">
      {/* 頁籤切換 */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#d4af37]/15">
        <div className="flex items-center gap-2 bg-[#0c0c10] p-1 rounded-xl border border-[#d4af37]/20">
          <button
            onClick={() => setActiveTab('foliage')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'foliage'
                ? 'bg-gradient-to-r from-[#c69a3b] to-[#f1d78a] text-[#111] shadow'
                : 'text-[#bfb7a8] hover:text-[#f6e2a1]'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>紅葉熱門排名 ({foliageSpots.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('events')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'events'
                ? 'bg-gradient-to-r from-[#c69a3b] to-[#f1d78a] text-[#111] shadow'
                : 'text-[#bfb7a8] hover:text-[#f6e2a1]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>點燈 & 聖誕造景 ({illuminationEvents.length})</span>
          </button>
        </div>
      </div>

      {/* 篩選列 */}
      {activeTab === 'foliage' && (
        <div className="flex flex-wrap items-center gap-2 py-3 text-xs">
          <button
            onClick={() => setOnlyLateNovPeak(!onlyLateNovPeak)}
            className={`px-3 py-1 rounded-full border transition-all cursor-pointer ${
              onlyLateNovPeak
                ? 'bg-[#d9483b]/20 border-[#d9483b]/60 text-[#ffb4a9]'
                : 'bg-[#121217] border-[#d4af37]/20 text-[#b7afa0] hover:border-[#d4af37]/50'
            }`}
          >
            僅看 11/21–11/30 盛期
          </button>
          <button
            onClick={() => setOnlyNightLightUp(!onlyNightLightUp)}
            className={`flex items-center gap-1 px-3 py-1 rounded-full border transition-all cursor-pointer ${
              onlyNightLightUp
                ? 'bg-[#d4af37]/20 border-[#d4af37]/60 text-[#f6e2a1]'
                : 'bg-[#121217] border-[#d4af37]/20 text-[#b7afa0] hover:border-[#d4af37]/50'
            }`}
          >
            <Moon className="w-3 h-3" />
            <span>有夜楓點燈</span>
          </button>
        </div>
      )}

      {/* 列表內容（下方全寬多欄排版） */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
        {activeTab === 'foliage' ? (
          filteredFoliage.map((spot) => (
            <div
              key={spot.id}
              onClick={() => onFocusMap(spot.coords, 12)}
              className="group p-3.5 rounded-xl bg-[#111116]/90 border border-[#d4af37]/15 hover:border-[#d4af37]/50 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                      spot.rank <= 3
                        ? 'bg-gradient-to-br from-[#f6e2a1] to-[#b98929] text-[#111] shadow-md shadow-[#d4af37]/20'
                        : 'bg-[#1b1b22] text-[#e5c97b] border border-[#d4af37]/30'
                    }`}
                  >
                    #{spot.rank}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-editorial text-base font-semibold text-[#fbf6ec] group-hover:text-[#f6e2a1] transition-colors">
                        {spot.name}
                      </h4>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#d9483b]/15 text-[#ffb4a9] border border-[#d9483b]/30">
                        {spot.lateNovStatus}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#9f9789] mt-0.5">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#d4af37]" />
                        {spot.region}
                      </span>
                      <span>·</span>
                      <span className="text-[#d4af37]/90">最佳：{spot.peakPeriod}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[10px] text-[#9f9789]">11月底契合度</div>
                  <div className="font-mono text-xs font-semibold text-[#f6e2a1]">
                    {spot.lateNovScore}%
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#c5bdb0] leading-relaxed mt-2.5 line-clamp-2">
                {spot.description}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-white/5 text-[11px]">
                <div className="flex items-center gap-2">
                  {spot.nightIllumination?.available && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#d4af37]/12 text-[#f6e2a1] border border-[#d4af37]/25">
                      <Moon className="w-3 h-3" />
                      夜楓 {spot.nightIllumination.hours}
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-[#a8a093]">
                  {spot.carRecommended ? (
                    <>
                      <Car className="w-3 h-3 text-[#e5c97b]" /> 建議自駕
                    </>
                  ) : (
                    <>
                      <TrainFront className="w-3 h-3 text-emerald-400" /> 大眾運輸直達
                    </>
                  )}
                </span>
              </div>
            </div>
          ))
        ) : (
          illuminationEvents.map((ev) => (
            <div
              key={ev.id}
              onClick={() => onFocusMap(ev.coords, 13)}
              className="group p-3.5 rounded-xl bg-[#111116]/90 border border-[#d4af37]/15 hover:border-[#d4af37]/50 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#d4af37]/18 text-[#f6e2a1] border border-[#d4af37]/35 font-medium">
                      ✦ {ev.type}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full ${
                        ev.isActiveInLateNov
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-zinc-700/40 text-zinc-300 border border-zinc-600/40'
                      }`}
                    >
                      {ev.isActiveInLateNov ? '11/21–30 亮燈中' : '12 月初陸續登場'}
                    </span>
                  </div>
                  <h4 className="font-editorial text-base font-semibold text-[#fbf6ec] group-hover:text-[#f6e2a1] mt-1.5">
                    {ev.name}
                  </h4>
                </div>
                <span className="text-[11px] text-[#9f9789] shrink-0">{ev.region}</span>
              </div>

              <div className="mt-2 space-y-1 text-xs text-[#d6cfc2] bg-[#0a0a0e] p-2.5 rounded-lg border border-white/5">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
                  <span>
                    <strong className="text-[#e5c97b]">期間：</strong>
                    {ev.period} · {ev.hours}
                  </span>
                </div>
                <p className="text-[11px] text-[#b4ac9e] leading-relaxed pl-5">
                  {ev.ceremonyNote}
                </p>
              </div>

              <p className="text-xs text-[#c5bdb0] mt-2 leading-relaxed">{ev.highlight}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
