import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Sparkles,
  Trees,
  Route as RouteIcon,
  Layers,
  Compass,
  Satellite,
  Map as MapIcon,
  Mountain,
  KeyRound,
} from 'lucide-react';
import type { DayPlan, FoliageSpot, IlluminationEvent } from '../types/travel';
import { computeDayMeta } from '../utils/itineraryLogic';
import { GoogleMapsCanvas } from './GoogleMapsCanvas';

interface GreaterTokyoMapProps {
  foliageSpots: FoliageSpot[];
  illuminationEvents: IlluminationEvent[];
  itineraryDays: DayPlan[];
  focusedCoords: [number, number] | null;
  focusedZoom?: number;
  selectedDayIndex: number | null;
  onSelectDay?: (index: number) => void;
}

type MapFilterMode = 'all' | 'foliage' | 'events' | 'route_only';
type BaseMapStyle = 'luxury_streets' | 'satellite' | 'gsi_japan' | 'google_maps';

export const GreaterTokyoMap: React.FC<GreaterTokyoMapProps> = ({
  foliageSpots,
  illuminationEvents,
  itineraryDays,
  focusedCoords,
  focusedZoom = 11,
  selectedDayIndex,
  onSelectDay,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const baseLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  const envGoogleKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
  const [filterMode, setFilterMode] = useState<MapFilterMode>('all');
  const [googleKey, setGoogleKey] = useState<string>(envGoogleKey);
  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>(() =>
    envGoogleKey.trim() ? 'google_maps' : 'luxury_streets'
  );
  const [showKeyModal, setShowKeyModal] = useState(false);

  // 初始化 Leaflet 地圖（完整啟用拖曳與縮放互動）
  useEffect(() => {
    if (baseStyle === 'google_maps' && googleKey.trim()) return;
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [35.68, 139.38],
      zoom: 8,
      dragging: true,
      touchZoom: true,
      scrollWheelZoom: true,
      doubleClickZoom: true,
      boxZoom: true,
      keyboard: true,
      inertia: true,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    baseLayerGroupRef.current = L.layerGroup().addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [baseStyle, googleKey]);

  // 動態切換真實地圖底圖圖磚
  useEffect(() => {
    const baseGroup = baseLayerGroupRef.current;
    if (!baseGroup) return;
    baseGroup.clearLayers();

    if (baseStyle === 'luxury_streets') {
      // 真實街道圖（含海陸、地形、鐵路、高速公路與地名）+ 暖黑金濾鏡
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19,
        className: 'tile-luxury-dark',
      }).addTo(baseGroup);
    } else if (baseStyle === 'satellite') {
      // Esri 真實衛星影像 + 標籤疊加
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
          maxZoom: 18,
          className: 'tile-satellite-mood',
        }
      ).addTo(baseGroup);

      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
          opacity: 0.85,
        }
      ).addTo(baseGroup);
    } else if (baseStyle === 'gsi_japan') {
      // 日本國土地理院 (GSI) 官方標準地圖（完整日本漢字地名與地形）
      L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png', {
        attribution: '&copy; 國土地理院 (GSI Japan)',
        maxZoom: 18,
        className: 'tile-gsi-dark',
      }).addTo(baseGroup);
    }
  }, [baseStyle]);

  // 飛往指定座標
  useEffect(() => {
    if (!mapInstanceRef.current || !focusedCoords) return;
    mapInstanceRef.current.flyTo(focusedCoords, focusedZoom, {
      duration: 1.1,
      easeLinearity: 0.25,
    });
  }, [focusedCoords, focusedZoom]);

  // 繪製紅葉與點燈標記
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (filterMode === 'all' || filterMode === 'foliage') {
      foliageSpots.forEach((spot) => {
        const isTop3 = spot.rank <= 3;
        const badgeColor =
          spot.lateNovScore >= 90
            ? '#d9483b'
            : spot.lateNovScore >= 75
            ? '#d4af37'
            : '#8c7a5b';

        const icon = L.divIcon({
          className: 'custom-foliage-marker',
          html: `
            <div style="
              display:flex;align-items:center;justify-content:center;
              width:${isTop3 ? '30px' : '24px'};height:${isTop3 ? '30px' : '24px'};
              border-radius:999px;
              background: radial-gradient(circle at 30% 30%, ${badgeColor}, #2a1210);
              border: 1.5px solid ${isTop3 ? '#f6e2a1' : 'rgba(246,226,161,0.65)'};
              box-shadow: 0 0 ${isTop3 ? '14px' : '8px'} rgba(217,72,59,0.55);
              color:#fff8eb;font-size:${isTop3 ? '11px' : '10px'};font-weight:700;
              font-family:'JetBrains Mono',monospace;
              transform: translate(-50%, -50%);
              cursor:pointer;
            ">
              ${spot.rank}
            </div>
          `,
          iconSize: [0, 0],
        });

        const popupHtml = `
          <div style="padding:14px 16px; max-width:290px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <span style="font-size:10px;letter-spacing:0.1em;color:#e5c97b;font-weight:600;">TOP #${spot.rank} · ${spot.region}</span>
              <span style="font-size:10px;padding:2px 8px;border-radius:999px;background:rgba(217,72,59,0.22);color:#ffb4a9;border:1px solid rgba(217,72,59,0.4);">${spot.lateNovStatus}</span>
            </div>
            <div style="font-family:'Noto Serif TC',serif;font-size:15px;font-weight:700;color:#fff6e3;margin-bottom:4px;">${spot.name}</div>
            <div style="font-size:11px;color:#b8b0a2;line-height:1.5;margin-bottom:8px;">${spot.description}</div>
            <div style="font-size:11px;color:#e8dfc8;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.2);border-radius:8px;padding:8px;">
              <div><strong style="color:#e5c97b;">最佳觀賞期：</strong>${spot.peakPeriod}</div>
              ${
                spot.nightIllumination?.available
                  ? `<div style="margin-top:3px;"><strong style="color:#e5c97b;">夜楓點燈：</strong>${spot.nightIllumination.hours}</div>`
                  : ''
              }
              <div style="margin-top:3px;color:#c7bfb0;">${spot.accessNote}</div>
            </div>
          </div>
        `;

        L.marker(spot.coords, { icon }).bindPopup(popupHtml).addTo(group);
      });
    }

    if (filterMode === 'all' || filterMode === 'events') {
      illuminationEvents.forEach((ev) => {
        const isXmas = ev.type === '聖誕點燈' || ev.type === '聖誕市集' || ev.type === '光影造景';
        const color = isXmas ? '#f3d578' : '#f59e0b';

        const icon = L.divIcon({
          className: 'custom-event-marker',
          html: `
            <div style="
              display:flex;align-items:center;justify-content:center;
              width:22px;height:22px;border-radius:6px;
              transform: translate(-50%, -50%) rotate(45deg);
              background: rgba(18, 22, 34, 0.92);
              border: 1.5px solid ${color};
              box-shadow: 0 0 12px rgba(243, 213, 120, 0.45);
              cursor:pointer;
            ">
              <span style="transform:rotate(-45deg);font-size:10px;color:${color};">✦</span>
            </div>
          `,
          iconSize: [0, 0],
        });

        const popupHtml = `
          <div style="padding:14px 16px; max-width:290px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <span style="font-size:10px;letter-spacing:0.1em;color:#f3d578;font-weight:600;">✦ ${ev.type}</span>
              <span style="font-size:10px;color:#b8b0a2;">${ev.region}</span>
            </div>
            <div style="font-family:'Noto Serif TC',serif;font-size:15px;font-weight:700;color:#fff6e3;margin-bottom:4px;">${ev.name}</div>
            <div style="font-size:11px;color:#c7bfb0;line-height:1.5;margin-bottom:8px;">${ev.highlight}</div>
            <div style="font-size:11px;color:#e8dfc8;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.2);border-radius:8px;padding:8px;">
              <div><strong style="color:#f3d578;">點燈期間：</strong>${ev.period}</div>
              <div style="margin-top:3px;"><strong style="color:#f3d578;">亮燈時段：</strong>${ev.hours}</div>
              <div style="margin-top:4px;color:#b8b0a2;">${ev.ceremonyNote}</div>
            </div>
          </div>
        `;

        L.marker(ev.coords, { icon }).bindPopup(popupHtml).addTo(group);
      });
    }
  }, [foliageSpots, illuminationEvents, filterMode]);

  // 繪製當前 10 天行程金色航線與 Day 1 ~ Day 10 標記
  useEffect(() => {
    const routeGroup = routeLayerRef.current;
    if (!routeGroup) return;
    routeGroup.clearLayers();

    if (itineraryDays.length === 0) return;

    const coordsList = itineraryDays.map((d) => d.coords);

    L.polyline(coordsList, {
      color: '#d4af37',
      weight: 5,
      opacity: 0.24,
    }).addTo(routeGroup);

    L.polyline(coordsList, {
      color: '#f6e2a1',
      weight: 2,
      opacity: 0.9,
      dashArray: '6 6',
    }).addTo(routeGroup);

    itineraryDays.forEach((day, idx) => {
      const meta = computeDayMeta(itineraryDays, idx);
      const isSelected = selectedDayIndex === idx;

      const dayIcon = L.divIcon({
        className: 'custom-day-marker',
        html: `
          <div style="
            display:flex;align-items:center;gap:4px;
            padding: 3px 8px;
            border-radius: 999px;
            background: ${isSelected ? 'linear-gradient(135deg,#f6e2a1,#c59830)' : 'rgba(12,12,16,0.92)'};
            border: 1.5px solid ${isSelected ? '#fff' : '#d4af37'};
            color: ${isSelected ? '#111' : '#f6e2a1'};
            font-size: 10px;
            font-weight: 700;
            font-family: 'JetBrains Mono', monospace;
            white-space: nowrap;
            box-shadow: 0 4px 14px rgba(0,0,0,0.7), 0 0 12px rgba(212,175,55,0.35);
            transform: translate(-50%, -135%);
            cursor: pointer;
          ">
            <span>D${meta.dayNumber}</span>
            <span style="opacity:0.75;font-family:'Noto Sans TC',sans-serif;font-weight:500;">${day.region.split('・')[0]}</span>
          </div>
        `,
        iconSize: [0, 0],
      });

      const marker = L.marker(day.coords, { icon: dayIcon, zIndexOffset: 500 + idx });
      marker.on('click', () => {
        onSelectDay?.(idx);
      });
      marker.addTo(routeGroup);
    });
  }, [itineraryDays, selectedDayIndex, onSelectDay]);

  const filterButtons = useMemo(
    () => [
      { id: 'all' as MapFilterMode, label: '全部圖層', icon: Layers },
      { id: 'foliage' as MapFilterMode, label: '紅葉排名', icon: Trees },
      { id: 'events' as MapFilterMode, label: '點燈 / 聖誕', icon: Sparkles },
      { id: 'route_only' as MapFilterMode, label: '僅看行程線', icon: RouteIcon },
    ],
    []
  );

  const styleButtons = useMemo(
    () => [
      { id: 'luxury_streets' as BaseMapStyle, label: '暗金街道', icon: MapIcon },
      { id: 'satellite' as BaseMapStyle, label: '衛星實景', icon: Satellite },
      { id: 'gsi_japan' as BaseMapStyle, label: '日本國土地圖', icon: Mountain },
    ],
    []
  );

  const handleResetView = () => {
    mapInstanceRef.current?.flyTo([35.68, 139.38], 8, { duration: 1.0 });
  };

  return (
    <div className="relative w-full h-[460px] lg:h-[560px] rounded-2xl overflow-hidden luxury-card">
      {baseStyle === 'google_maps' && googleKey.trim() ? (
        <GoogleMapsCanvas
          apiKey={googleKey.trim()}
          foliageSpots={foliageSpots}
          illuminationEvents={illuminationEvents}
          itineraryDays={itineraryDays}
          filterMode={filterMode}
          focusedCoords={focusedCoords}
          focusedZoom={focusedZoom}
          selectedDayIndex={selectedDayIndex}
          onSelectDay={onSelectDay}
        />
      ) : (
        <div ref={mapContainerRef} className="w-full h-full z-0" />
      )}

      {/* 頂部左側：真實底圖風格切換 + Google Maps Key 設定 */}
      <div className="absolute top-3.5 left-3.5 z-[400] flex flex-col gap-2 max-w-[350px]">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0b0b0f]/90 border border-[#d4af37]/30 backdrop-blur-md shadow-xl">
          {styleButtons.map((sb) => {
            const Icon = sb.icon;
            const active = baseStyle === sb.id;
            return (
              <button
                key={sb.id}
                onClick={() => setBaseStyle(sb.id)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[#d4af37] text-[#111] font-semibold'
                    : 'text-[#d6cfc2] hover:text-[#f6e2a1]'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{sb.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => {
              if (googleKey.trim()) {
                setBaseStyle('google_maps');
              } else {
                setShowKeyModal(!showKeyModal);
              }
            }}
            title="切換或設定 Google Maps API Key"
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] transition-all cursor-pointer ${
              baseStyle === 'google_maps' && googleKey.trim()
                ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50 font-semibold'
                : 'text-[#9f9789] hover:text-[#f6e2a1]'
            }`}
          >
            <KeyRound className="w-3 h-3" />
            <span>Google Maps</span>
          </button>
        </div>

        {showKeyModal && (
          <div className="p-3 rounded-xl bg-[#0d0d12]/95 border border-[#d4af37]/40 backdrop-blur-md shadow-2xl space-y-2">
            <div className="text-[11px] text-[#f6e2a1] font-medium">
              Google Maps API Key（已於 Vercel 設定 VITE_GOOGLE_MAPS_API_KEY 則自動啟用）
            </div>
            <input
              type="password"
              value={googleKey}
              onChange={(e) => setGoogleKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#16161e] border border-white/15 text-xs text-white focus:outline-none focus:border-[#d4af37]"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#9f9789]">須啟用 Maps JavaScript API</span>
              <button
                onClick={() => {
                  if (googleKey.trim()) setBaseStyle('google_maps');
                  setShowKeyModal(false);
                }}
                className="px-2.5 py-1 rounded bg-[#d4af37] text-[#111] text-[11px] font-semibold cursor-pointer"
              >
                套用切換
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 頂部右側：圖層篩選器 */}
      <div className="absolute top-3.5 right-3.5 z-[400] flex flex-wrap items-center gap-1.5 justify-end max-w-[340px]">
        {filterButtons.map((btn) => {
          const Icon = btn.icon;
          const active = filterMode === btn.id;
          return (
            <button
              key={btn.id}
              onClick={() => setFilterMode(btn.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium backdrop-blur-md transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#d4af37] to-[#f1d78a] text-[#111] shadow-lg shadow-[#d4af37]/25'
                  : 'bg-[#0e0e13]/88 text-[#d8d0c1] border border-[#d4af37]/25 hover:border-[#d4af37]/60'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{btn.label}</span>
            </button>
          );
        })}

        <button
          onClick={handleResetView}
          title="重置大關東全覽視野"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] bg-[#0e0e13]/88 text-[#e5c97b] border border-[#d4af37]/25 hover:border-[#d4af37]/60 backdrop-blur-md cursor-pointer"
        >
          <Compass className="w-3 h-3" />
          <span>全覽</span>
        </button>
      </div>

      {/* 左下角操作提示與圖例 */}
      <div className="absolute bottom-3.5 left-3.5 z-[400] px-3 py-2 rounded-xl bg-[#0b0b0f]/88 border border-[#d4af37]/20 backdrop-blur-md text-[11px] text-[#cfc6b6] flex flex-wrap items-center gap-3 pointer-events-none">
        <span className="text-[#f6e2a1] font-medium">🖱️ 可按住拖曳移動 / 滾輪縮放</span>
        <span className="text-white/20">|</span>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#d9483b] border border-[#f6e2a1]" />
          <span>盛期紅葉</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[#f3d578] font-bold">✦</span>
          <span>點燈／聖誕</span>
        </div>
      </div>
    </div>
  );
};
