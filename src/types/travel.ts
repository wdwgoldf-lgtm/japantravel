export type SpotCategory = 'foliage' | 'illumination' | 'christmas';

export type FoliageTier = 'S' | 'A' | 'B';

export type LateNovStatus = '絕佳盛期' | '銀杏黃金期' | '紅葉尾聲' | '山岳晚秋';

export interface FoliageSpot {
  id: string;
  rank: number;
  tier: FoliageTier;
  name: string;
  enName: string;
  region: string;
  coords: [number, number]; // [lat, lng]
  peakPeriod: string;
  lateNovStatus: LateNovStatus;
  lateNovScore: number; // 1-100 11月下旬契合度
  trees: string[];
  description: string;
  nightIllumination?: {
    available: boolean;
    period: string;
    hours: string;
    note?: string;
  };
  accessNote: string;
  carRecommended: boolean;
}

export type EventType = '聖誕點燈' | '聖誕市集' | '夜楓點燈' | '光影造景';

export interface IlluminationEvent {
  id: string;
  name: string;
  enName: string;
  region: string;
  coords: [number, number];
  type: EventType;
  period: string;
  ceremonyNote: string;
  hours: string;
  highlight: string;
  isActiveInLateNov: boolean;
}

export type TransportMode = 'jr_express' | 'metro_walk' | 'rental_car';

export interface DetailedTimelineItem {
  time: string;
  title: string;
  location: string;
  category: 'sightseeing' | 'dining' | 'shopping' | 'transport' | 'hotel';
  description: string;
  insiderTip?: string;
}

export interface DiningRecommendation {
  name: string;
  cuisine: string;
  mealTime: '早餐' | '午餐' | '下午茶' | '晚餐' | '宵夜';
  priceRange: string;
  signature: string;
  reservationTip: string;
}

export interface ShoppingRecommendation {
  spot: string;
  category: string;
  mustBuy: string[];
  taxFreeNote: string;
}

export interface DayEnrichedDetail {
  vibeSummary: string;
  timeline: DetailedTimelineItem[];
  dining: DiningRecommendation[];
  shopping: ShoppingRecommendation[];
  photographySpot: string;
  packingOrWeatherTip: string;
  generatedBy?: 'curated' | 'gemini';
}

export interface DayPlan {
  id: string;
  region: string;
  areaKey: 'tokyo' | 'kawaguchiko' | 'hakone' | 'kamakura' | 'nikko' | 'karuizawa' | 'chichibu' | 'okutama' | 'takao' | 'yokohama';
  title: string;
  subtitle: string;
  coords: [number, number];
  accommodation: {
    area: string;
    hotelSuggestion: string;
    tierLabel: string;
  };
  isKawaguchikoStay?: boolean;
  needsCar: boolean; // true for suburban driving days, false for Tokyo / Day 1
  highlights: string[];
  spotIds: string[];
  enrichedDetail: DayEnrichedDetail;
}

export interface RoutePreset {
  id: string;
  code: string;
  name: string;
  enName: string;
  tagline: string;
  idealFor: string;
  accentNote: string;
  days: DayPlan[];
}

export interface TravelProject {
  id: string;
  title: string;
  subtitle: string;
  dateRange: string;
  status: 'active' | 'upcoming';
  coverAccent: string;
}

export interface RouteChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}
