import { useCallback, useState } from 'react';
import { arrayMove } from '@dnd-kit/sortable';
import {
  Compass,
  CalendarDays,
  ChevronDown,
  Sparkles,
  PlusCircle,
  Map as MapIcon,
  Award,
} from 'lucide-react';
import { FOLIAGE_SPOTS, ILLUMINATION_EVENTS, TRAVEL_PROJECTS } from './data/foliageAndEvents';
import { ROUTE_PRESETS } from './data/routePresets';
import type { DayEnrichedDetail, DayPlan, RoutePreset } from './types/travel';
import { GreaterTokyoMap } from './components/GreaterTokyoMap';
import { FoliageAndEventsPanel } from './components/FoliageAndEventsPanel';
import { RoutePresetHeader, ItineraryTimeline } from './components/ItineraryBuilder';
import { DayDetailDrawer } from './components/DayDetailDrawer';

export function App() {
  const [showProjectMenu, setShowProjectMenu] = useState(false);

  // 五組路線 + AI 客製化路線狀態管理
  const [presets, setPresets] = useState<RoutePreset[]>(ROUTE_PRESETS);
  const [activePresetId, setActivePresetId] = useState<string>(ROUTE_PRESETS[0].id);
  const [days, setDays] = useState<DayPlan[]>(() =>
    ROUTE_PRESETS[0].days.map((d) => ({ ...d }))
  );

  // 地圖聯動狀態
  const [focusedCoords, setFocusedCoords] = useState<[number, number] | null>(null);
  const [focusedZoom, setFocusedZoom] = useState<number>(11);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(0);

  // 一鍵細化抽屜狀態
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'single' | 'dossier'>('single');
  const [activeDetailDayIndex, setActiveDetailDayIndex] = useState(0);

  const handleSelectPreset = useCallback(
    (presetId: string) => {
      const found = presets.find((p) => p.id === presetId);
      if (!found) return;
      setActivePresetId(presetId);
      setDays(found.days.map((d) => ({ ...d })));
      setSelectedDayIndex(0);
      setFocusedCoords([35.62, 139.35]);
      setFocusedZoom(8);
    },
    [presets]
  );

  const handleApplyCustomRoute = useCallback((newPreset: RoutePreset) => {
    setPresets((prev) => {
      const withoutOldAi = prev.filter((p) => p.code !== 'AI CUSTOM');
      return [newPreset, ...withoutOldAi];
    });
    setActivePresetId(newPreset.id);
    setDays(newPreset.days.map((d) => ({ ...d })));
    setSelectedDayIndex(0);
    setFocusedCoords(newPreset.days[0]?.coords ?? [35.62, 139.35]);
    setFocusedZoom(8);
  }, []);

  const handleResetPreset = useCallback(() => {
    handleSelectPreset(activePresetId);
  }, [activePresetId, handleSelectPreset]);

  const handleReorderDays = useCallback((oldIndex: number, newIndex: number) => {
    setDays((prev) => arrayMove(prev, oldIndex, newIndex));
    setSelectedDayIndex(newIndex);
  }, []);

  const handleSelectDay = useCallback(
    (index: number) => {
      setSelectedDayIndex(index);
      const target = days[index];
      if (target) {
        setFocusedCoords(target.coords);
        setFocusedZoom(11);
      }
    },
    [days]
  );

  const handleFocusMap = useCallback((coords: [number, number], zoom = 12) => {
    setFocusedCoords(coords);
    setFocusedZoom(zoom);
  }, []);

  const handleOpenDayDetail = useCallback((index: number) => {
    setActiveDetailDayIndex(index);
    setDrawerMode('single');
    setDrawerOpen(true);
  }, []);

  const handleOpenFullDossier = useCallback(() => {
    setDrawerMode('dossier');
    setDrawerOpen(true);
  }, []);

  const handleUpdateDayDetail = useCallback((index: number, detail: DayEnrichedDetail) => {
    setDays((prev) =>
      prev.map((d, idx) => (idx === index ? { ...d, enrichedDetail: detail } : d))
    );
  }, []);

  return (
    <div className="min-h-screen bg-[#08080a] text-[#f4efe6] relative">
      {/* 背景奢華微光暈 */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-48 left-1/4 w-[620px] h-[620px] rounded-full bg-[#d4af37]/[0.05] blur-[140px]" />
        <div className="absolute top-1/3 -right-32 w-[500px] h-[500px] rounded-full bg-[#d9483b]/[0.04] blur-[140px]" />
      </div>

      {/* 頂部導航列（旅遊專案平台架構） */}
      <header className="sticky top-0 z-[500] bg-[#09090c]/85 backdrop-blur-xl border-b border-[#d4af37]/20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#f6e2a1] via-[#d4af37] to-[#9b721e] flex items-center justify-center shadow-md shadow-[#d4af37]/25">
                <Compass className="w-4 h-4 text-[#111]" />
              </div>
              <div>
                <div className="font-editorial text-lg font-bold tracking-wider text-gold-foil leading-none">
                  AURELIA VOYAGE
                </div>
                <div className="text-[9px] tracking-[0.22em] text-[#9f9789] uppercase mt-0.5">
                  Curated Travel Atlas
                </div>
              </div>
            </div>

            {/* 專案切換器 */}
            <div className="relative hidden md:block">
              <button
                onClick={() => setShowProjectMenu(!showProjectMenu)}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#14141a] border border-[#d4af37]/30 hover:border-[#d4af37]/60 text-xs text-[#f3ead9] transition-all cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>2027.11 日本東京．紅葉與聖誕</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#d4af37]" />
              </button>

              {showProjectMenu && (
                <div className="absolute left-0 mt-2 w-80 rounded-2xl luxury-card p-2 shadow-2xl z-50">
                  <div className="px-3 py-1.5 text-[10px] tracking-widest uppercase text-[#9f9789]">
                    旅遊專案資料庫
                  </div>
                  {TRAVEL_PROJECTS.map((proj) => (
                    <button
                      key={proj.id}
                      onClick={() => setShowProjectMenu(false)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-start justify-between gap-2 ${
                        proj.status === 'active'
                          ? 'bg-[#d4af37]/15 border border-[#d4af37]/35'
                          : 'opacity-60 hover:opacity-90'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#fbf6ec]">{proj.title}</div>
                        <div className="text-[10px] text-[#a9a192] mt-0.5">{proj.dateRange}</div>
                      </div>
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full ${
                          proj.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-white/10 text-[#b7afa0]'
                        }`}
                      >
                        {proj.status === 'active' ? '使用中' : '即將推出'}
                      </span>
                    </button>
                  ))}
                  <div className="mt-1 pt-1 border-t border-white/10 px-3 py-2 flex items-center gap-1.5 text-[11px] text-[#d4af37]">
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>模組化架構已就緒，可隨時擴充新目的地</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#121217] border border-[#d4af37]/20 text-xs text-[#e6dfd1]">
              <CalendarDays className="w-3.5 h-3.5 text-[#d4af37]" />
              <span className="font-mono">2027.11.21 (日) — 11.30 (二)</span>
            </div>
            <button
              onClick={handleOpenFullDossier}
              className="btn-gold-foil flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>十日細化手冊</span>
            </button>
          </div>
        </div>
      </header>

      {/* 主內容容器 */}
      <main className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* 雜誌感 Hero 標題區 */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#d4af37]/15">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4af37]/10 border border-[#d4af37]/30 text-[11px] tracking-[0.18em] uppercase text-[#f6e2a1]">
              <Award className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Edition 01 · Greater Tokyo & Mt. Fuji</span>
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.12] text-gold-foil">
              東京秋楓與聖誕序曲
            </h1>
            <p className="text-sm sm:text-base text-[#cfc6b6] leading-relaxed">
              專為 <strong className="text-[#f6e2a1]">2027 年 11 月 21 日（星期日）</strong>
              出發打造的十日奢華行旅規劃器。整合大關東 18 大紅葉熱門排名、12 大點燈與聖誕造景時程、
              河口湖連泊兩晚策展路線，並支援任意拖曳調整順序與一鍵深度細化。
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="luxury-card rounded-xl px-4 py-3 text-center">
              <div className="font-editorial text-2xl font-bold text-gold-foil">18</div>
              <div className="text-[11px] text-[#a9a192] mt-0.5">關東紅葉名所排名</div>
            </div>
            <div className="luxury-card rounded-xl px-4 py-3 text-center">
              <div className="font-editorial text-2xl font-bold text-gold-foil">12</div>
              <div className="text-[11px] text-[#a9a192] mt-0.5">點燈與聖誕造景</div>
            </div>
            <div className="luxury-card rounded-xl px-4 py-3 text-center">
              <div className="font-editorial text-2xl font-bold text-gold-foil">5 × 10</div>
              <div className="text-[11px] text-[#a9a192] mt-0.5">五組十日策展路徑</div>
            </div>
          </div>
        </section>

        {/* 上方：五組奢華策展路徑・任意拖曳調換順序 + AI 重新生成新路徑 */}
        <RoutePresetHeader
          presets={presets}
          activePresetId={activePresetId}
          days={days}
          onSelectPreset={handleSelectPreset}
          onResetPreset={handleResetPreset}
          onOpenFullDossier={handleOpenFullDossier}
          onApplyCustomRoute={handleApplyCustomRoute}
        />

        {/* 中間核心雙欄區：左側互動地圖 + 右側 Day 1 ~ Day 10 直接對照 */}
        <section id="map-itinerary-section" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapIcon className="w-4 h-4 text-[#d4af37]" />
              <h2 className="font-editorial text-xl lg:text-2xl font-semibold text-[#fbf6ec]">
                大關東互動地圖 × 十日行程即時對照
              </h2>
            </div>
            <span className="text-xs text-[#9f9789] hidden sm:inline">
              點擊右側 Day 1–10 或拖曳調換順序，左側地圖航線與標記即時連動
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 lg:sticky lg:top-20">
              <GreaterTokyoMap
                foliageSpots={FOLIAGE_SPOTS}
                illuminationEvents={ILLUMINATION_EVENTS}
                itineraryDays={days}
                focusedCoords={focusedCoords}
                focusedZoom={focusedZoom}
                selectedDayIndex={selectedDayIndex}
                onSelectDay={handleSelectDay}
              />
            </div>

            <div className="lg:col-span-5">
              <ItineraryTimeline
                activePreset={presets.find((p) => p.id === activePresetId) ?? presets[0]}
                days={days}
                selectedDayIndex={selectedDayIndex}
                onReorderDays={handleReorderDays}
                onSelectDay={handleSelectDay}
                onOpenDayDetail={handleOpenDayDetail}
              />
            </div>
          </div>
        </section>

        <div className="gold-divider" />

        {/* 下方：紅葉熱門排名 (18) & 點燈與聖誕造景 (12) */}
        <FoliageAndEventsPanel
          foliageSpots={FOLIAGE_SPOTS}
          illuminationEvents={ILLUMINATION_EVENTS}
          onFocusMap={(coords, zoom) => {
            handleFocusMap(coords, zoom);
            document.getElementById('map-itinerary-section')?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          }}
        />
      </main>

      {/* 頁尾 */}
      <footer className="mt-16 border-t border-[#d4af37]/15 py-8 text-center text-xs text-[#8f887b]">
        <div className="font-editorial text-base text-gold-subtle mb-1">AURELIA VOYAGE</div>
        <p>2027.11 日本東京．紅葉與聖誕序曲 · 未來旅遊專案模組化平台</p>
      </footer>

      {/* 一鍵細化日程・飲食・購物抽屜 */}
      <DayDetailDrawer
        isOpen={drawerOpen}
        mode={drawerMode}
        days={days}
        activeDayIndex={activeDetailDayIndex}
        onClose={() => setDrawerOpen(false)}
        onChangeDay={setActiveDetailDayIndex}
        onUpdateDayDetail={handleUpdateDayDetail}
      />
    </div>
  );
}

export default App;
