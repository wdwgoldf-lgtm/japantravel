import React, { useEffect, useRef, useState } from 'react';
import type { DayPlan, FoliageSpot, IlluminationEvent } from '../types/travel';
import { computeDayMeta } from '../utils/itineraryLogic';

interface GoogleMapsCanvasProps {
  apiKey: string;
  foliageSpots: FoliageSpot[];
  illuminationEvents: IlluminationEvent[];
  itineraryDays: DayPlan[];
  filterMode: 'all' | 'foliage' | 'events' | 'route_only';
  focusedCoords: [number, number] | null;
  focusedZoom?: number;
  selectedDayIndex: number | null;
  onSelectDay?: (index: number) => void;
}

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    google?: any;
  }
}

// Google Maps 奢華黑金夜間主題樣式
const LUXURY_DARK_MAP_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#141419' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0c0c10' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#a89a7e' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#f1d78a' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#18221b' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#7fa886' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#24242d' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3b3322' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#6b5628' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#e5c97b' }] },
  { featureType: 'transit.line', elementType: 'geometry', stylers: [{ color: '#2b2b36' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#090d16' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#5c6b82' }] },
];

let googleMapsScriptPromise: Promise<void> | null = null;

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (window.google?.maps) return Promise.resolve();
  if (googleMapsScriptPromise) return googleMapsScriptPromise;

  googleMapsScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&language=zh-TW&region=JP`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      googleMapsScriptPromise = null;
      reject(new Error('Google Maps API 載入失敗，請確認金鑰是否有效及是否已啟用 Maps JavaScript API。'));
    };
    document.head.appendChild(script);
  });

  return googleMapsScriptPromise;
}

export const GoogleMapsCanvas: React.FC<GoogleMapsCanvasProps> = ({
  apiKey,
  foliageSpots,
  illuminationEvents,
  itineraryDays,
  filterMode,
  focusedCoords,
  focusedZoom = 11,
  selectedDayIndex,
  onSelectDay,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const overlaysRef = useRef<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const infoWindowRef = useRef<any>(null);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    loadGoogleMapsScript(apiKey)
      .then(() => {
        if (cancelled || !containerRef.current || mapRef.current) return;
        const gm = window.google.maps;
        const map = new gm.Map(containerRef.current, {
          center: { lat: 35.68, lng: 139.38 },
          zoom: 8,
          styles: LUXURY_DARK_MAP_STYLES,
          mapTypeControl: true,
          mapTypeControlOptions: {
            position: gm.ControlPosition.BOTTOM_RIGHT,
            mapTypeIds: ['roadmap', 'hybrid'],
          },
          streetViewControl: true,
          fullscreenControl: false,
          gestureHandling: 'greedy',
        });

        infoWindowRef.current = new gm.InfoWindow();
        mapRef.current = map;
        setMapReady(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Google Maps 載入失敗');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  // 飛往指定座標
  useEffect(() => {
    if (!mapReady || !mapRef.current || !focusedCoords) return;
    mapRef.current.panTo({ lat: focusedCoords[0], lng: focusedCoords[1] });
    mapRef.current.setZoom(focusedZoom);
  }, [mapReady, focusedCoords, focusedZoom]);

  // 繪製標記與航線
  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.google?.maps) return;
    const gm = window.google.maps;
    const map = mapRef.current;

    // 清除舊圖層
    overlaysRef.current.forEach((item) => item.setMap(null));
    overlaysRef.current = [];

    // 1. 紅葉標記
    if (filterMode === 'all' || filterMode === 'foliage') {
      foliageSpots.forEach((spot) => {
        const marker = new gm.Marker({
          position: { lat: spot.coords[0], lng: spot.coords[1] },
          map,
          label: {
            text: String(spot.rank),
            color: '#fff8eb',
            fontSize: '10px',
            fontWeight: '700',
          },
          icon: {
            path: gm.SymbolPath.CIRCLE,
            scale: spot.rank <= 3 ? 13 : 10,
            fillColor: spot.lateNovScore >= 90 ? '#d9483b' : '#d4af37',
            fillOpacity: 0.95,
            strokeColor: '#f6e2a1',
            strokeWeight: 1.5,
          },
        });

        marker.addListener('click', () => {
          infoWindowRef.current?.setContent(`
            <div style="color:#111;max-width:250px;font-family:sans-serif;padding:4px;">
              <div style="font-size:11px;color:#9b721e;font-weight:700;">TOP #${spot.rank} · ${spot.region}</div>
              <div style="font-size:14px;font-weight:700;margin:3px 0;">${spot.name}</div>
              <div style="font-size:11px;color:#444;line-height:1.45;">${spot.description}</div>
              <div style="font-size:11px;margin-top:6px;color:#7a2e22;"><strong>最佳觀賞期：</strong>${spot.peakPeriod}</div>
            </div>
          `);
          infoWindowRef.current?.open(map, marker);
        });

        overlaysRef.current.push(marker);
      });
    }

    // 2. 點燈與聖誕標記
    if (filterMode === 'all' || filterMode === 'events') {
      illuminationEvents.forEach((ev) => {
        const marker = new gm.Marker({
          position: { lat: ev.coords[0], lng: ev.coords[1] },
          map,
          icon: {
            path: gm.SymbolPath.BACKWARD_CLOSED_ARROW,
            scale: 5,
            fillColor: '#f3d578',
            fillOpacity: 0.95,
            strokeColor: '#111',
            strokeWeight: 1,
          },
        });

        marker.addListener('click', () => {
          infoWindowRef.current?.setContent(`
            <div style="color:#111;max-width:250px;font-family:sans-serif;padding:4px;">
              <div style="font-size:11px;color:#9b721e;font-weight:700;">✦ ${ev.type} · ${ev.region}</div>
              <div style="font-size:14px;font-weight:700;margin:3px 0;">${ev.name}</div>
              <div style="font-size:11px;color:#444;line-height:1.45;">${ev.highlight}</div>
              <div style="font-size:11px;margin-top:6px;"><strong>期間：</strong>${ev.period} (${ev.hours})</div>
            </div>
          `);
          infoWindowRef.current?.open(map, marker);
        });

        overlaysRef.current.push(marker);
      });
    }

    // 3. 十天行程金色航線與 Day 1 ~ Day 10 標記
    if (itineraryDays.length > 0) {
      const path = itineraryDays.map((d) => ({ lat: d.coords[0], lng: d.coords[1] }));

      const routeLine = new gm.Polyline({
        path,
        geodesic: true,
        strokeColor: '#f6e2a1',
        strokeOpacity: 0.85,
        strokeWeight: 2.5,
        map,
      });
      overlaysRef.current.push(routeLine);

      itineraryDays.forEach((day, idx) => {
        const meta = computeDayMeta(itineraryDays, idx);
        const isSelected = selectedDayIndex === idx;
        const marker = new gm.Marker({
          position: { lat: day.coords[0], lng: day.coords[1] },
          map,
          zIndex: 500 + idx,
          label: {
            text: `D${meta.dayNumber}`,
            color: isSelected ? '#111' : '#f6e2a1',
            fontSize: '10px',
            fontWeight: '700',
          },
          icon: {
            path: gm.SymbolPath.CIRCLE,
            scale: 12,
            fillColor: isSelected ? '#f6e2a1' : '#141418',
            fillOpacity: 1,
            strokeColor: '#d4af37',
            strokeWeight: 2,
          },
        });

        marker.addListener('click', () => {
          onSelectDay?.(idx);
        });
        overlaysRef.current.push(marker);
      });
    }
  }, [mapReady, foliageSpots, illuminationEvents, itineraryDays, filterMode, selectedDayIndex, onSelectDay]);

  if (loadError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#0d0d12] p-6 text-center">
        <div className="max-w-md space-y-2">
          <div className="text-sm font-semibold text-rose-300">Google Maps 載入異常</div>
          <p className="text-xs text-[#cfc6b6]">{loadError}</p>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full" />;
};
