import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { LOCATION_CATEGORIES } from '@/data/weekendData';

const CATEGORY_COLORS = {
  'Wedding Events': {
    bg: '#f472b6', // pink-400
    badgeClass: 'bg-pink-300 text-black',
    label: 'Event',
  },
  'Food & Drinks': {
    bg: '#fde047', // yellow-300
    badgeClass: 'bg-yellow-300 text-black',
    label: 'Food/Drink',
  },
  Sightseeing: {
    bg: '#22d3ee', // cyan-400
    badgeClass: 'bg-cyan-300 text-black',
    label: 'Sightseeing',
  },
  Essentials: {
    bg: '#86efac', // green-300
    badgeClass: 'bg-green-300 text-black',
    label: 'Essential',
  },
};

export const getGoogleMapsUrl = (lat, lng) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

const createNeobrutalistPin = (category, isSelected, index) => {
  const color = CATEGORY_COLORS[category]?.bg || '#fde047';
  const size = isSelected ? 38 : 30;
  const bg = isSelected ? '#000000' : color;
  const text = isSelected ? '#fde047' : '#000000';
  const border = isSelected ? '3px solid #fde047' : '3px solid #000000';
  const shadow = isSelected ? '4px 4px 0 0 #000000' : '2px 2px 0 0 #000000';

  return L.divIcon({
    className: 'custom-weekend-pin',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      background:${bg};
      color:${text};
      border:${border};
      box-shadow:${shadow};
      display:flex;
      align-items:center;
      justify-content:center;
      font-family:'Space Mono', monospace;
      font-weight:900;
      font-size:${isSelected ? '14px' : '12px'};
      border-radius:9999px;
      transition:transform 0.15s ease;
      transform:${isSelected ? 'scale(1.12)' : 'scale(1)'};
    ">${index + 1}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

const DEFAULT_ALL_CENTER = [10.3087, -75.6315];
const DEFAULT_ALL_ZOOM = 10;

const CartagenaMap = ({
  locations,
  activeCategory,
  onCategoryChange,
  selectedLocationId,
  onSelectLocation,
}) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const drawerRef = useRef(null);
  const cardRefs = useRef({});
  const hasInteractedRef = useRef(false);
  const prevSelectedIdRef = useRef(selectedLocationId);
  const skipNextSelectionPanRef = useRef(false);

  const filteredLocations =
    activeCategory === 'All'
      ? locations
      : locations.filter((loc) => loc.category === activeCategory);

  const fitMapToLocations = (map, locs, animate = true) => {
    if (!map || !locs || locs.length === 0) return;

    // Guard against fitting bounds before the mobile container has settled dimensions
    // (Leaflet's fitBounds on a 0x0 viewport collapses to maxZoom).
    const size = map.getSize();
    if (!size || size.x < 50 || size.y < 50) {
      map.setView(DEFAULT_ALL_CENTER, DEFAULT_ALL_ZOOM, { animate: false });
      return;
    }

    if (locs.length === 1) {
      map.setView([locs[0].lat, locs[0].lng], 15, { animate });
      return;
    }

    const bounds = L.latLngBounds(locs.map((loc) => [loc.lat, loc.lng]));
    map.fitBounds(bounds, { padding: [26, 26], maxZoom: 15, animate });
  };

  // Initialize Leaflet map once framed around ALL pins
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: DEFAULT_ALL_CENTER,
      zoom: DEFAULT_ALL_ZOOM,
      zoomControl: true,
      scrollWheelZoom: false, // Prevents trapping mobile vertical scroll
      attributionControl: true,
    });

    // Standard OpenStreetMap tiles (free, no API key required)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    map.invalidateSize({ animate: false });
    fitMapToLocations(map, locations, false);

    const handleSettledResize = () => {
      if (!mapInstanceRef.current) return;
      map.invalidateSize({ animate: false });
      if (!hasInteractedRef.current) {
        fitMapToLocations(map, locations, false);
      }
    };

    // Ensure proper tile sizing & centering after mobile/PWA layout settles
    const timer = setTimeout(handleSettledResize, 250);
    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleSettledResize);
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      clearTimeout(timer);
      if (resizeObserver) resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Re-render markers whenever filtered locations or selected ID changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    filteredLocations.forEach((loc, index) => {
      const isSelected = loc.id === selectedLocationId;
      const marker = L.marker([loc.lat, loc.lng], {
        icon: createNeobrutalistPin(loc.category, isSelected, index),
        zIndexOffset: isSelected ? 1000 : index,
      });

      marker.on('click', () => {
        hasInteractedRef.current = true;
        onSelectLocation(loc.id);
      });

      marker.addTo(layer);
    });
  }, [filteredLocations, selectedLocationId, onSelectLocation]);

  // Fit bounds when category changes so all points in that category are shown
  const prevCategoryRef = useRef(activeCategory);
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || filteredLocations.length === 0) return;

    if (prevCategoryRef.current === activeCategory) return;
    prevCategoryRef.current = activeCategory;

    if (!filteredLocations.some((l) => l.id === selectedLocationId)) {
      skipNextSelectionPanRef.current = true;
      onSelectLocation(filteredLocations[0].id);
    }

    fitMapToLocations(map, filteredLocations, true);
  }, [activeCategory, filteredLocations, selectedLocationId, onSelectLocation]);

  // Pan map & scroll horizontal card drawer ONLY when selectedLocationId explicitly changes
  useEffect(() => {
    if (prevSelectedIdRef.current === selectedLocationId) return;
    prevSelectedIdRef.current = selectedLocationId;

    if (!selectedLocationId) return;

    const drawerEl = drawerRef.current;
    const cardEl = cardRefs.current[selectedLocationId];
    if (drawerEl && cardEl) {
      const targetLeft =
        cardEl.offsetLeft - (drawerEl.clientWidth - cardEl.offsetWidth) / 2;
      drawerEl.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: 'smooth',
      });
    }

    if (skipNextSelectionPanRef.current) {
      skipNextSelectionPanRef.current = false;
      return;
    }

    hasInteractedRef.current = true;
    const selectedLoc = filteredLocations.find((l) => l.id === selectedLocationId);
    const map = mapInstanceRef.current;
    if (selectedLoc && map) {
      const targetZoom = selectedLoc.lat < 10.35 ? 12 : Math.max(map.getZoom(), 14);
      map.setView([selectedLoc.lat, selectedLoc.lng], targetZoom, { animate: true });
    }
  }, [selectedLocationId, filteredLocations]);

  const activeLocation =
    filteredLocations.find((l) => l.id === selectedLocationId) ||
    filteredLocations[0] ||
    null;

  return (
    <div className="space-y-3">
      {/* Category Filter Pills (44px+ touch targets) */}
      <div
        className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar"
        role="tablist"
        aria-label="Filter map locations"
      >
        {LOCATION_CATEGORIES.map((category) => {
          const isActive = activeCategory === category;
          const count =
            category === 'All'
              ? locations.length
              : locations.filter((l) => l.category === category).length;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                if (isActive) {
                  fitMapToLocations(mapInstanceRef.current, filteredLocations, true);
                } else {
                  onCategoryChange(category);
                }
              }}
              className={`min-h-[44px] px-3.5 py-2 border-2 border-black font-mono text-xs font-bold uppercase whitespace-nowrap transition-all shrink-0 ${
                isActive
                  ? 'bg-black text-yellow-300 shadow-[3px_3px_0_0_#f472b6] -translate-y-0.5'
                  : 'bg-white text-black shadow-[2px_2px_0_0_#000] active:translate-y-0.5'
              }`}
            >
              {category} ({count})
            </button>
          );
        })}
      </div>

      {/* Interactive Leaflet Map Container */}
      <div className="relative border-4 border-black bg-gray-100 shadow-[6px_6px_0_0_#000] overflow-hidden">
        <div
          ref={mapContainerRef}
          className="w-full h-[270px] z-10"
          aria-label="Interactive Cartagena map"
        />

        {/* Selected Pin Floating Quick Pill */}
        {activeLocation && (
          <div className="bg-black text-white px-3 py-2 border-t-4 border-black flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-yellow-300 shrink-0" />
              <span className="font-mono text-xs font-bold truncate">
                {activeLocation.name}
              </span>
            </div>
            <a
              href={
                activeLocation.googleMapsUrl ||
                getGoogleMapsUrl(activeLocation.lat, activeLocation.lng)
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 bg-yellow-300 text-black font-mono text-[11px] font-black uppercase px-2.5 py-1.5 border border-white shrink-0 min-h-[32px]"
            >
              <Navigation className="w-3 h-3" />
              Maps
            </a>
          </div>
        )}
      </div>

      {/* Synchronized Horizontal Swipeable Drawer */}
      <div className="pt-1">
        <div className="flex items-center justify-between mb-1.5 px-0.5">
          <span className="font-mono text-[11px] font-bold uppercase text-gray-700">
            Swipe pins ({filteredLocations.length})
          </span>
          <span className="font-mono text-[11px] text-gray-600">
            Tap card to center map →
          </span>
        </div>

        <div
          ref={drawerRef}
          className="relative flex gap-3 overflow-x-auto snap-x snap-mandatory pb-3 -mx-1 px-1"
        >
          {filteredLocations.map((loc, idx) => {
            const isSelected = loc.id === (activeLocation?.id || '');
            const catStyle = CATEGORY_COLORS[loc.category] || {
              badgeClass: 'bg-gray-200 text-black',
              label: loc.category,
            };

            return (
              <div
                key={loc.id}
                ref={(el) => {
                  cardRefs.current[loc.id] = el;
                }}
                onClick={() => onSelectLocation(loc.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectLocation(loc.id);
                  }
                }}
                className={`snap-center shrink-0 w-[84%] max-w-[340px] border-4 border-black p-4 transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-yellow-100 shadow-[6px_6px_0_0_#000] -translate-y-0.5'
                    : 'bg-white shadow-[4px_4px_0_0_#000]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 border border-black font-mono text-[10px] font-black uppercase ${catStyle.badgeClass}`}
                    >
                      <span>#{idx + 1}</span>
                      <span>•</span>
                      <span>{loc.subType || catStyle.label}</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-gray-700 truncate">
                      {loc.neighborhood}
                    </span>
                  </div>

                  <h4 className="text-lg font-black uppercase leading-tight text-black mb-1">
                    {loc.name}
                  </h4>
                  <p className="font-mono text-xs font-bold text-purple-900 mb-2">
                    {loc.shortTag}
                  </p>
                  <p className="font-mono text-xs text-black leading-relaxed mb-3">
                    {loc.tip}
                  </p>
                </div>

                <a
                  href={loc.googleMapsUrl || getGoogleMapsUrl(loc.lat, loc.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 bg-black hover:bg-gray-900 text-yellow-300 font-mono text-xs font-black uppercase px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_0_#f472b6] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CartagenaMap;

