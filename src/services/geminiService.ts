import { GoogleGenAI, Type } from '@google/genai';
import type { DayEnrichedDetail, DayPlan, RouteChatMessage, RoutePreset } from '../types/travel';

export interface EnrichContext {
  dayIndex: number; // 0-based
  dateLabel: string; // e.g., "2027/11/22 (一)"
  transportSummary: string;
  previousRegion?: string;
  nextRegion?: string;
  customPreference?: string;
}

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
}

/**
 * 使用 Gemini AI 進行高質感行程深度細化（維持嚴謹 Prompt Engineering 與 Structured Output）
 */
export async function enrichDayWithGemini(
  day: DayPlan,
  context: EnrichContext,
  apiKey: string
): Promise<DayEnrichedDetail> {
  const ai = createGeminiClient(apiKey);

  const systemInstruction = `你是一位專精於「日本東京與關東奢華深度旅誌」的頂級私人旅遊策展總監（媲美 Aman Resorts 禮賓部與 Condé Nast Traveler 編輯）。
你的任務是為旅人細化 2027 年 11 月下旬（11/21 週日起十天）的單日行程，務必考量：
1. 11 月下旬日本關東的實際日照時間（約 16:30 日落，適合接續夜楓點燈或聖誕點燈）。
2. 嚴格遵守該日交通脈絡（例如：第一天搭 JR 特快進城、東京都心不租車搭地鐵步行、郊區自駕附帶停車與雪胎提醒）。
3. 餐飲與購物推薦必須給出真實存在、具代表性且品味高雅的名店、必點招牌、預約建議與退稅提示。
4. 語氣溫柔、細膩、富有畫面感，全數使用繁體中文。`;

  const userPrompt = `請為以下這一天產出極致詳盡的「分時日程、飲食、購物與私房攝影體驗」：
- 日期與星期：${context.dateLabel}（第 ${context.dayIndex + 1} 天）
- 區域與主題：${day.region} — ${day.title}
- 副標題：${day.subtitle}
- 前一日所在區域：${context.previousRegion ?? '台灣出發 / 剛抵日本'}
- 隔日前往區域：${context.nextRegion ?? '返程準備'}
- 住宿安排：${day.accommodation.area}（建議：${day.accommodation.hotelSuggestion}）
- 智慧交通判定：${context.transportSummary}
- 重點亮點：${day.highlights.join('、')}
${context.customPreference ? `- 旅人額外渴望/偏好：${context.customPreference}` : ''}

請依據上述條件，生成完整的 JSON 細化資料，包含至少 4~5 個分時段行程、2 間精選餐飲、1~2 個購物體驗、具體攝影機位與天氣穿搭建議。`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: userPrompt,
    config: {
      systemInstruction,
      temperature: 0.7,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          vibeSummary: { type: Type.STRING },
          timeline: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                time: { type: Type.STRING },
                title: { type: Type.STRING },
                location: { type: Type.STRING },
                category: {
                  type: Type.STRING,
                  enum: ['sightseeing', 'dining', 'shopping', 'transport', 'hotel'],
                },
                description: { type: Type.STRING },
                insiderTip: { type: Type.STRING },
              },
              required: ['time', 'title', 'location', 'category', 'description'],
            },
          },
          dining: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                cuisine: { type: Type.STRING },
                mealTime: {
                  type: Type.STRING,
                  enum: ['早餐', '午餐', '下午茶', '晚餐', '宵夜'],
                },
                priceRange: { type: Type.STRING },
                signature: { type: Type.STRING },
                reservationTip: { type: Type.STRING },
              },
              required: ['name', 'cuisine', 'mealTime', 'priceRange', 'signature', 'reservationTip'],
            },
          },
          shopping: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                spot: { type: Type.STRING },
                category: { type: Type.STRING },
                mustBuy: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                taxFreeNote: { type: Type.STRING },
              },
              required: ['spot', 'category', 'mustBuy', 'taxFreeNote'],
            },
          },
          photographySpot: { type: Type.STRING },
          packingOrWeatherTip: { type: Type.STRING },
        },
        required: [
          'vibeSummary',
          'timeline',
          'dining',
          'shopping',
          'photographySpot',
          'packingOrWeatherTip',
        ],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Gemini 未回傳有效內容');
  }

  const parsed = JSON.parse(text) as DayEnrichedDetail;
  return {
    ...parsed,
    generatedBy: 'gemini',
  };
}

const VALID_AREA_KEYS: DayPlan['areaKey'][] = [
  'tokyo',
  'kawaguchiko',
  'hakone',
  'kamakura',
  'nikko',
  'karuizawa',
  'chichibu',
  'okutama',
  'takao',
  'yokohama',
];

/**
 * 與旅人進行多輪行程討論（在正式生成 10 天路徑與重繪地圖前先釐清需求、給出建議）
 */
