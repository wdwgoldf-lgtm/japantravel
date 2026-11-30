import { GoogleGenAI, Type } from '@google/genai';
import type { DayEnrichedDetail, DayPlan } from '../types/travel';

export interface EnrichContext {
  dayIndex: number; // 0-based
  dateLabel: string; // e.g., "2027/11/22 (一)"
  transportSummary: string;
  previousRegion?: string;
  nextRegion?: string;
  customPreference?: string;
}

/**
 * 使用 Gemini AI 進行高質感行程深度細化（維持嚴謹 Prompt Engineering 與 Structured Output）
 */
export async function enrichDayWithGemini(
  day: DayPlan,
  context: EnrichContext,
  apiKey: string
): Promise<DayEnrichedDetail> {
  const ai = new GoogleGenAI({ apiKey });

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
