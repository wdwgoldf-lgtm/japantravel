import React, { useEffect, useRef, useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  BedDouble,
  Car,
  TrainFront,
  Sparkles,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Mountain,
  MapPin,
  BookOpen,
  Wand2,
  Loader2,
  KeyRound,
  AlertCircle,
  Send,
  MessageCircle,
  Trash2,
} from 'lucide-react';
import type { DayPlan, RouteChatMessage, RoutePreset } from '../types/travel';
import { analyzeKawaguchikoStay, computeDayMeta } from '../utils/itineraryLogic';
import {
  discussRouteWithGemini,
  generateCustomRouteWithGemini,
} from '../services/geminiService';

interface SortableDayCardProps {
  day: DayPlan;
  index: number;
  totalDays: number;
  allDays: DayPlan[];
  isSelected: boolean;
  onSelectDay: (index: number) => void;
  onOpenDetail: (index: number) => void;
  onMoveStep: (index: number, direction: -1 | 1) => void;
}

const SortableDayCard: React.FC<SortableDayCardProps> = ({
  day,
  index,
  totalDays,
  allDays,
  isSelected,
  onSelectDay,
  onOpenDetail,
  onMoveStep,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: day.id,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
  };

  const meta = computeDayMeta(allDays, index);

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onSelectDay(index)}
      className={`group relative rounded-2xl p-4 lg:p-5 transition-all cursor-pointer border ${
        isDragging
          ? 'bg-[#1a1812] border-[#f6e2a1] shadow-2xl shadow-[#d4af37]/30 scale-[1.01]'
          : isSelected
          ? 'bg-gradient-to-br from-[#191712] to-[#101014] border-[#d4af37]/65 shadow-lg shadow-[#d4af37]/10'
          : 'bg-[#101015]/90 border-[#d4af37]/18 hover:border-[#d4af37]/45'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* 拖曳把手 + 上下微調 */}
        <div
          className="flex flex-col items-center gap-1 pt-0.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            {...attributes}
            {...listeners}
            title="按住拖曳以任意調換行程順序"
            className="p-1.5 rounded-lg bg-[#181820] border border-[#d4af37]/25 text-[#d4af37] hover:bg-[#d4af37]/15 cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="w-4 h-4" />
          </button>
          <div className="flex flex-col gap-0.5">
            <button
              disabled={index === 0}
              onClick={() => onMoveStep(index, -1)}
              title="往前移一天"
              className="p-0.5 rounded text-[#9f9789] hover:text-[#f6e2a1] disabled:opacity-25 cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              disabled={index === totalDays - 1}
              onClick={() => onMoveStep(index, 1)}
              title="往後移一天"
              className="p-0.5 rounded text-[#9f9789] hover:text-[#f6e2a1] disabled:opacity-25 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 主要內容 */}
        <div className="flex-1 min-w-0">
          {/* 頂部日期、區域與交通徽章 */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#d4af37] to-[#f1d78a] text-[#111] font-mono text-xs font-bold">
                DAY {meta.dayNumber}
              </span>
              <span className="font-mono text-xs text-[#f6e2a1] font-medium">
                {meta.fullDateStr}
              </span>
              <span className="flex items-center gap-1 text-xs text-[#b7afa0]">
                <MapPin className="w-3 h-3 text-[#d4af37]" />
                {day.region}
              </span>
              {day.isKawaguchikoStay && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-200 text-[10px] font-medium">
                  <Mountain className="w-3 h-3" />
                  河口湖連泊
                </span>
              )}
            </div>

            {/* 智慧交通判斷徽章 */}
            <div className="flex items-center gap-1.5">
              {meta.transportMode === 'rental_car' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-medium">
                  <Car className="w-3.5 h-3.5" />
                  {meta.transportBadge}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-[11px] font-medium">
                  <TrainFront className="w-3.5 h-3.5" />
                  {meta.transportBadge}
                </span>
              )}
            </div>
          </div>

          {/* 標題與副標題 */}
          <h3 className="font-editorial text-lg lg:text-xl font-semibold text-[#fbf6ec] mt-2 leading-snug">
            {day.title}
          </h3>
          <p className="text-xs text-[#b7afa0] mt-1">{day.subtitle}</p>

          {/* 動態取還車提示 */}
          {meta.pickupOrDropoffNote && (
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#d4af37]/10 border border-[#d4af37]/25 text-[11px] text-[#f6e2a1]">
              <span>🚗 {meta.pickupOrDropoffNote}</span>
            </div>
          )}

          {/* 亮點標籤 */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {day.highlights.map((hl, i) => (
              <span
                key={i}
                className="px-2.5 py-0.5 rounded-md bg-white/[0.04] border border-white/10 text-[11px] text-[#ded6c8]"
              >
                {hl}
              </span>
            ))}
          </div>

          {/* 底部：住宿資訊 + 一鍵細化按鈕 */}
          <div className="mt-3.5 pt-3 border-t border-white/8 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2 text-xs">
              <BedDouble className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
              <div>
                <span className="text-[#9f9789]">住宿點：</span>
                <span className="text-[#f3ead9] font-medium">{day.accommodation.area}</span>
                <span className="text-[#a8a093] hidden sm:inline">
                  {' '}
                  · {day.accommodation.hotelSuggestion}
                </span>
              </div>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetail(index);
              }}
              className="btn-gold-foil inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {day.enrichedDetail.generatedBy === 'gemini'
                  ? '已 AI 細化・查看日程'
                  : '一鍵細化當日體驗'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const AI_ROUTE_PROMPTS = [
  '河口湖連泊 2 晚看逆富士，搭配箱根溫泉與最後 3 天東京聖誕點燈購物',
  '想要深度古都與山林賞楓：日光東照宮、輕井澤雲場池、鎌倉古寺與橫濱夜景',
  '慢步調奢華美食之旅：少換飯店，東京安縵＋河口湖虹夕諾雅＋銀座米其林與咖啡巡禮',
];

export interface RoutePresetHeaderProps {
  presets: RoutePreset[];
  activePresetId: string;
  days: DayPlan[];
  onSelectPreset: (presetId: string) => void;
  onResetPreset: () => void;
  onOpenFullDossier: () => void;
  onApplyCustomRoute: (preset: RoutePreset) => void;
}

const INITIAL_WELCOME_MESSAGE: RouteChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    '您好！我是您的私人旅遊策展總監。我們可以先聊聊這趟 10 天東京與關東秋楓聖誕之旅——例如想在哪裡連泊、偏愛山林溫泉或都會點燈、是否想自駕等。等討論出最理想的方向後，再點下方「依討論共識・生成 10 天新路徑」，我就會幫您一次排好並畫上地圖！',
};

export const RoutePresetHeader: React.FC<RoutePresetHeaderProps> = ({
  presets,
  activePresetId,
  days,
  onSelectPreset,
  onResetPreset,
  onOpenFullDossier,
  onApplyCustomRoute,
}) => {
  const [showAiRoutePanel, setShowAiRoutePanel] = useState(false);
  const [chatMessages, setChatMessages] = useState<RouteChatMessage[]>([
    INITIAL_WELCOME_MESSAGE,
  ]);
  const [aiInput, setAiInput] = useState('');
  const [apiKey, setApiKey] = useState(
    () => (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) ?? ''
  );
  const [isDiscussing, setIsDiscussing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessName, setAiSuccessName] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (showAiRoutePanel) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [chatMessages, showAiRoutePanel]);

  const kawaguchikoStatus = analyzeKawaguchikoStay(days);
  const carDaysCount = days.filter(
    (_, idx) => computeDayMeta(days, idx).transportMode === 'rental_car'
  ).length;

  const hasUserDiscussion = chatMessages.some((m) => m.role === 'user');

  const handleSendDiscussion = async (overrideText?: string) => {
    const text = (overrideText ?? aiInput).trim();
    if (!text) return;
    if (!apiKey.trim()) {
      setAiError('請先輸入 Gemini API Key（或於 Vercel 設定 VITE_GEMINI_API_KEY），即可開始與 AI 討論。');
      return;
    }

    const userMsg: RouteChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
    };
    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    if (!overrideText) setAiInput('');
    setIsDiscussing(true);
    setAiError(null);

    try {
      // 過濾掉初始歡迎詞，或保留讓上下文連貫（僅傳入真實對話起點，確保首則為 user）
      const apiHistory = nextHistory.filter((m) => m.id !== 'welcome');
      const reply = await discussRouteWithGemini(apiHistory, days, apiKey.trim());
      setChatMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: reply,
        },
      ]);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'AI 討論回覆失敗，請確認 API Key 或稍後再試'
      );
    } finally {
      setIsDiscussing(false);
    }
  };

  const handleGenerateRoute = async () => {
    const pendingInput = aiInput.trim();
    if (!hasUserDiscussion && !pendingInput) {
      setAiError('請先和 AI 聊聊您的旅行想法（或點擊上方靈感標籤），再依討論共識生成新路徑！');
      return;
    }
    if (!apiKey.trim()) {
      setAiError('請輸入 Gemini API Key（或於 Vercel 設定 VITE_GEMINI_API_KEY），即可由 AI 生成新路徑。');
      return;
    }

    const messagesForGeneration = pendingInput
      ? [
          ...chatMessages.filter((m) => m.id !== 'welcome'),
          { id: `user-${Date.now()}`, role: 'user' as const, content: pendingInput },
        ]
      : chatMessages.filter((m) => m.id !== 'welcome');

    if (pendingInput) {
      setChatMessages((prev) => [
        ...prev,
        { id: `user-${Date.now()}`, role: 'user', content: pendingInput },
      ]);
      setAiInput('');
    }

    setIsGenerating(true);
    setAiError(null);
    setAiSuccessName(null);

    try {
      const newPreset = await generateCustomRouteWithGemini(
        messagesForGeneration,
        days,
        apiKey.trim()
      );
      onApplyCustomRoute(newPreset);
      setAiSuccessName(newPreset.name);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: `✨ 已依我們的討論共識，為您生成全新十日路徑「${newPreset.name}」並完成地圖 D1–D10 航線標示！您可以繼續在右側拖曳微調順序，或隨時再告訴我需要修改的地方。`,
        },
      ]);
      setShowAiRoutePanel(false);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'AI 生成新路徑失敗，請確認 API Key 或稍後再試'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleResetChat = () => {
    setChatMessages([INITIAL_WELCOME_MESSAGE]);
    setAiInput('');
    setAiError(null);
  };

  return (
    <section className="luxury-card rounded-2xl p-5 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <div className="text-[11px] tracking-[0.22em] uppercase text-[#d4af37] font-semibold">
            CURATED 10-DAY ITINERARIES · 2027.11.21 (SUN) — 11.30 (TUE)
          </div>
          <h2 className="font-editorial text-2xl lg:text-3xl font-semibold text-gold-foil mt-1">
            五組奢華策展路徑・任意拖曳調換順序
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowAiRoutePanel((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
              showAiRoutePanel
                ? 'bg-[#d4af37]/20 border-[#d4af37] text-[#f6e2a1]'
                : 'bg-[#14141a] border-[#d4af37]/40 text-[#f6e2a1] hover:bg-[#d4af37]/15'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>{showAiRoutePanel ? '收合 AI 新路徑對話' : '和 AI 說・重新生成新路徑'}</span>
          </button>

          <button
            onClick={onResetPreset}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#14141a] border border-[#d4af37]/25 text-xs text-[#cfc6b6] hover:text-[#f6e2a1] hover:border-[#d4af37]/60 transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>恢復預設順序</span>
          </button>

          <button
            onClick={onOpenFullDossier}
            className="btn-gold-foil flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>確定行程・一鍵細化十日全覽</span>
          </button>
        </div>
      </div>

      {/* AI 多輪討論與重新生成新路徑面板 */}
      {showAiRoutePanel && (
        <div className="mb-5 p-4 lg:p-5 rounded-2xl bg-gradient-to-br from-[#19160e] to-[#0f0f15] border border-[#d4af37]/45 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#f6e2a1]">
              <MessageCircle className="w-4 h-4 text-[#d4af37]" />
              <span>與 AI 策展總監多輪討論・確定方向後再重繪 10 天新路徑與地圖</span>
            </div>

            <div className="flex items-center gap-2">
              {!import.meta.env.VITE_GEMINI_API_KEY && (
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-[#d4af37] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Gemini API Key"
                    className="w-44 pl-8 pr-2.5 py-1.5 rounded-lg bg-[#0b0b10] border border-white/15 text-[11px] text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>
              )}

              {hasUserDiscussion && (
                <button
                  type="button"
                  onClick={handleResetChat}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[11px] text-[#bfb7a8] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>重新討論</span>
                </button>
              )}
            </div>
          </div>

          {/* 對話紀錄區 */}
          <div className="max-h-64 overflow-y-auto space-y-2.5 p-3 rounded-xl bg-[#09090d]/90 border border-white/10">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#d4af37]/20 border border-[#d4af37]/45 text-[#fff6e3]'
                      : 'bg-[#15151e] border border-white/10 text-[#ded6c8]'
                  }`}
                >
                  <div className="text-[10px] font-semibold mb-1 opacity-75 text-[#e5c97b]">
                    {msg.role === 'user' ? '您' : '✦ AI 策展總監'}
                  </div>
                  {msg.content}
                </div>
              </div>
            ))}

            {isDiscussing && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-3.5 py-2.5 text-xs bg-[#15151e] border border-white/10 text-[#cfc6b6] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#d4af37]" />
                  <span>策展總監思考與建議中...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* 快速討論起手式 */}
          {!hasUserDiscussion && (
            <div className="flex flex-wrap gap-1.5">
              {AI_ROUTE_PROMPTS.map((sample, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setAiInput(sample)}
                  className="text-left text-[11px] px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-[#d4af37]/15 border border-[#d4af37]/25 text-[#ded6c8] hover:text-[#f6e2a1] transition-all cursor-pointer"
                >
                  ✦ {sample}
                </button>
              ))}
            </div>
          )}

          {/* 輸入與雙動作按鈕（討論 vs 拍板生成） */}
          <div className="flex flex-col lg:flex-row gap-2.5 items-stretch">
            <textarea
              rows={2}
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!isDiscussing && !isGenerating) {
                    handleSendDiscussion();
                  }
                }
              }}
              placeholder="輸入想法和 AI 討論（按 Enter 傳送、Shift+Enter 換行）... 例如：我想先問問 11 月底去日光還看得到紅葉嗎？還是改去輕井澤更好？"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0b0b10] border border-white/15 text-xs text-white placeholder-[#7d766a] focus:outline-none focus:border-[#d4af37]"
            />

            <div className="flex flex-row lg:flex-col gap-2 shrink-0 lg:w-64">
              <button
                type="button"
                disabled={isDiscussing || isGenerating || !aiInput.trim()}
                onClick={() => handleSendDiscussion()}
                className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1a1a24] hover:bg-[#232330] border border-[#d4af37]/40 text-[#f6e2a1] text-xs font-medium cursor-pointer disabled:opacity-50"
              >
                {isDiscussing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>傳送討論（先聊聊）</span>
              </button>

              <button
                type="button"
                disabled={isGenerating || isDiscussing || (!hasUserDiscussion && !aiInput.trim())}
                onClick={handleGenerateRoute}
                className="btn-gold-foil flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs cursor-pointer disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>依共識繪製地圖中...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>依討論共識・生成 10 天新路徑</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {aiError && (
            <div className="flex items-center gap-2 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}
        </div>
      )}

      {aiSuccessName && (
        <div className="mb-4 flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3.5 py-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            已為您生成全新路徑「<strong>{aiSuccessName}</strong>」，並於地圖完成 D1–D10 航線與座標標示！
          </span>
        </div>
      )}

      {/* 五組（含 AI 生成）路線橫向卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {presets.map((preset) => {
          const active = preset.id === activePresetId;
          const isAiCustom = preset.code === 'AI CUSTOM';
          return (
            <button
              key={preset.id}
              onClick={() => onSelectPreset(preset.id)}
              className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                active
                  ? 'bg-gradient-to-br from-[#231d10] to-[#12110e] border-[#d4af37] shadow-lg shadow-[#d4af37]/15'
                  : 'bg-[#0e0e13]/85 border-[#d4af37]/15 hover:border-[#d4af37]/45'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[10px] tracking-widest px-2 py-0.5 rounded ${
                      active
                        ? 'bg-[#d4af37] text-[#111] font-bold'
                        : isAiCustom
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        : 'bg-[#1a1a22] text-[#d4af37]'
                    }`}
                  >
                    {preset.code}
                  </span>
                  {active && <span className="text-[10px] text-[#f6e2a1]">● 使用中</span>}
                </div>
                <h3 className="font-editorial text-base font-semibold text-[#fbf6ec] mt-2.5 leading-snug">
                  {preset.name}
                </h3>
                <p className="text-[11px] text-[#a9a192] mt-1.5 line-clamp-2 leading-relaxed">
                  {preset.tagline}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-white/5 text-[10px] text-[#d4af37]/90">
                {preset.accentNote.split('·')[0]}
              </div>
            </button>
          );
        })}
      </div>

      {/* 智慧狀態儀表板 */}
      <div className="mt-5 p-3.5 rounded-xl bg-[#0a0a0e] border border-[#d4af37]/20 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            {kawaguchikoStatus.isConsecutiveTwoNights ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            )}
            <span className="text-[#e6dfd1]">
              河口湖連泊檢查：
              {kawaguchikoStatus.isConsecutiveTwoNights ? (
                <strong className="text-emerald-300">
                  已連泊 2 晚（Day {kawaguchikoStatus.dayNumbers.join(' & ')}）
                </strong>
              ) : (
                <strong className="text-amber-300">
                  目前為 Day {kawaguchikoStatus.dayNumbers.join(', ') || '未安排'}
                  （可拖曳相鄰或請 AI 調整）
                </strong>
              )}
            </span>
          </div>

          <span className="text-white/15 hidden sm:inline">|</span>

          <div className="flex items-center gap-1.5 text-[#d6cfc2]">
            <Car className="w-4 h-4 text-[#d4af37]" />
            <span>
              智慧交通：需租車 <strong className="text-[#f6e2a1]">{carDaysCount}</strong> 天 ·
              都心 / JR 特快免租車{' '}
              <strong className="text-emerald-300">{days.length - carDaysCount}</strong> 天
            </span>
          </div>
        </div>

        <div className="text-[11px] text-[#9f9789]">
          提示：按住左側 <span className="text-[#d4af37]">⋮⋮</span> 拖曳卡片，地圖航線與租車段落將自動重新計算
        </div>
      </div>
    </section>
  );
};

