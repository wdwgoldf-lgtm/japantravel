import React, { useState } from 'react';
import {
  X,
  Clock,
  Utensils,
  ShoppingBag,
  Camera,
  ThermometerSnowflake,
  BedDouble,
  Car,
  TrainFront,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Wand2,
  Loader2,
  Check,
} from 'lucide-react';
import type { DayEnrichedDetail, DayPlan } from '../types/travel';
import { computeDayMeta } from '../utils/itineraryLogic';
import { enrichDayWithGemini } from '../services/geminiService';

interface DayDetailDrawerProps {
  isOpen: boolean;
  mode: 'single' | 'dossier';
  days: DayPlan[];
  activeDayIndex: number;
  onClose: () => void;
  onChangeDay: (index: number) => void;
  onUpdateDayDetail: (index: number, detail: DayEnrichedDetail) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  sightseeing: 'bg-[#d4af37]/18 text-[#f6e2a1] border-[#d4af37]/35',
  dining: 'bg-rose-500/15 text-rose-200 border-rose-400/35',
  shopping: 'bg-purple-500/15 text-purple-200 border-purple-400/35',
  transport: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
  hotel: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35',
};

const CATEGORY_LABELS: Record<string, string> = {
  sightseeing: '景緻散策',
  dining: '旬味饗宴',
  shopping: '精品購物',
  transport: '移動交通',
  hotel: '奢華下榻',
};

