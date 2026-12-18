import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  DoorOpen,
  Eye,
  EyeOff,
  Flag,
  MapPin,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sprout,
  Sun,
  Sunrise,
  Sunset,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  CampusLocation,
  ZONE_META,
  ZoneId,
} from '../data/campusData';
import { ProjectedLabel, SchoolScene } from '../scene/SchoolScene';

function formatThaiTime(hours: number): string {
  const normalized = ((hours % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;
}

function getTimePeriodInfo(hours: number): { label: string; isNight: boolean; kind: 'dawn' | 'day' | 'sunset' | 'night' } {
  const h = ((hours % 24) + 24) % 24;
  if (h >= 5.5 && h < 8.5) return { label: 'ยามเช้า', isNight: false, kind: 'dawn' };
  if (h >= 8.5 && h < 16.5) return { label: 'กลางวัน', isNight: false, kind: 'day' };
  if (h >= 16.5 && h < 19.2) return { label: 'ยามเย็น', isNight: false, kind: 'sunset' };
  return { label: 'กลางคืน', isNight: true, kind: 'night' };
}

function getCategoryIcon(loc: CampusLocation, size = 14) {
  if (loc.id === 'flagpole') return <Flag size={size} />;
  if (loc.id === 'canteen') return <Utensils size={size} />;
  switch (loc.category) {
    case 'building':
      return <Building2 size={size} />;
    case 'sport':
      return <Trophy size={size} />;
    case 'gate':
      return <DoorOpen size={size} />;
    case 'nature':
      return <Sprout size={size} />;
    default:
      return <MapPin size={size} />;
  }
}

export default function SchoolMapApp() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SchoolScene | null>(null);
  const labelNodesRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeZone, setActiveZone] = useState<ZoneId>('overview');
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [autoCycle, setAutoCycle] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [leftMenuOpen, setLeftMenuOpen] = useState<boolean>(true);
  const [rightPanelOpen, setRightPanelOpen] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const selectedLocation = useMemo(
    () => CAMPUS_LOCATIONS.find((l) => l.id === selectedId) ?? null,
    [selectedId]
  );

  const filteredLocations = useMemo(() => {
    if (activeZone === 'overview') return CAMPUS_LOCATIONS;
    return CAMPUS_LOCATIONS.filter((loc) => loc.zone === activeZone);
  }, [activeZone]);

  const period = useMemo(() => getTimePeriodInfo(timeOfDay), [timeOfDay]);

  const handleFocusLocation = useCallback((id: string) => {
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === id);
    if (!loc) return;
    setSelectedId(id);
    sceneRef.current?.flyToLocation(loc);
  }, []);

  const handleResetView = useCallback(() => {
    setSelectedId(null);
    sceneRef.current?.resetView();
  }, []);

  const handleTimeChange = useCallback((newHour: number) => {
    setAutoCycle(false);
    setTimeOfDay(newHour);
    sceneRef.current?.setAutoCycle(false);
    sceneRef.current?.setTimeOfDay(newHour);
  }, []);

  const handleToggleAutoCycle = useCallback(() => {
    setAutoCycle((prev) => {
      const next = !prev;
      sceneRef.current?.setAutoCycle(next);
      return next;
    });
  }, []);

  // Direct DOM projection update (zero React state churn during 60fps orbit)
  const handleProjectLabels = useCallback((projected: ProjectedLabel[]) => {
    for (let i = 0; i < projected.length; i++) {
      const item = projected[i];
      const el = labelNodesRef.current[item.id];
      if (!el) continue;
      if (item.visible) {
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${item.x}px, ${item.y}px, 0) translate(-50%, -100%)`;
      } else {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      }
    }
  }, []);

  // Keep a ref to latest focus callback so WebGL scene mounts once cleanly
  const focusRef = useRef(handleFocusLocation);
  focusRef.current = handleFocusLocation;

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const schoolScene = new SchoolScene(
      mountEl,
      {
        onSelectLocation: (id) => focusRef.current(id),
        onProjectLabels: handleProjectLabels,
        onContextLost: () => setContextLost(true),
        onContextRestored: () => setContextLost(false),
      },
      10.5
    );
    sceneRef.current = schoolScene;

    return () => {
      schoolScene.dispose();
      sceneRef.current = null;
    };
  }, [handleProjectLabels]);

  // Sync slider UI periodically only while auto-cycle is running
  useEffect(() => {
    if (!autoCycle) return;
    const timer = window.setInterval(() => {
      if (sceneRef.current) {
        setTimeOfDay(sceneRef.current.getTimeOfDay());
      }
    }, 120);
    return () => window.clearInterval(timer);
  }, [autoCycle]);

  // Helpful keyboard shortcuts (R: overview, L: labels, N: night/day toggle)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'r' || e.key === 'R') {
        handleResetView();
      } else if (e.key === 'l' || e.key === 'L') {
        setShowLabels((v) => !v);
      } else if (e.key === 'n' || e.key === 'N') {
        handleTimeChange(period.isNight ? 11.0 : 21.0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetView, handleTimeChange, period.isNight]);

  // Adaptive surface colors (solid/semi-opaque rgba, zero backdrop-blur over WebGL)
  const panelBg = period.isNight
    ? 'bg-slate-900/92 text-slate-100 border-slate-700/80 shadow-2xl'
    : 'bg-white/94 text-slate-800 border-slate-200/90 shadow-xl';

  const mutedText = period.isNight ? 'text-slate-400' : 'text-slate-500';
  const dividerBorder = period.isNight ? 'border-slate-800' : 'border-slate-200';
  const subtleBtn = period.isNight
    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
    : 'bg-slate-100 hover:bg-slate-200 text-slate-700';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b1530]">
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="แผนที่ 3 มิติ โรงเรียนห้วยสักวิทยาคม"
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/90 text-white p-6">
          <div className="max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 text-center">
            <h2 className="font-display text-lg font-semibold mb-2">กำลังเชื่อมต่อกราฟิก 3 มิติใหม่</h2>
            <p className="text-sm text-slate-300">
              เบราว์เซอร์หยุดการแสดงผล WebGL ชั่วคราว กรุณารอสักครู่หรือรีเฟรชหน้าเว็บ
            </p>
          </div>
        </div>
      )}

      {/* Floating 3D-Projected Thai Building Labels */}
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden z-10"
        style={{ display: showLabels ? 'block' : 'none' }}
      >
        {CAMPUS_LOCATIONS.filter((l) => l.showLabel).map((loc) => {
          const isSelected = selectedId === loc.id;
          return (
            <button
              key={loc.id}
              ref={(el) => {
                labelNodesRef.current[loc.id] = el;
              }}
              type="button"
              onClick={() => handleFocusLocation(loc.id)}
              style={{ opacity: 0, willChange: 'transform' }}
              className={`absolute top-0 left-0 flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-bold font-display whitespace-nowrap cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                isSelected
                  ? 'bg-amber-500 text-white border-amber-200 shadow-lg z-20'
                  : 'bg-white/95 text-slate-800 border-slate-200 hover:bg-emerald-50 hover:border-emerald-400 shadow-md z-10'
              }`}
              title={`คลิกเพื่อซูมดู ${loc.name}`}
            >
              <span
                className="flex items-center justify-center w-4 h-4 rounded-md shrink-0 text-white"
                style={{ backgroundColor: isSelected ? '#b45309' : loc.accentColor }}
              >
                {getCategoryIcon(loc, 10)}
              </span>
              <span style={{ color: isSelected ? '#ffffff' : loc.labelTextColor ?? '#1e293b' }}>
                {loc.shortName}
              </span>
              {/* Subtle pointer caret underneath label */}
              <span
                aria-hidden="true"
                className={`absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-2.5 h-2.5 rotate-45 border-r border-b ${
                  isSelected
                    ? 'bg-amber-500 border-amber-200'
                    : 'bg-white border-slate-200'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* LEFT MENU: School Directory & Building Navigator                  */}
      {/* ================================================================= */}
      <aside
        className={`absolute top-4 left-4 z-20 flex items-start gap-2 transition-transform duration-200 ${
          leftMenuOpen ? 'translate-x-0' : '-translate-x-[276px]'
        }`}
      >
        <div
          className={`w-[268px] max-h-[calc(100vh-32px)] flex flex-col rounded-2xl border overflow-hidden ${panelBg}`}
        >
          {/* School Title Header */}
          <div className={`px-4 pt-4 pb-3 border-b ${dividerBorder}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="font-display text-[15px] font-bold leading-snug truncate">
                  โรงเรียนห้วยสักวิทยาคม
                </h1>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  แผนที่โรงเรียน 3 มิติ · จ.เชียงราย
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetView}
                title="กลับสู่มุมมองภาพรวม (กด R)"
                className={`p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${subtleBtn}`}
              >
                <Compass size={16} />
              </button>
            </div>

            {/* Zone Filter Bar (Interactive Buttons) */}
            <div className="grid grid-cols-3 gap-1 mt-3">
              {(['overview', 'front', 'center', 'left', 'right'] as ZoneId[]).map((zone) => {
                const active = activeZone === zone;
                const shortLabels: Record<ZoneId, string> = {
                  overview: 'ทั้งหมด',
                  front: 'ด้านหน้า',
                  center: 'โซนกลาง',
                  left: 'โซนซ้าย',
                  right: 'โซนขวา',
                };
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setActiveZone(zone)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-medium font-display whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : period.isNight
                          ? 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {shortLabels[zone]}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleResetView}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-medium font-display whitespace-nowrap transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                  period.isNight
                    ? 'bg-sky-900/60 text-sky-200 hover:bg-sky-800/70'
                    : 'bg-sky-50 text-sky-700 hover:bg-sky-100'
                }`}
              >
                <RotateCcw size={11} />
                ภาพรวม
              </button>
            </div>
          </div>

          {/* Building List */}
          <div className="campus-scroll flex-1 overflow-y-auto p-2 space-y-1">
            {filteredLocations.map((loc) => {
              const isSelected = selectedId === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handleFocusLocation(loc.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected
                      ? period.isNight
                        ? 'bg-emerald-600/25 text-emerald-200 ring-1 ring-emerald-500/60'
                        : 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500/50'
                      : period.isNight
                        ? 'hover:bg-slate-800 text-slate-200'
                        : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span
                    className="flex items-center justify-center w-7 h-7 rounded-lg text-white shrink-0"
                    style={{ backgroundColor: loc.accentColor }}
                  >
                    {getCategoryIcon(loc, 14)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className="text-[13px] font-semibold font-display truncate leading-tight"
                      style={
                        !isSelected && loc.labelTextColor
                          ? { color: period.isNight ? loc.nightTextColor ?? loc.labelTextColor : loc.labelTextColor }
                          : undefined
                      }
                    >
                      {loc.shortName}
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      {loc.zoneLabel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapse / Expand Left Menu Tab */}
        <button
          type="button"
          onClick={() => setLeftMenuOpen((v) => !v)}
          aria-label={leftMenuOpen ? 'ซ่อนเมนูสถานที่' : 'เปิดเมนูสถานที่'}
          className={`mt-2 p-2 rounded-xl border transition-colors cursor-pointer ${panelBg}`}
          title={leftMenuOpen ? 'ซ่อนเมนูด้านซ้าย' : 'แสดงเมนูด้านซ้าย'}
        >
          {leftMenuOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
      </aside>

      {/* ================================================================= */}
      {/* RIGHT PANEL: Day / Night Time Slider & Visual Controls            */}
      {/* ================================================================= */}
      <aside
        className={`absolute top-4 right-4 z-20 flex items-start gap-2 transition-transform duration-200 ${
          rightPanelOpen ? 'translate-x-0' : 'translate-x-[244px]'
        }`}
      >
        <button
          type="button"
          onClick={() => setRightPanelOpen((v) => !v)}
          aria-label={rightPanelOpen ? 'ซ่อนแผงปรับเวลา' : 'เปิดแผงปรับเวลา'}
          className={`mt-2 p-2 rounded-xl border transition-colors cursor-pointer ${panelBg}`}
          title={rightPanelOpen ? 'ซ่อนแผงเวลาด้านขวา' : 'แสดงแผงเวลาด้านขวา'}
        >
          {rightPanelOpen ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>

        <div className={`w-[236px] rounded-2xl border p-4 ${panelBg}`}>
          {/* Time Readout Header */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span
                className={`flex items-center justify-center w-8 h-8 rounded-xl ${
                  period.isNight
                    ? 'bg-indigo-500/20 text-amber-300'
                    : period.kind === 'sunset'
                      ? 'bg-orange-100 text-orange-600'
                      : 'bg-amber-100 text-amber-600'
                }`}
              >
                {period.kind === 'night' && <Moon size={16} />}
                {period.kind === 'day' && <Sun size={16} />}
                {period.kind === 'dawn' && <Sunrise size={16} />}
                {period.kind === 'sunset' && <Sunset size={16} />}
              </span>
              <div>
                <div className="font-display text-sm font-bold tabular-nums leading-tight">
                  {formatThaiTime(timeOfDay)}
                </div>
                <div className={`text-[11px] ${mutedText}`}>
                  {period.label}
                  {period.isNight ? ' · เปิดไฟอาคาร' : ''}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleAutoCycle}
              title={autoCycle ? 'หยุดหมุนเวลาอัตโนมัติ' : 'เล่นเวลาอัตโนมัติ'}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                autoCycle
                  ? 'bg-amber-500 text-white'
                  : subtleBtn
              }`}
            >
              {autoCycle ? <Pause size={14} /> : <Play size={14} />}
            </button>
          </div>

          {/* Smooth Time-of-Day Slider */}
          <div className="mb-3">
            <div
              className="w-full h-2.5 rounded-full relative flex items-center"
              style={{
                background:
                  'linear-gradient(90deg, #0f172a 0%, #1e3a8a 18%, #fb923c 28%, #38bdf8 48%, #7dd3fc 62%, #fb7185 76%, #1e1b4b 88%, #0f172a 100%)',
              }}
            >
              <input
                type="range"
                min={0}
                max={24}
                step={0.05}
                value={timeOfDay}
                onChange={(e) => handleTimeChange(parseFloat(e.target.value))}
                aria-label="ปรับเวลากลางวันและกลางคืน"
                className="time-slider w-full h-5 m-0"
              />
            </div>
            <div className={`flex justify-between text-[10px] tabular-nums mt-1.5 ${mutedText}`}>
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>24:00</span>
            </div>
          </div>

          {/* Quick Day / Sunset / Night Presets */}
          <div className="grid grid-cols-2 gap-1.5 mb-3">
            {[
              { label: 'เช้า 07:30', hour: 7.5, icon: <Sunrise size={12} /> },
              { label: 'กลางวัน 12:00', hour: 12.0, icon: <Sun size={12} /> },
              { label: 'เย็น 17:45', hour: 17.75, icon: <Sunset size={12} /> },
              { label: 'กลางคืน 21:00', hour: 21.0, icon: <Moon size={12} /> },
            ].map((preset) => {
              const isNear = Math.abs(timeOfDay - preset.hour) < 0.7;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleTimeChange(preset.hour)}
                  className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-[11px] font-medium font-display whitespace-nowrap transition-colors cursor-pointer ${
                    isNear
                      ? 'bg-amber-500 text-white shadow-sm'
                      : subtleBtn
                  }`}
                >
                  {preset.icon}
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>

          {/* Toggle Floating Labels & Traffic/Parking Legend */}
          <div className={`pt-3 border-t flex flex-col gap-2 ${dividerBorder}`}>
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium font-display transition-colors cursor-pointer ${subtleBtn}`}
            >
              <span className="flex items-center gap-2">
                {showLabels ? <Eye size={14} /> : <EyeOff size={14} />}
                <span>{showLabels ? 'ซ่อนป้ายชื่ออาคาร' : 'แสดงป้ายชื่ออาคาร'}</span>
              </span>
              <span className={`text-[11px] ${mutedText}`}>{showLabels ? 'เปิด' : 'ปิด'}</span>
            </button>

            <div className={`pt-2 border-t space-y-1 ${dividerBorder}`}>
              <div className={`text-[11px] font-semibold font-display ${mutedText}`}>
                สัญลักษณ์จราจรและที่จอดรถ
              </div>
              {[
                { id: 'no-parking-zone', label: 'ห้ามจอด / ห้ามจอดตลอดแนว', swatch: '#dc2626' },
                { id: 'parking-director', label: 'ที่จอดรถผู้อำนวยการ', swatch: '#2563eb' },
                { id: 'parking-deputy', label: 'ที่จอดรถรองผู้อำนวยการ', swatch: '#eab308' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleFocusLocation(item.id)}
                  className={`w-full flex items-center gap-2 px-2 py-1 rounded-lg text-[11px] font-medium font-display text-left transition-colors cursor-pointer ${
                    selectedId === item.id
                      ? period.isNight
                        ? 'bg-slate-700 text-white'
                        : 'bg-slate-200 text-slate-900'
                      : period.isNight
                        ? 'hover:bg-slate-800 text-slate-200'
                        : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span
                    className="w-4 h-1.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.swatch }}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* ================================================================= */}
      {/* BOTTOM CENTER: Selected Location Detail Card OR Subtle Controls   */}
      {/* ================================================================= */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[min(560px,92vw)] w-full px-2 pointer-events-none flex justify-center">
        {selectedLocation ? (
          <div
            className={`pointer-events-auto w-full rounded-2xl border p-4 transition-all duration-200 ${panelBg}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className="flex items-center justify-center w-10 h-10 rounded-xl text-white shrink-0 mt-0.5"
                  style={{ backgroundColor: selectedLocation.accentColor }}
                >
                  {getCategoryIcon(selectedLocation, 19)}
                </span>
                <div className="min-w-0">
                  <div className={`text-xs font-medium ${mutedText}`}>
                    {selectedLocation.zoneLabel} · {ZONE_META[selectedLocation.zone].label}
                  </div>
                  <h2 className="font-display text-base font-bold leading-snug mt-0.5">
                    {selectedLocation.name}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleResetView}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium font-display whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1 ${subtleBtn}`}
                >
                  <RotateCcw size={12} />
                  <span>ภาพรวม</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="ปิดรายละเอียด"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${subtleBtn}`}
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <p className={`text-[13px] leading-relaxed mt-2.5 ${period.isNight ? 'text-slate-300' : 'text-slate-600'}`}>
              {selectedLocation.description}
            </p>

            <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 pt-2.5 border-t text-xs ${dividerBorder} ${mutedText}`}>
              {selectedLocation.highlights.map((item, idx) => (
                <React.Fragment key={item}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{item}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
        ) : (
          <div
            className={`pointer-events-auto px-4 py-2 rounded-xl border text-xs font-medium whitespace-nowrap overflow-x-auto max-w-full ${panelBg}`}
          >
            ลากซ้ายเพื่อหมุน 360° · เลื่อนล้อเมาส์เพื่อซูม · ลากขวาเพื่อเลื่อนแผนที่ · คลิกป้ายชื่อหรืออาคารเพื่อเข้าไปดู
          </div>
        )}
      </div>
    </div>
  );
}