export interface ItineraryTimelineProps {
  activePreset: RoutePreset;
  days: DayPlan[];
  selectedDayIndex: number | null;
  onReorderDays: (oldIndex: number, newIndex: number) => void;
  onSelectDay: (index: number) => void;
  onOpenDayDetail: (index: number) => void;
}

export const ItineraryTimeline: React.FC<ItineraryTimelineProps> = ({
  activePreset,
  days,
  selectedDayIndex,
  onReorderDays,
  onSelectDay,
  onOpenDayDetail,
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = days.findIndex((d) => d.id === active.id);
      const newIndex = days.findIndex((d) => d.id === over.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        onReorderDays(oldIndex, newIndex);
      }
    }
  };

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target >= 0 && target < days.length) {
      onReorderDays(index, target);
    }
  };

  return (
    <div className="luxury-card rounded-2xl p-4 lg:p-5 flex flex-col lg:h-[620px]">
      <div className="pb-3 mb-3 border-b border-[#d4af37]/15 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div>
          <div className="text-[10px] tracking-[0.18em] uppercase text-[#d4af37] font-semibold">
            {activePreset.code} · DAY 1 TO DAY 10
          </div>
          <h3 className="font-editorial text-lg font-semibold text-[#fbf6ec] leading-snug">
            {activePreset.name}
          </h3>
        </div>
        <span className="text-[11px] text-[#9f9789]">點擊任一天可即時定位左側地圖</span>
      </div>

      {/* 可拖曳排序的 10 天行程時間軸 */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-3">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={days.map((d) => d.id)} strategy={verticalListSortingStrategy}>
            {days.map((day, idx) => (
              <SortableDayCard
                key={day.id}
                day={day}
                index={idx}
                totalDays={days.length}
                allDays={days}
                isSelected={selectedDayIndex === idx}
                onSelectDay={onSelectDay}
                onOpenDetail={onOpenDayDetail}
                onMoveStep={handleMoveStep}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
};