export async function discussRouteWithGemini(
  messages: RouteChatMessage[],
  currentDays: DayPlan[],
  apiKey: string
): Promise<string> {
  const ai = createGeminiClient(apiKey);

  const currentSummary = currentDays
    .map((d, i) => `Day ${i + 1}: ${d.region} — ${d.title}（宿：${d.accommodation.area}）`)
    .join('\n');

  const systemInstruction = `你是一位專精於「日本東京與關東奢華深度旅誌」的頂級私人旅遊策展總監（媲美 Aman Resorts 禮賓部與 Condé Nast Traveler 編輯）。
目前旅人正在與你討論 2027 年 11 月 21 日（日）出發、11 月 30 日（二）返程的「10 天 9 夜日本東京與關東秋楓聖誕行程」。

以下是畫面上目前參考的 10 天行程：
${currentSummary}

你的任務是與旅人進行溫暖、細膩、有邏輯的多輪討論，幫助旅人把心中的想法收斂成理想的路線：
1. 根據旅人的發言，給予專業且具體的關東秋楓（11 月下旬盛期如明治神宮外苑銀杏、河口湖、高尾山、六義園、鎌倉、箱根、日光／輕井澤）與聖誕點燈建議。
2. 主動評估動線順暢度、是否建議河口湖連泊 2 晚、哪些天適合自駕或搭 JR 特快、住宿區域氛圍。
3. 回覆請保持條理清晰、簡潔優雅（可用條列式提案 1~2 個方向讓旅人挑選或微調），全數使用繁體中文，不要輸出 JSON。
4. 當旅人的方向逐漸明朗時，可溫柔提醒：「如果這個方向符合您的期待，隨時可以點擊下方的『依討論共識・生成 10 天新路徑』，我就會為您重繪完整十天行程與地圖航線！」`;

  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
    parts: [{ text: m.content }],
  }));

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents,
    config: {
      systemInstruction,
      temperature: 0.75,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Gemini 未回傳討論回覆，請再試一次');
  }
  return text;
}

/**
 * 依據旅人的自然語言需求（或完整多輪討論紀錄），使用 Gemini AI 重新規劃完整的 10 天關東行程與精準地圖座標
 */
