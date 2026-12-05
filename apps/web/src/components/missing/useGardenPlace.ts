"use client";

import { useCallback, useEffect, useState } from "react";
import type { Weather, WeatherKind } from "@/lib/weather/types";

/**
 * 정원 '내 위치': 위치를 허락하면 그곳의 해 뜨는·지는 시각과 지금 날씨로 정원 하늘을 맞춤.
 * 좌표는 소수 첫째 자리(약 10km)까지만 이 기기에 저장하고, 다음 방문 땐 이미 허락된 경우에만 다시 불러옴.
 */
const KEY = "wishwind-garden-place-v1";
export interface GardenPlace { lat: number; lon: number }

function locate(): Promise<GardenPlace> {
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(
    p => resolve({ lat: Math.round(p.coords.latitude * 10) / 10, lon: Math.round(p.coords.longitude * 10) / 10 }),
    reject,
    { maximumAge: 30 * 60 * 1000, timeout: 9000, enableHighAccuracy: false },
  ));
}

/** 해 뜨는·지는 시각(이 기기의 지역 시간, 소수 시간). 극지방처럼 해가 안 지거나 안 뜨면 null */
export function sunTimes(place: GardenPlace, date = new Date()): { rise: number; set: number } | null {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const n = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86_400_000);
  const rad = Math.PI / 180;
  const decl = 23.44 * Math.sin(rad * (360 / 365) * (284 + n));
  const cosH = (Math.sin(-0.833 * rad) - Math.sin(place.lat * rad) * Math.sin(decl * rad)) / (Math.cos(place.lat * rad) * Math.cos(decl * rad));
  if (cosH > 1 || cosH < -1) return null;
  const H = Math.acos(cosH) / rad;
  const B = rad * (360 / 364) * (n - 81);
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const noonUtc = 12 - place.lon / 15 - eot / 60;
  const offset = -date.getTimezoneOffset() / 60;
  const noon = noonUtc + offset;
  return { rise: noon - H / 15, set: noon + H / 15 };
}

export function useGardenPlace() {
  const [place, setPlace] = useState<GardenPlace | null>(null);
  const [weather, setWeather] = useState<WeatherKind | null>(null);
  const [busy, setBusy] = useState(false);
  /** "nogeo"(위치 기능 없음) · "fail"(권한 거부 등) · "" */
  const [error, setError] = useState<"" | "nogeo" | "fail">("");

  const load = useCallback(async (p: GardenPlace) => {
    setPlace(p);
    try {
      const r = await fetch(`/api/weather?lat=${p.lat.toFixed(1)}&lon=${p.lon.toFixed(1)}`);
      if (!r.ok) throw new Error();
      const data = await r.json() as Weather;
      setWeather(["clear", "cloudy", "fog", "rain", "snow"].includes(data.kind) ? data.kind : null);
    } catch { setWeather(null); }
  }, []);

  useEffect(() => {
    let cancelled = false;
    // 저장해 둔 위치는 권한이 이미 허락된 경우에만 다시 씀 (들어오자마자 권한 창이 뜨지 않게)
    const restore = async () => {
      try {
        const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as GardenPlace | null;
        if (!saved || typeof saved.lat !== "number") return;
        const state = navigator.permissions ? (await navigator.permissions.query({ name: "geolocation" })).state : "prompt";
        if (!cancelled && state === "granted") await load(saved);
      } catch { /* 위치 없이도 정원은 기기 시각으로 보임 */ }
    };
    void restore();
    const timer = setInterval(() => { setPlace(p => { if (p && document.visibilityState === "visible") void load(p); return p; }); }, 15 * 60 * 1000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [load]);

  const ask = useCallback(async () => {
    if (!("geolocation" in navigator)) { setError("nogeo"); return; }
    setBusy(true); setError("");
    try {
      const p = await locate();
      try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* 저장 못 해도 이번엔 적용 */ }
      await load(p);
    } catch { setError("fail"); }
    finally { setBusy(false); }
  }, [load]);

  const clear = useCallback(() => {
    setPlace(null); setWeather(null); setError("");
    try { localStorage.removeItem(KEY); } catch { /* 무시 */ }
  }, []);

  return { place, weather, busy, error, ask, clear };
}
