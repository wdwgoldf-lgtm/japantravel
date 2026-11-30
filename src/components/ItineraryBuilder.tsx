import React from 'react';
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
} from 'lucide-react';
import type { DayPlan, RoutePreset } from '../types/travel';
import { analyzeKawaguchikoStay, computeDayMeta } from '../utils/itineraryLogic';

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

interface ItineraryBuilderProps {
  presets: RoutePreset[];
  activePresetId: string;
  days: DayPlan[];
  selectedDayIndex: number | null;
  onSelectPreset: (presetId: string) => void;
  onReorderDays: (oldIndex: number, newIndex: number) => void;
  onResetPreset: () => void;
  onSelectDay: (index: number) => void;
  onOpenDayDetail: (index: number) => void;
  onOpenFullDossier: () => void;
}

export const ItineraryBuilder: React.FC<ItineraryBuilderProps> = ({
  presets,
  activePresetId,
  days,
  selectedDayIndex,
  onSelectPreset,
  onReorderDays,
  onResetPreset,
  onSelectDay,
  onOpenDayDetail,
  onOpenFullDossier,
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const activePreset = presets.find((p) => p.id === activePresetId) ?? presets[0];
  const kawaguchikoStatus = analyzeKawaguchikoStay(days);
  const carDaysCount = days.filter((_, idx) => computeDayMeta(days, idx).transportMode === 'rental_car').length;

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
    <section className="space-y-6">
      {/* 五組建議遊玩路徑選擇器 */}
      <div className="luxury-card rounded-2xl p-5 lg:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <div className="text-[11px] tracking-[0.22em] uppercase text-[#d4af37] font-semibold">
              CURATED 10-DAY ITINERARIES · 2027.11.21 (SUN) — 11.30 (TUE)
            </div>
            <h2 className="font-editorial text-2xl lg:text-3xl font-semibold text-gold-foil mt-1">
              五組奢華策展路徑・任意拖曳調換順序
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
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

        {/* 五組路線橫向卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {presets.map((preset) => {
            const active = preset.id === activePresetId;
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
                    目前為 Day {kawaguchikoStatus.dayNumbers.join(', ')}（可拖曳相鄰以維持連泊）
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
            提示：按住左側 <span className="text-[#d4af37]">⋮⋮</span> 拖曳卡片，日期與租車段落將自動重新計算
          </div>
        </div>
      </div>

      {/* 當前路線描述 */}
      <div className="px-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#bfb7a8]">
        <span>
          <strong className="text-[#e5c97b]">適合旅人：</strong>
          {activePreset.idealFor}
        </span>
        <span className="font-mono text-[11px] text-[#9f9789]">{activePreset.enName}</span>
      </div>

      {/* 可拖曳排序的 10 天行程時間軸 */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={days.map((d) => d.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-3.5">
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
          </div>
        </SortableContext>
      </DndContext>
    </section>
  );
};
