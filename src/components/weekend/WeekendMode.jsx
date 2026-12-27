import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import {
  MapPin,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Phone,
  MessageCircle,
  Info,
  Camera,
  Shirt,
  Share,
  Smartphone,
  X,
  Wifi,
  WifiOff,
  CalendarClock,
  Navigation,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import CartagenaMap, { getGoogleMapsUrl } from './CartagenaMap';
import {
  WEEKEND_CONFIG,
  LOCATIONS,
  SCHEDULE_DAYS,
  SCHEDULE_EVENTS,
  CONTACTS,
  EMERGENCY_INFO,
  CHEAT_SHEET,
} from '@/data/weekendData';

// Format any epoch ms cleanly in America/Bogota (UTC-5)
const formatBogotaTime = (ms) => {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: WEEKEND_CONFIG.timezone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
};

const getBogotaDateISO = (ms) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: WEEKEND_CONFIG.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(ms));
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
};

const formatRelativeStart = (startMs, nowMs) => {
  const diffMs = startMs - nowMs;
  if (diffMs <= 0) return 'Starting now';
  const totalMins = Math.round(diffMs / 60000);
  if (totalMins < 60) return `Starts in ${totalMins} min`;
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours < 24) {
    return mins > 0 ? `Starts in ${hours}h ${mins}m` : `Starts in ${hours}h`;
  }
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return days === 1 ? 'Tomorrow' : `In ${days} days`;
};

const PREVIEW_PRESETS = [
  { label: 'Fri • 9:00 AM (Pre-Tour)', value: '2027-01-15T09:00' },
  { label: 'Fri • 5:50 PM (Candles)', value: '2027-01-15T17:50' },
  { label: 'Sat • 7:45 AM (5K/10K)', value: '2027-01-16T07:45' },
  { label: 'Sat • 1:30 PM (Pool)', value: '2027-01-16T13:30' },
  { label: 'Sun • 5:20 PM (Ceremony)', value: '2027-01-17T17:20' },
  { label: 'Mon • Post-Wedding', value: '2027-01-18T11:00' },
];