export const DayDetailDrawer: React.FC<DayDetailDrawerProps> = ({
  isOpen,
  mode,
  days,
  activeDayIndex,
  onClose,
  onChangeDay,
  onUpdateDayDetail,
}) => {
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [apiKey, setApiKey] = useState(
    () => (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) ?? ''
  );
  const [customPreference, setCustomPreference] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccess, setAiSuccess] = useState(false);

  if (!isOpen) return null;

  const currentDay = days[activeDayIndex] ?? days[0];
  const meta = computeDayMeta(days, activeDayIndex);

  const handleAiEnrich = async () => {
    if (!apiKey.trim()) {
      setAiError('請輸入您的 Gemini API Key，即可即時依個人偏好重新策展當日行程。');
      return;
    }

    setIsGenerating(true);
    setAiError(null);
    setAiSuccess(false);

    try {
      const prevRegion = activeDayIndex > 0 ? days[activeDayIndex - 1].region : undefined;
      const nextRegion =
        activeDayIndex < days.length - 1 ? days[activeDayIndex + 1].region : undefined;

      const updated = await enrichDayWithGemini(
        currentDay,
        {
          dayIndex: activeDayIndex,
          dateLabel: meta.fullDateStr,
          transportSummary: `${meta.transportLabel}${
            meta.pickupOrDropoffNote ? `（${meta.pickupOrDropoffNote}）` : ''
          }`,
          previousRegion: prevRegion,
          nextRegion: nextRegion,
          customPreference: customPreference.trim() || undefined,
        },
        apiKey.trim()
      );

      onUpdateDayDetail(activeDayIndex, updated);
      setAiSuccess(true);
      setShowAiPanel(false);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'AI 細化時發生錯誤，請檢查 API Key 或網路狀態。'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const renderSingleDayContent = (day: DayPlan, idx: number) => {
    const dayMeta = computeDayMeta(days, idx);
    const d = day.enrichedDetail;

    return (
      <div className="space-y-6">
        {/* 序言卡片 */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#1b1812] to-[#0f0f14] border border-[#d4af37]/30">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#d4af37] to-[#f1d78a] text-[#111] font-mono text-xs font-bold">
                DAY {dayMeta.dayNumber}
              </span>
              <span className="font-mono text-xs text-[#f6e2a1]">{dayMeta.fullDateStr}</span>
              <span className="text-xs text-[#b7afa0]">· {day.region}</span>
            </div>
            {d.generatedBy === 'gemini' && (
              <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/40 text-purple-200 text-[10px]">
                ✨ Gemini AI 客製化細化
              </span>
            )}
          </div>

          <h3 className="font-editorial text-2xl font-semibold text-gold-foil leading-snug">
            {day.title}
          </h3>
          <p className="text-sm text-[#e0d8c8] leading-relaxed mt-2">{d.vibeSummary}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/10 text-xs">
            <div className="flex items-start gap-2">
              {dayMeta.transportMode === 'rental_car' ? (
                <Car className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              ) : (
                <TrainFront className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-[#9f9789]">交通建議</div>
                <div className="text-[#f3ead9] font-medium">{dayMeta.transportLabel}</div>
                {dayMeta.pickupOrDropoffNote && (
                  <div className="text-[#f6e2a1] mt-0.5">{dayMeta.pickupOrDropoffNote}</div>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2">
              <BedDouble className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
              <div>
                <div className="text-[#9f9789]">建議下榻</div>
                <div className="text-[#f3ead9] font-medium">{day.accommodation.area}</div>
                <div className="text-[#b7afa0] mt-0.5">{day.accommodation.hotelSuggestion}</div>
              </div>
            </div>
          </div>
        </div>

        {/* 分時段詳細日程 */}
        <div>
          <h4 className="flex items-center gap-2 font-editorial text-lg font-semibold text-[#f6e2a1] mb-3">
            <Clock className="w-4 h-4 text-[#d4af37]" />
            <span>分時段奢華日程表</span>
          </h4>
          <div className="space-y-3 relative before:absolute before:left-[23px] before:top-4 before:bottom-4 before:w-px before:bg-[#d4af37]/25">
            {d.timeline.map((item, i) => (
              <div
                key={i}
                className="relative pl-12 pr-4 py-3.5 rounded-xl bg-[#121218] border border-white/8 hover:border-[#d4af37]/35 transition-all"
              >
                <span className="absolute left-3.5 top-4 w-4 h-4 rounded-full bg-[#121218] border-2 border-[#d4af37]" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#f6e2a1]">{item.time}</span>
                    <span className="font-semibold text-sm text-[#fbf6ec]">{item.title}</span>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border ${
                      CATEGORY_COLORS[item.category] ?? CATEGORY_COLORS.sightseeing
                    }`}
                  >
                    {CATEGORY_LABELS[item.category] ?? '行程'}
                  </span>
                </div>
                <div className="text-[11px] text-[#9f9789] mt-0.5">📍 {item.location}</div>
                <p className="text-xs text-[#cfc6b6] leading-relaxed mt-2">{item.description}</p>
                {item.insiderTip && (
                  <div className="mt-2 px-3 py-1.5 rounded-lg bg-[#d4af37]/10 border border-[#d4af37]/20 text-[11px] text-[#f5dfa0]">
                    ✦ 禮賓私房提示：{item.insiderTip}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 飲食體驗推薦 */}
        <div>
          <h4 className="flex items-center gap-2 font-editorial text-lg font-semibold text-[#f6e2a1] mb-3">
            <Utensils className="w-4 h-4 text-[#d4af37]" />
            <span>嚴選旬味與餐飲體驗</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {d.dining.map((rest, i) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-[#121218] border border-[#d4af37]/18 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-200 border border-rose-400/30">
                    {rest.mealTime}
                  </span>
                  <span className="font-mono text-[11px] text-[#e5c97b]">{rest.priceRange}</span>
                </div>
                <div className="font-editorial text-base font-semibold text-[#fbf6ec]">
                  {rest.name}
                </div>
                <div className="text-[11px] text-[#a9a192]">{rest.cuisine}</div>
                <p className="text-xs text-[#d6cfc2] pt-1">
                  <strong className="text-[#f6e2a1]">招牌必點：</strong>
                  {rest.signature}
                </p>
                <p className="text-[11px] text-[#9f9789]">💡 {rest.reservationTip}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 購物與伴手禮 */}
        <div>
          <h4 className="flex items-center gap-2 font-editorial text-lg font-semibold text-[#f6e2a1] mb-3">
            <ShoppingBag className="w-4 h-4 text-[#d4af37]" />
            <span>精選購物與限定伴手禮</span>
          </h4>
          <div className="space-y-3">
            {d.shopping.map((shop, i) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-[#121218] border border-[#d4af37]/18 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-sm text-[#fbf6ec]">{shop.spot}</div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/15 text-purple-200 border border-purple-400/30">
                    {shop.category}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {shop.mustBuy.map((item, j) => (
                    <span
                      key={j}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-[#e6dfd1]"
                    >
                      ✦ {item}
                    </span>
                  ))}
                </div>
                <div className="text-[11px] text-[#a9a192]">🛍️ {shop.taxFreeNote}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 攝影機位與天候提醒 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-4 rounded-xl bg-[#111116] border border-[#d4af37]/20">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f6e2a1] mb-1">
              <Camera className="w-4 h-4 text-[#d4af37]" />
              <span>黃金攝影機位</span>
            </div>
            <p className="text-xs text-[#cfc6b6] leading-relaxed">{d.photographySpot}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#111116] border border-[#d4af37]/20">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f6e2a1] mb-1">
              <ThermometerSnowflake className="w-4 h-4 text-sky-300" />
              <span>11 月下旬穿搭與自駕貼士</span>
            </div>
            <p className="text-xs text-[#cfc6b6] leading-relaxed">{d.packingOrWeatherTip}</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[1000] flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="relative w-full max-w-3xl h-full bg-[#0a0a0e] border-l border-[#d4af37]/30 shadow-2xl flex flex-col">
        {/* 頂部控制列 */}
        <div className="px-6 py-4 border-b border-[#d4af37]/20 bg-[#0e0e13] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#d4af37]" />
            <div>
              <h2 className="font-editorial text-xl font-semibold text-gold-foil">
                {mode === 'dossier' ? '十日確定行程・完整奢華手冊' : '單日深度細化策展'}
              </h2>
              <p className="text-[11px] text-[#9f9789]">
                {mode === 'dossier'
                  ? '2027/11/21 (日) — 11/30 (二) 全十日日程、餐飲與購物指南'
                  : `目前檢視：DAY ${meta.dayNumber} · ${meta.fullDateStr}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === 'single' && (
              <>
                <button
                  disabled={activeDayIndex === 0}
                  onClick={() => onChangeDay(activeDayIndex - 1)}
                  className="p-2 rounded-lg bg-[#16161d] border border-[#d4af37]/25 text-[#e5c97b] disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={activeDayIndex === days.length - 1}
                  onClick={() => onChangeDay(activeDayIndex + 1)}
                  className="p-2 rounded-lg bg-[#16161d] border border-[#d4af37]/25 text-[#e5c97b] disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-[#16161d] border border-[#d4af37]/25 text-[#cfc6b6] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 單日模式下的 Gemini AI 客製化再細化工具條 */}
        {mode === 'single' && (
          <div className="px-6 py-3 bg-[#111117] border-b border-white/8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#cfc6b6]">
                想依照特定飲食偏好（如不吃牛、想找米其林、親子/攝影需求）客製當天細節？
              </div>
              <button
                onClick={() => setShowAiPanel(!showAiPanel)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/40 text-xs text-[#f6e2a1] hover:bg-[#d4af37]/25 transition-all cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>{showAiPanel ? '收合 AI 客製面板' : '以 Gemini AI 重新客製細化'}</span>
              </button>
            </div>

            {aiSuccess && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-300">
                <Check className="w-3.5 h-3.5" />
                <span>已透過 Gemini AI 完成當日行程深度客製化！</span>
              </div>
            )}

            {showAiPanel && (
              <div className="mt-3 p-4 rounded-xl bg-[#0a0a0e] border border-[#d4af37]/30 space-y-3">
                <div>
                  <label className="block text-[11px] text-[#e5c97b] mb-1">
                    個人偏好 / 渴望體驗（選填）
                  </label>
                  <input
                    type="text"
                    value={customPreference}
                    onChange={(e) => setCustomPreference(e.target.value)}
                    placeholder="例如：想安排表參道精品香水巡禮、晚餐想吃頂級壽司、希望早上 7 點就出門拍照..."
                    className="w-full px-3 py-2 rounded-lg bg-[#14141b] border border-white/10 text-xs text-[#fbf6ec] placeholder:text-[#6f6a61] focus:outline-none focus:border-[#d4af37]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#e5c97b] mb-1">
                    Gemini API Key（僅存於本次瀏覽器記憶體，不外傳）
                  </label>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full px-3 py-2 rounded-lg bg-[#14141b] border border-white/10 text-xs text-[#fbf6ec] placeholder:text-[#6f6a61] focus:outline-none focus:border-[#d4af37]"
                  />
                </div>
                {aiError && <p className="text-xs text-rose-400">{aiError}</p>}
                <div className="flex justify-end">
                  <button
                    disabled={isGenerating}
                    onClick={handleAiEnrich}
                    className="btn-gold-foil flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs cursor-pointer disabled:opacity-50"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Gemini 策展生成中...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>立即生成客製化當日細化</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 內容捲動區 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-10">
          {mode === 'single' ? (
            renderSingleDayContent(currentDay, activeDayIndex)
          ) : (
            days.map((day, idx) => (
              <div key={day.id} className="pb-10 border-b border-[#d4af37]/20 last:border-0">
                {renderSingleDayContent(day, idx)}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