export async function generateCustomRouteWithGemini(
  discussionOrPrompt: string | RouteChatMessage[],
  currentDays: DayPlan[],
  apiKey: string
): Promise<RoutePreset> {
  const ai = createGeminiClient(apiKey);

  const systemInstruction = `你是一位專精於「日本東京與關東奢華深度旅誌」的頂級私人旅遊策展總監（媲美 Aman Resorts 禮賓部與 Condé Nast Traveler 編輯）。
你的任務是根據旅人的自由需求或雙方討論共識，重新規劃「2027 年 11 月 21 日（日）出發、11 月 30 日（二）返程」共 10 天 9 夜的大關東秋楓與聖誕點燈行程。
務必嚴格遵守以下策展原則：
1. 輸出必須剛好包含 10 天（Day 1 至 Day 10），邏輯連貫、地理順暢、不走回頭路。
2. 每一天必須附上精準的日本關東實際經緯度座標（lat 約 34.8~36.9，lng 約 138.4~140.5），供互動地圖直接繪製航線與 D1~D10 標記。
3. areaKey 必須嚴格從以下擇一：tokyo, kawaguchiko, hakone, kamakura, nikko, karuizawa, chichibu, okutama, takao, yokohama。
4. 若安排河口湖住宿，建議連泊 2 晚（並將該兩天的 isKawaguchikoStay 設為 true）；東京都心與 Day 1 抵達日設為 needsCar: false，富士五湖／箱根／日光／輕井澤／秩父等郊區深度日設為 needsCar: true。
5. 語氣溫柔、細膩、富有奢華雜誌感，全數使用繁體中文。`;

  const currentSummary = currentDays
    .map((d, i) => `Day ${i + 1}: ${d.region}（${d.title}）`)
    .join('\n');

  const formattedDiscussion =
    typeof discussionOrPrompt === 'string'
      ? `「${discussionOrPrompt}」`
      : discussionOrPrompt
          .map((m) => `${m.role === 'user' ? '旅人' : '策展總監'}：${m.content}`)
          .join('\n\n');

  const userPrompt = `以下是旅人與策展總監的完整討論共識與需求：
${formattedDiscussion}

（僅供參考目前原本的路徑結構：
${currentSummary}）

請完整吸收上述討論共識，為旅人量身打造一組全新的 10 天行程，並為每天填入代表性座標（lat, lng）、住宿建議、亮點與精煉版細化日程（每天至少 3 個 timeline 時段、1~2 間 dining、1 個 shopping）。`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: userPrompt,
    config: {
      systemInstruction,
      temperature: 0.75,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          enName: { type: Type.STRING },
          tagline: { type: Type.STRING },
          idealFor: { type: Type.STRING },
          accentNote: { type: Type.STRING },
          days: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                region: { type: Type.STRING },
                areaKey: {
                  type: Type.STRING,
                  enum: VALID_AREA_KEYS,
                },
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                lat: { type: Type.NUMBER },
                lng: { type: Type.NUMBER },
                accommodation: {
                  type: Type.OBJECT,
                  properties: {
                    area: { type: Type.STRING },
                    hotelSuggestion: { type: Type.STRING },
                    tierLabel: { type: Type.STRING },
                  },
                  required: ['area', 'hotelSuggestion', 'tierLabel'],
                },
                isKawaguchikoStay: { type: Type.BOOLEAN },
                needsCar: { type: Type.BOOLEAN },
                highlights: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                enrichedDetail: {
                  type: Type.OBJECT,
                  properties: {
                    vibeSummary: { type: Type.STRING },
                    timeline: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          time: { type: Type.STRING },
                          title: { type: Type.STRING },
                          location: { type: Type.STRING },
                          category: {
                            type: Type.STRING,
                            enum: ['sightseeing', 'dining', 'shopping', 'transport', 'hotel'],
                          },
                          description: { type: Type.STRING },
                          insiderTip: { type: Type.STRING },
                        },
                        required: ['time', 'title', 'location', 'category', 'description'],
                      },
                    },
                    dining: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          cuisine: { type: Type.STRING },
                          mealTime: {
                            type: Type.STRING,
                            enum: ['早餐', '午餐', '下午茶', '晚餐', '宵夜'],
                          },
                          priceRange: { type: Type.STRING },
                          signature: { type: Type.STRING },
                          reservationTip: { type: Type.STRING },
                        },
                        required: [
                          'name',
                          'cuisine',
                          'mealTime',
                          'priceRange',
                          'signature',
                          'reservationTip',
                        ],
                      },
                    },
                    shopping: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          spot: { type: Type.STRING },
                          category: { type: Type.STRING },
                          mustBuy: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                          },
                          taxFreeNote: { type: Type.STRING },
                        },
                        required: ['spot', 'category', 'mustBuy', 'taxFreeNote'],
                      },
                    },
                    photographySpot: { type: Type.STRING },
                    packingOrWeatherTip: { type: Type.STRING },
                  },
                  required: [
                    'vibeSummary',
                    'timeline',
                    'dining',
                    'shopping',
                    'photographySpot',
                    'packingOrWeatherTip',
                  ],
                },
              },
              required: [
                'region',
                'areaKey',
                'title',
                'subtitle',
                'lat',
                'lng',
                'accommodation',
                'isKawaguchikoStay',
                'needsCar',
                'highlights',
                'enrichedDetail',
              ],
            },
          },
        },
        required: ['name', 'enName', 'tagline', 'idealFor', 'accentNote', 'days'],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Gemini 未回傳有效的新路徑內容');
  }

  interface RawGeneratedDay {
    region: string;
    areaKey: DayPlan['areaKey'];
    title: string;
    subtitle: string;
    lat: number;
    lng: number;
    accommodation: DayPlan['accommodation'];
    isKawaguchikoStay: boolean;
    needsCar: boolean;
    highlights: string[];
    enrichedDetail: DayEnrichedDetail;
  }

  const parsed = JSON.parse(text) as {
    name: string;
    enName: string;
    tagline: string;
    idealFor: string;
    accentNote: string;
    days: RawGeneratedDay[];
  };

  if (!Array.isArray(parsed.days) || parsed.days.length === 0) {
    throw new Error('AI 回傳的行程天數格式異常，請再試一次');
  }

  const timestamp = Date.now();
  const normalizedDays: DayPlan[] = parsed.days.slice(0, 10).map((d, idx) => {
    const safeAreaKey = VALID_AREA_KEYS.includes(d.areaKey) ? d.areaKey : 'tokyo';
    const safeLat =
      typeof d.lat === 'number' && d.lat >= 34 && d.lat <= 38 ? d.lat : 35.6812;
    const safeLng =
      typeof d.lng === 'number' && d.lng >= 137 && d.lng <= 142 ? d.lng : 139.7671;

    return {
      id: `ai-route-${timestamp}-day-${idx + 1}`,
      region: d.region,
      areaKey: safeAreaKey,
      title: d.title,
      subtitle: d.subtitle,
      coords: [safeLat, safeLng],
      accommodation: d.accommodation,
      isKawaguchikoStay: Boolean(d.isKawaguchikoStay),
      needsCar: Boolean(d.needsCar),
      highlights: Array.isArray(d.highlights) ? d.highlights : [],
      spotIds: [],
      enrichedDetail: {
        ...d.enrichedDetail,
        generatedBy: 'gemini',
      },
    };
  });

  return {
    id: `ai-custom-${timestamp}`,
    code: 'AI CUSTOM',
    name: parsed.name || 'AI 專屬策展新路徑',
    enName: parsed.enName || 'AI Curated Bespoke Route',
    tagline: parsed.tagline || '依多輪對話共識量身訂製的十日奢華旅程',
    idealFor: parsed.idealFor || '依您個人渴望即時生成的十日專屬行程',
    accentNote: parsed.accentNote || 'AI 即時策展・含地圖航線標示',
    days: normalizedDays,
  };
}