const WeekendMode = () => {
  // Live clock ticking every 30s + optional preview override
  const [realNowMs, setRealNowMs] = useState(() => Date.now());
  const [previewDateTime, setPreviewDateTime] = useState(''); // 'YYYY-MM-DDTHH:mm' in Bogota
  const [showPreviewControls, setShowPreviewControls] = useState(false);

  // Offline / online status indicator
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // PWA install / "Save to Home Screen" banner state
  const [pwaDismissed, setPwaDismissed] = useState(() => {
    try {
      return localStorage.getItem('weekendPwaDismissed') === 'true';
    } catch {
      return false;
    }
  });
  const [pwaTab, setPwaTab] = useState('ios');
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);

  // Interactive Map state
  const [activeMapCategory, setActiveMapCategory] = useState('All');
  const [selectedLocationId, setSelectedLocationId] = useState(LOCATIONS[0]?.id || '');
  const mapSectionRef = useRef(null);

  // Schedule state
  const [activeDayId, setActiveDayId] = useState('fri-jan-15');

  // Cheat sheet accordion state
  const [openCheatIds, setOpenCheatIds] = useState({ 'getting-around': true });

  // Emergency modal state
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);

  // Ensure page always opens at the very top & tick clock every 30s
  useEffect(() => {
    window.scrollTo(0, 0);
    const interval = setInterval(() => setRealNowMs(Date.now()), 30000);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const standaloneCheck =
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.navigator?.standalone === true;
    setIsStandalone(Boolean(standaloneCheck));

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  // Close emergency modal on Escape
  useEffect(() => {
    if (!showEmergencyModal) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowEmergencyModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showEmergencyModal]);

  // Effective current epoch ms in America/Bogota (UTC-5)
  const effectiveNowMs = useMemo(() => {
    if (previewDateTime) {
      const parsed = Date.parse(`${previewDateTime}:00-05:00`);
      if (!Number.isNaN(parsed)) return parsed;
    }
    return realNowMs;
  }, [previewDateTime, realNowMs]);

  // Lookup map for locations by ID
  const locationsById = useMemo(() => {
    const map = {};
    LOCATIONS.forEach((loc) => {
      map[loc.id] = loc;
    });
    return map;
  }, []);

  // Compute Happening Now / Next event in America/Bogota
  const bannerState = useMemo(() => {
    const sorted = [...SCHEDULE_EVENTS].sort(
      (a, b) => Date.parse(a.startISO) - Date.parse(b.startISO)
    );

    const activeIndex = sorted.findIndex((evt) => {
      const start = Date.parse(evt.startISO);
      const end = Date.parse(evt.endISO);
      return effectiveNowMs >= start && effectiveNowMs <= end;
    });

    if (activeIndex !== -1) {
      return {
        mode: 'now',
        event: sorted[activeIndex],
        followingEvent: sorted[activeIndex + 1] || null,
      };
    }

    const nextEvent = sorted.find((evt) => Date.parse(evt.startISO) > effectiveNowMs);
    if (nextEvent) {
      return {
        mode: 'next',
        event: nextEvent,
        followingEvent: null,
      };
    }

    return {
      mode: 'complete',
      event: null,
      followingEvent: null,
    };
  }, [effectiveNowMs]);

  // Sync default schedule day tab when date changes (or preview changes)
  useEffect(() => {
    const todayISO = getBogotaDateISO(effectiveNowMs);
    const matchingDay = SCHEDULE_DAYS.find((d) => d.dateISO === todayISO);
    if (matchingDay) {
      setActiveDayId(matchingDay.id);
    } else if (bannerState.event) {
      setActiveDayId(bannerState.event.dayId);
    }
  }, [effectiveNowMs, bannerState.event]);

  const dismissPwaBanner = () => {
    setPwaDismissed(true);
    try {
      localStorage.setItem('weekendPwaDismissed', 'true');
    } catch {
      // ignore storage errors
    }
  };

  const triggerNativeInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const handleJumpToMapPin = (locationId) => {
    if (!locationId) return;
    setActiveMapCategory('All');
    setSelectedLocationId(locationId);
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleCheatItem = (id) => {
    setOpenCheatIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const dayEvents = useMemo(
    () => SCHEDULE_EVENTS.filter((evt) => evt.dayId === activeDayId),
    [activeDayId]
  );

  const bannerLocation = bannerState.event
    ? locationsById[bannerState.event.locationId]
    : null;

  return (
    <div className="min-h-screen bg-[#FFFDF5] pb-16 overflow-x-hidden">
      <Helmet>
        <title>Weekend Mode | Sasha & Gabriel in Cartagena</title>
      </Helmet>

      {/* Strictly mobile-first container: max-width 480px centered on desktop */}
      <div className="w-full max-w-[480px] mx-auto px-4 pt-3 space-y-6">
        {/* Top Mode Strip */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-black pb-2">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-yellow-300 border-2 border-black px-2 py-0.5 font-mono text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000]">
              <Sparkles className="w-3.5 h-3.5" />
              Wedding Weekend Mode
            </div>
            <p className="font-mono text-[11px] font-bold text-gray-800 mt-1">
              {formatBogotaTime(effectiveNowMs)} • {WEEKEND_CONFIG.timezoneLabel}
              {previewDateTime && (
                <span className="ml-1.5 bg-pink-300 text-black border border-black px-1 py-0.2 font-black uppercase">
                  Preview
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 border-2 border-black font-mono text-[10px] font-black uppercase ${
                isOnline ? 'bg-green-200 text-black' : 'bg-orange-300 text-black'
              }`}
              title={isOnline ? 'Connected' : 'Offline — using saved weekend guide'}
            >
              {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {isOnline ? 'Live' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Dismissible "Save to Home Screen" PWA Banner */}
        {!isStandalone && !pwaDismissed && (
          <div
            className="bg-cyan-200 border-4 border-black p-3.5 shadow-[5px_5px_0_0_#000] relative"
            role="region"
            aria-label="Save to Home Screen instructions"
          >
            <button
              type="button"
              onClick={dismissPwaBanner}
              aria-label="Dismiss save to home screen banner"
              className="absolute top-2 right-2 min-w-[36px] min-h-[36px] flex items-center justify-center bg-white border-2 border-black text-black hover:bg-gray-100"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>

            <div className="flex items-center gap-2 pr-10 mb-2">
              <Smartphone className="w-5 h-5 text-black shrink-0" />
              <h2 className="text-base font-black uppercase tracking-tight text-black">
                Save for Offline Use in Cartagena
              </h2>
            </div>

            <p className="font-mono text-xs text-black font-bold mb-2.5">
              Works even with zero cell signal inside the Walled City stone walls.
            </p>

            {/* iOS / Android instruction switcher */}
            <div className="flex gap-2 mb-2.5">
              <button
                type="button"
                onClick={() => setPwaTab('ios')}
                className={`min-h-[36px] flex-1 font-mono text-xs font-black uppercase border-2 border-black px-2 ${
                  pwaTab === 'ios' ? 'bg-black text-yellow-300' : 'bg-white text-black'
                }`}
              >
                iPhone (Safari)
              </button>
              <button
                type="button"
                onClick={() => setPwaTab('android')}
                className={`min-h-[36px] flex-1 font-mono text-xs font-black uppercase border-2 border-black px-2 ${
                  pwaTab === 'android' ? 'bg-black text-yellow-300' : 'bg-white text-black'
                }`}
              >
                Android (Chrome)
              </button>
            </div>

            <div className="bg-white border-2 border-black p-2.5 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                {pwaTab === 'ios' ? (
                  <ol className="font-mono text-xs text-black space-y-1.5">
                    <li className="flex items-start gap-1.5">
                      <span className="font-black">1.</span>
                      <span>
                        Tap the{' '}
                        <span
                          className="inline-flex items-center justify-center bg-gray-100 border border-black rounded px-1.5 py-0.5 align-middle mx-0.5"
                          aria-label="three lines menu icon"
                        >
                          <svg
                            viewBox="0 0 16 14"
                            className="w-3.5 h-3 text-black"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          >
                            <line x1="2" y1="2.5" x2="14" y2="2.5" />
                            <line x1="2" y1="7" x2="14" y2="7" />
                            <line x1="2" y1="11.5" x2="9.5" y2="11.5" />
                          </svg>
                        </span>{' '}
                        menu next to the address bar, then tap{' '}
                        <strong className="inline-flex items-center gap-0.5">
                          <Share className="w-3.5 h-3.5 inline" /> Share
                        </strong>{' '}
                        <span className="text-gray-600">(or tap Share directly if shown)</span>.
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="font-black">2.</span>
                      <span>
                        Scroll down, tap <strong>“Add to Home Screen”</strong>, then tap{' '}
                        <strong>Add</strong>.
                      </span>
                    </li>
                  </ol>
                ) : (
                  <div className="space-y-2">
                    <ol className="font-mono text-xs text-black space-y-1">
                      <li className="flex items-start gap-1.5">
                        <span className="font-black">1.</span>
                        <span>Tap the <strong>⋮ Menu</strong> in Chrome’s top-right corner.</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="font-black">2.</span>
                        <span>Tap <strong>“Install app”</strong> or <strong>“Add to Home screen”</strong>.</span>
                      </li>
                    </ol>
                    {deferredPrompt && (
                      <button
                        type="button"
                        onClick={triggerNativeInstall}
                        className="min-h-[44px] w-full bg-yellow-300 border-2 border-black font-mono text-xs font-black uppercase shadow-[3px_3px_0_0_#000]"
                      >
                        Tap to Install App Now
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Crisp Home Screen App Icon Preview */}
              <div
                className="shrink-0 w-[94px] flex flex-col items-center"
                aria-label="Preview of Sasha & Gabriel app icon on Home Screen"
              >
                <div className="w-full rounded-lg border-2 border-black bg-gradient-to-b from-sky-400 via-sky-500 to-blue-600 p-2 flex flex-col items-center shadow-[2px_2px_0_0_#000]">
                  <div className="w-12 h-12 rounded-[12px] overflow-hidden shadow-md bg-[#F7C600]">
                    <img
                      src="/icon-192.png"
                      alt="Sasha & Gabriel Home Screen App Icon"
                      className="w-full h-full object-cover scale-110"
                    />
                  </div>
                  <span className="mt-1 font-sans text-[10px] font-semibold text-white tracking-tight text-center leading-tight whitespace-nowrap drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]">
                    Sasha &amp; Gabriel
                  </span>
                </div>
                <span className="mt-1 font-mono text-[9px] font-black uppercase text-center text-gray-700 leading-tight">
                  Saves as an app
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 1. "HAPPENING NEXT" DYNAMIC BANNER */}
        <section aria-label="Happening Next">
          {bannerState.mode !== 'complete' && bannerState.event ? (
            <div className="bg-yellow-300 border-4 border-black p-4 shadow-[8px_8px_0_0_#000]">
              <div className="flex items-center justify-between gap-2 mb-2">
                {bannerState.mode === 'now' ? (
                  <span className="inline-flex items-center gap-1.5 bg-green-400 text-black border-2 border-black px-2.5 py-1 font-mono text-xs font-black uppercase shadow-[2px_2px_0_0_#000]">
                    <span className="w-2.5 h-2.5 rounded-full bg-black animate-ping" />
                    Happening Now
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 bg-black text-yellow-300 border-2 border-black px-2.5 py-1 font-mono text-xs font-black uppercase">
                    <Clock className="w-3.5 h-3.5" />
                    Happening Next
                  </span>
                )}

                <span className="font-mono text-xs font-black text-black bg-white border-2 border-black px-2 py-0.5">
                  {bannerState.mode === 'now'
                    ? 'In Progress'
                    : formatRelativeStart(
                        Date.parse(bannerState.event.startISO),
                        effectiveNowMs
                      )}
                </span>
              </div>

              <h1 className="text-2xl font-black uppercase tracking-tight text-black leading-tight mb-2">
                {bannerState.event.title}
              </h1>

              <div className="bg-white border-2 border-black p-3 space-y-2 mb-3">
                <div className="flex items-start gap-2 font-mono text-xs font-bold text-black">
                  <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span>
                      {SCHEDULE_DAYS.find((d) => d.id === bannerState.event.dayId)?.shortLabel} •{' '}
                      {bannerState.event.displayTime}
                    </span>
                    {bannerState.event.shuttleTime && (
                      <div className="text-[11px] font-black text-purple-900 mt-0.5">
                        🚌 Bus / Shuttle: {bannerState.event.shuttleTime} ({bannerState.event.shuttleLocation})
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2 font-mono text-xs font-bold text-black">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-pink-600" />
                  <span>Meet: {bannerState.event.meetingPoint}</span>
                </div>

                {bannerState.event.dressCodeBadge && (
                  <div className="flex items-start gap-2 font-mono text-xs font-bold text-black">
                    <Shirt className="w-4 h-4 shrink-0 mt-0.5 text-purple-700" />
                    <span>Dress Code: {bannerState.event.dressCodeBadge}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {bannerLocation && (
                  <a
                    href={getGoogleMapsUrl(bannerLocation.lat, bannerLocation.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-black text-yellow-300 font-mono text-xs font-black uppercase px-3 py-2 border-2 border-black shadow-[3px_3px_0_0_#ffffff] active:translate-y-0.5 transition-all"
                  >
                    <Navigation className="w-4 h-4" />
                    Open in Maps
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleJumpToMapPin(bannerState.event.locationId)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-white text-black font-mono text-xs font-black uppercase px-3 py-2 border-2 border-black shadow-[3px_3px_0_0_#000] active:translate-y-0.5 transition-all"
                >
                  <MapPin className="w-4 h-4" />
                  View Pin
                </button>
              </div>

              {bannerState.followingEvent && (
                <div className="mt-3 pt-2 border-t-2 border-black font-mono text-xs font-bold text-black flex items-center justify-between gap-2">
                  <span className="truncate">
                    Up next: {bannerState.followingEvent.title}
                  </span>
                  <span className="shrink-0 font-black">
                    {bannerState.followingEvent.displayTime}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-pink-200 border-4 border-black p-5 shadow-[8px_8px_0_0_#000] space-y-3">
              <span className="inline-block bg-black text-yellow-300 px-2.5 py-1 font-mono text-xs font-black uppercase">
                Weekend Complete
              </span>
              <h1 className="text-2xl font-black uppercase text-black">
                Gracias for Celebrating With Us!
              </h1>
              <p className="font-mono text-xs font-bold text-black">
                Safe travels home or onward around Colombia! Don’t forget to drop your photos below.
              </p>
              <a
                href={WEEKEND_CONFIG.photoDropUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 bg-yellow-300 text-black font-mono text-xs font-black uppercase border-2 border-black shadow-[4px_4px_0_0_#000]"
              >
                <Camera className="w-4 h-4" />
                Open Shared Photo Drop
              </a>
            </div>
          )}
        </section>

        {/* 2. INTERACTIVE CARTAGENA MAP & CURATED PINS */}
        <section
          id="weekend-map"
          ref={mapSectionRef}
          className="space-y-3 scroll-mt-24"
          aria-label="Interactive Cartagena Map"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black uppercase tracking-tight text-black bg-cyan-300 border-2 border-black px-3 py-1 shadow-[4px_4px_0_0_#000] inline-block">
              Cartagena Map
            </h2>
            <span className="font-mono text-[11px] font-bold text-gray-700">
              {LOCATIONS.length} Curated Pins
            </span>
          </div>

          <CartagenaMap
            locations={LOCATIONS}
            activeCategory={activeMapCategory}
            onCategoryChange={setActiveMapCategory}
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
          />
        </section>

        {/* 3. COLLAPSIBLE WEEKEND SCHEDULE (JAN 15–17) */}
        <section className="space-y-3" aria-label="Weekend Schedule">
          <h2 className="text-2xl font-black uppercase tracking-tight text-black bg-pink-300 border-2 border-black px-3 py-1 shadow-[4px_4px_0_0_#000] inline-block">
            Weekend Schedule
          </h2>

          {/* Day-by-Day Tabs (44px+ touch targets) */}
          <div
            className="grid grid-cols-3 gap-2"
            role="tablist"
            aria-label="Select weekend day"
          >
            {SCHEDULE_DAYS.map((day) => {
              const isSelected = activeDayId === day.id;
              return (
                <button
                  key={day.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveDayId(day.id)}
                  className={`min-h-[44px] px-2 py-2 border-2 border-black font-mono text-xs font-black uppercase transition-all ${
                    isSelected
                      ? 'bg-black text-yellow-300 shadow-[3px_3px_0_0_#f472b6] -translate-y-0.5'
                      : 'bg-white text-black shadow-[2px_2px_0_0_#000]'
                  }`}
                >
                  {day.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="font-mono text-xs font-black uppercase text-gray-800 px-0.5">
            {SCHEDULE_DAYS.find((d) => d.id === activeDayId)?.fullLabel}
          </div>

          {/* Static Event Cards — critical info only (Time, Location & Dress Code) */}
          <div className="space-y-3">
            {dayEvents.map((event) => {
              const isBannerEvent = bannerState.event?.id === event.id;

              return (
                <div
                  key={event.id}
                  className={`border-4 border-black p-4 shadow-[6px_6px_0_0_#000] space-y-2.5 ${
                    event.colorClass || 'bg-white'
                  }`}
                >
                  {/* Status + Time */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 bg-black text-white font-mono text-xs font-bold px-2.5 py-1">
                      <Clock className="w-3.5 h-3.5" />
                      {event.displayTime}
                    </span>
                    {isBannerEvent && (
                      <span className="bg-yellow-300 text-black border border-black font-mono text-[10px] font-black uppercase px-1.5 py-0.5">
                        {bannerState.mode === 'now' ? 'Now' : 'Next'}
                      </span>
                    )}
                    {event.isOptional && (
                      <span className="bg-white text-black border border-black font-mono text-[10px] font-bold uppercase px-1.5 py-0.5">
                        Optional
                      </span>
                    )}
                  </div>

                  {/* Event Title */}
                  <h3 className="text-xl font-black uppercase text-black leading-tight">
                    {event.title}
                  </h3>

                  {/* Location & Dress Code */}
                  <div className="bg-white/95 border-2 border-black p-3 space-y-2">
                    <div className="flex items-start gap-2 font-mono text-xs font-bold text-black">
                      <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-pink-600" />
                      <span>Location: {event.meetingPoint}</span>
                    </div>
                    {event.dressCodeBadge && (
                      <div className="flex items-start gap-2 font-mono text-xs font-bold text-black">
                        <Shirt className="w-4 h-4 shrink-0 mt-0.5 text-purple-700" />
                        <span>Dress Code: {event.dressCodeBadge}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. ONE-TAP CONTACTS & WHATSAPP CONCIERGE */}
        <section className="space-y-3" aria-label="One-Tap Contacts and Concierge">
          <h2 className="text-2xl font-black uppercase tracking-tight text-black bg-green-300 border-2 border-black px-3 py-1 shadow-[4px_4px_0_0_#000] inline-block">
            Tap-to-Reach Concierge
          </h2>

          <div className="grid grid-cols-1 gap-3">
            {CONTACTS.map((contact) => {
              const Icon =
                contact.actionType === 'whatsapp'
                  ? MessageCircle
                  : contact.actionType === 'phone'
                  ? Phone
                  : Info;

              if (contact.actionType === 'emergency') {
                return (
                  <button
                    key={contact.id}
                    type="button"
                    onClick={() => setShowEmergencyModal(true)}
                    className={`min-h-[64px] w-full text-left border-4 border-black p-4 shadow-[5px_5px_0_0_#000] active:translate-y-0.5 transition-all flex items-center justify-between gap-3 ${contact.accentClass}`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-black uppercase text-black">
                        {contact.role}
                      </div>
                      <div className="text-lg font-black uppercase text-black leading-tight">
                        {contact.name}
                      </div>
                      <div className="font-mono text-xs font-bold text-black mt-0.5">
                        {contact.subtitle}
                      </div>
                    </div>
                    <span className="min-h-[44px] shrink-0 inline-flex items-center gap-1.5 bg-black text-white font-mono text-xs font-black uppercase px-3 py-2 border-2 border-black">
                      <Icon className="w-4 h-4" />
                      Open
                    </span>
                  </button>
                );
              }

              return (
                <a
                  key={contact.id}
                  href={contact.href}
                  target={contact.actionType === 'whatsapp' ? '_blank' : undefined}
                  rel={contact.actionType === 'whatsapp' ? 'noopener noreferrer' : undefined}
                  className={`min-h-[64px] w-full border-4 border-black p-4 shadow-[5px_5px_0_0_#000] active:translate-y-0.5 transition-all flex items-center justify-between gap-3 ${contact.accentClass}`}
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-black uppercase text-black">
                      {contact.role}
                    </div>
                    <div className="text-lg font-black uppercase text-black leading-tight">
                      {contact.name}
                    </div>
                    <div className="font-mono text-xs font-bold text-black mt-0.5 truncate">
                      {contact.phoneDisplay}
                    </div>
                  </div>
                  <span className="min-h-[44px] shrink-0 inline-flex items-center gap-1.5 bg-black text-yellow-300 font-mono text-xs font-black uppercase px-3 py-2 border-2 border-black">
                    <Icon className="w-4 h-4" />
                    {contact.actionType === 'whatsapp' ? 'WhatsApp' : 'Call'}
                  </span>
                </a>
              );
            })}
          </div>
        </section>

        {/* 5. CARTAGENA QUICK CHEAT SHEET + SHARED PHOTO DROP */}
        <section className="space-y-4" aria-label="Cartagena Quick Cheat Sheet">
          <h2 className="text-2xl font-black uppercase tracking-tight text-black bg-yellow-300 border-2 border-black px-3 py-1 shadow-[4px_4px_0_0_#000] inline-block">
            Cartagena Cheat Sheet
          </h2>

          <div className="space-y-2.5">
            {CHEAT_SHEET.map((item) => {
              const isOpen = Boolean(openCheatIds[item.id]);
              return (
                <div
                  key={item.id}
                  className="bg-white border-4 border-black shadow-[5px_5px_0_0_#000]"
                >
                  <button
                    type="button"
                    onClick={() => toggleCheatItem(item.id)}
                    aria-expanded={isOpen}
                    className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="bg-yellow-300 border border-black px-2 py-0.5 font-mono text-[10px] font-black uppercase shrink-0">
                        {item.badge}
                      </span>
                      <h3 className="text-lg font-black uppercase text-black truncate">
                        {item.title}
                      </h3>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-black shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-black shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t-2 border-black bg-[#FFFDF5] space-y-2">
                      {item.bullets.map((b, idx) => (
                        <p key={idx} className="font-mono text-xs text-black leading-relaxed">
                          {b.label && <strong className="uppercase">{b.label} </strong>}
                          {b.text}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Shared Photo Drop Prominent CTA Card */}
          <div className="bg-purple-200 border-4 border-black p-5 shadow-[7px_7px_0_0_#000] space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 bg-yellow-300 border-2 border-black flex items-center justify-center shadow-[2px_2px_0_0_#000] shrink-0">
                <Camera className="w-6 h-6 text-black" />
              </div>
              <div>
                <span className="font-mono text-[10px] font-black uppercase bg-white border border-black px-1.5 py-0.5">
                  Shared Weekend Album
                </span>
                <h3 className="text-xl font-black uppercase text-black leading-tight mt-0.5">
                  Shared Photo Drop
                </h3>
              </div>
            </div>
            <p className="font-mono text-xs font-bold text-black leading-relaxed">
              Snap a great Hora photo or group shot at the pool party? Drop your favorite moments into our shared album!
            </p>
            <a
              href={WEEKEND_CONFIG.photoDropUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 bg-black text-yellow-300 font-mono text-sm font-black uppercase px-4 py-3 border-2 border-black shadow-[4px_4px_0_0_#fff] active:translate-y-0.5 transition-all"
            >
              <Camera className="w-4 h-4" />
              <span>Upload & View Photos</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </section>

        {/* Footer & Subtle Dev "Preview Date/Time" Toggle */}
        <footer className="pt-4 border-t-4 border-black space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/"
              className="min-h-[44px] inline-flex items-center gap-1.5 bg-white border-2 border-black px-3 py-2 font-mono text-xs font-black uppercase shadow-[3px_3px_0_0_#000]"
            >
              <ArrowLeft className="w-4 h-4" />
              Main Site
            </Link>

            <button
              type="button"
              onClick={() => setShowPreviewControls((v) => !v)}
              className="min-h-[44px] inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 border-2 border-black px-3 py-2 font-mono text-[11px] font-bold uppercase text-black"
            >
              <CalendarClock className="w-4 h-4" />
              {showPreviewControls ? 'Hide Time Preview' : 'Preview Date/Time'}
            </button>
          </div>

          {showPreviewControls && (
            <div className="bg-white border-4 border-black p-4 shadow-[5px_5px_0_0_#000] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-black uppercase text-black">
                  Test “Happening Next” (Bogota UTC-5)
                </span>
                {previewDateTime && (
                  <button
                    type="button"
                    onClick={() => setPreviewDateTime('')}
                    className="min-h-[32px] bg-red-200 border border-black px-2 py-1 font-mono text-[10px] font-black uppercase"
                  >
                    Reset Live
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {PREVIEW_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setPreviewDateTime(preset.value)}
                    className={`min-h-[40px] px-2 py-1.5 border-2 border-black font-mono text-[11px] font-bold text-left ${
                      previewDateTime === preset.value
                        ? 'bg-black text-yellow-300'
                        : 'bg-yellow-50 text-black'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block font-mono text-[11px] font-bold uppercase text-gray-700 mb-1">
                  Custom Bogota Date/Time:
                </label>
                <input
                  type="datetime-local"
                  value={previewDateTime}
                  onChange={(e) => setPreviewDateTime(e.target.value)}
                  className="w-full min-h-[44px] border-2 border-black px-3 py-2 font-mono text-xs font-bold bg-white"
                />
              </div>
            </div>
          )}

          <p className="text-center font-mono text-[11px] font-bold text-gray-600">
            Sasha & Gabriel • Cartagena, Colombia • Jan 15–17, 2027
          </p>
        </footer>
      </div>

      {/* Local Emergency / Medical Info Modal */}
      {showEmergencyModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowEmergencyModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Local Emergency and Medical Information"
        >
          <div
            className="w-full max-w-[460px] bg-white border-4 border-black p-5 shadow-[10px_10px_0_0_#000] max-h-[88vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b-4 border-black pb-3">
              <div>
                <span className="bg-red-500 text-white font-mono text-[10px] font-black uppercase px-2 py-0.5 border border-black">
                  Emergency & Medical
                </span>
                <h3 className="text-2xl font-black uppercase text-black mt-1">
                  Cartagena Emergency Info
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEmergencyModal(false)}
                aria-label="Close emergency modal"
                className="min-w-[44px] min-h-[44px] bg-yellow-300 border-2 border-black flex items-center justify-center shadow-[2px_2px_0_0_#000]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {EMERGENCY_INFO.nationalNumbers.map((item) => (
                <a
                  key={item.number}
                  href={item.tel}
                  className="min-h-[48px] flex items-center justify-between bg-red-100 border-2 border-black px-3 py-2 font-mono text-xs font-black text-black"
                >
                  <span>{item.label}</span>
                  <span className="bg-black text-white px-2.5 py-1">
                    Call {item.number}
                  </span>
                </a>
              ))}
            </div>

            <div className="space-y-2">
              <div className="font-mono text-xs font-black uppercase text-black">
                Nearest Recommended Clinics / Hospitals
              </div>
              {EMERGENCY_INFO.hospitals.map((h) => (
                <div
                  key={h.name}
                  className="bg-gray-50 border-2 border-black p-3 space-y-1.5 font-mono text-xs"
                >
                  <div className="font-black text-black">{h.name}</div>
                  <div className="text-gray-800">{h.address}</div>
                  <div className="font-bold text-black">Tel: {h.phone}</div>
                  <a
                    href={h.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] inline-flex items-center gap-1.5 bg-black text-yellow-300 font-black uppercase px-3 py-1.5 border border-black"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Open in Google Maps
                  </a>
                </div>
              ))}
            </div>

            <div className="bg-blue-50 border-2 border-black p-3 space-y-1.5 font-mono text-xs text-black">
              <div className="font-black uppercase">{EMERGENCY_INFO.embassy.label}</div>
              <a
                href={EMERGENCY_INFO.embassy.tel}
                className="inline-block font-black underline"
              >
                Call {EMERGENCY_INFO.embassy.phone}
              </a>
              <p>{EMERGENCY_INFO.embassy.note}</p>
            </div>

            <button
              type="button"
              onClick={() => setShowEmergencyModal(false)}
              className="min-h-[48px] w-full bg-black text-yellow-300 font-mono text-sm font-black uppercase border-2 border-black"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default WeekendMode;

