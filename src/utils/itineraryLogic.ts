import type { DayPlan } from '../types/travel';

const START_DATE = new Date(2027, 10, 21); // 2027-11-21 (Month is 0-indexed: 10 = November)
const WEEKDAYS_ZH = ['日', '一', '二', '三', '四', '五', '六'];

export interface ComputedDayMeta {
  dayNumber: number;
  dateStr: string;      // "11/21"
  fullDateStr: string;  // "2027/11/21 (日)"
  weekday: string;      // "週日"
  transportMode: 'jr_express' | 'metro_walk' | 'rental_car';
  transportLabel: string;
  transportBadge: string;
  pickupOrDropoffNote?: string;
}

export function computeDayMeta(days: DayPlan[], index: number): ComputedDayMeta {
  const date = new Date(START_DATE);
  date.setDate(START_DATE.getDate() + index);
  const month = date.getMonth() + 1;
  const dayOfMonth = date.getDate();
  const weekdayChar = WEEKDAYS_ZH[date.getDay()];

  const current = days[index];
  const prev = index > 0 ? days[index - 1] : null;
  const next = index < days.length - 1 ? days[index + 1] : null;

  const isFirstDay = index === 0;
  const isLastDay = index === days.length - 1;

  let transportMode: ComputedDayMeta['transportMode'] = 'metro_walk';
  let transportLabel = '東京地鐵 / JR / 步行（無需租車）';
  let transportBadge = '都心免租車';
  let pickupOrDropoffNote: string | undefined;

  if (isFirstDay) {
    transportMode = 'jr_express';
    transportLabel = 'JR 特快 N\'EX / 單軌進城（無需租車）';
    transportBadge = 'JR 特快進城';
  } else if (isLastDay && current.areaKey === 'tokyo') {
    transportMode = 'jr_express';
    transportLabel = '都心移動 + JR 特快前往機場（無需租車）';
    transportBadge = 'JR 特快返程';
  } else if (current.needsCar || current.areaKey !== 'tokyo') {
    transportMode = 'rental_car';
    transportLabel = '建議租車自駕（郊區機動性最佳）';
    transportBadge = '建議租車';

    const prevWasNoCar = !prev || prev.areaKey === 'tokyo' || index - 1 === 0;
    const nextIsNoCar = !next || next.areaKey === 'tokyo';

    if (prevWasNoCar && nextIsNoCar) {
      pickupOrDropoffNote = '當日取還車（或視需求改搭特急）';
    } else if (prevWasNoCar) {
      pickupOrDropoffNote = '今日建議取車啟程';
    } else if (nextIsNoCar && !isLastDay) {
      pickupOrDropoffNote = '今日行程結束後建議返都心還車';
    } else if (isLastDay) {
      pickupOrDropoffNote = '請預留時間於機場或東京站周邊還車再搭 JR 特快';
    }
  } else {
    transportMode = 'metro_walk';
    transportLabel = '東京地鐵 / JR / 步行（市區不建議租車）';
    transportBadge = '都心免租車';
  }

  return {
    dayNumber: index + 1,
    dateStr: `${month}/${dayOfMonth}`,
    fullDateStr: `2027/${month}/${dayOfMonth} (${weekdayChar})`,
    weekday: `週${weekdayChar}`,
    transportMode,
    transportLabel,
    transportBadge,
    pickupOrDropoffNote,
  };
}

export function analyzeKawaguchikoStay(days: DayPlan[]): {
  count: number;
  isConsecutiveTwoNights: boolean;
  dayNumbers: number[];
} {
  const indices: number[] = [];
  days.forEach((d, idx) => {
    if (d.areaKey === 'kawaguchiko' || d.isKawaguchikoStay) {
      indices.push(idx + 1);
    }
  });

  let consecutive = false;
  for (let i = 0; i < indices.length - 1; i++) {
    if (indices[i + 1] - indices[i] === 1) {
      consecutive = true;
      break;
    }
  }

  return {
    count: indices.length,
    isConsecutiveTwoNights: indices.length >= 2 && consecutive,
    dayNumbers: indices,
  };
}
