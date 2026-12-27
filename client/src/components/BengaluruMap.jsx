import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { 
  MapPin, 
  Navigation, 
  ExternalLink, 
  Layers, 
  Sparkles, 
  Route, 
  Compass, 
  Clock, 
  CheckCircle2,
  Crosshair,
} from 'lucide-react';
import L from 'leaflet';
import GoogleRouteModal from './GoogleRouteModal';
import { haversineDistanceKm } from '../algorithms/evSearchAlgorithms';

export default function BengaluruMap({ 
  facilities, 
  activeCategory, 
  onCategoryChange, 
  onOpenSeedModal,
  userLocation = { lat: 12.9716, lng: 77.5946, name: 'Central Bengaluru' },
  onGetCurrentLocation,
  gpsLoading,
  isBigMap = false,
  isCompact = false,
  evStationsOnly = false,
  petrolStationsOnly = false,
  nearbyFacilitiesOnly = false,
  showRadiusFilter = false,
  searchRadiusKm,
  focusedFacility = null,
  onLogSearch,
}) {
  const mapContainerRef = useRef(null);
  const routeCallbackName = `openGoogleRouteForFacility_${useId().replace(/:/g, '')}`;
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const userLocationLayerRef = useRef(null);
  const tileLayersRef = useRef({});
  const activeTileLayerRef = useRef(null);
  const stationsOnly = evStationsOnly || petrolStationsOnly;
  const stationsOnlyType = petrolStationsOnly ? 'petrol' : 'ev';

  const [mapStyle, setMapStyle] = useState('google'); // 'google', 'satellite', 'dark'
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);
  const [petrolBrandFilter, setPetrolBrandFilter] = useState('all');
  const [internalCategory, setInternalCategory] = useState(activeCategory || 'all');
  const [selectedRadiusKm, setSelectedRadiusKm] = useState(null); // null = All, or 1, 2, 5, 10

  const currentCategory = activeCategory !== undefined ? activeCategory : internalCategory;
  const handleCategorySelect = (catId) => {
    setInternalCategory(catId);
    if (onCategoryChange) {
      onCategoryChange(catId);
    }
    onLogSearch?.({
      query: `Map Filter: ${catId === 'all' ? 'All Stations' : catId.toUpperCase()}${Number.isFinite(activeRadiusKm) ? ` within ${activeRadiusKm} km` : ''}`,
      category: catId === 'petrol' ? 'petrol' : catId === 'ev' ? 'ev' : 'general',
      resultName: `Dashboard Map (${catId.toUpperCase()})`,
      resultArea: userLocation?.name || 'Bengaluru',
      meta: { category: catId, radiusKm: activeRadiusKm },
    });
  };

  const activeRadiusKm = Number.isFinite(searchRadiusKm) ? searchRadiusKm : selectedRadiusKm;

  const visibleFacilities = useMemo(() => {
    const allFacilities = facilities || [];

    if (nearbyFacilitiesOnly) return allFacilities;

    let list = allFacilities;

    if (stationsOnly) {
      list = list.filter((item) => item.type === stationsOnlyType);
    } else if (currentCategory !== 'all') {
      list = list.filter((item) => {
        if (item.type !== currentCategory) return false;
        if (currentCategory === 'petrol' && petrolBrandFilter !== 'all') {
          const itemBrand = item.brand || item.details?.brand;
          return itemBrand === petrolBrandFilter;
        }
        return true;
      });
    }

    const hasValidUserCoords = Number.isFinite(userLocation?.lat) && Number.isFinite(userLocation?.lng);

    if (Number.isFinite(activeRadiusKm) && activeRadiusKm > 0 && hasValidUserCoords) {
      list = list
        .map((item) => {
          if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) return null;
          const dist = haversineDistanceKm(userLocation.lat, userLocation.lng, item.lat, item.lng);
          return dist <= activeRadiusKm ? { ...item, _distKm: dist } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a._distKm - b._distKm);
      return list;
    }

    // No radius cap: keep map responsive when viewing huge city-wide datasets
    if (!stationsOnly && hasValidUserCoords) {
      const sortNearest = (items) =>
        [...items].sort(
          (a, b) =>
            haversineDistanceKm(userLocation.lat, userLocation.lng, a.lat, a.lng) -
            haversineDistanceKm(userLocation.lat, userLocation.lng, b.lat, b.lng)
        );

      if (currentCategory === 'all') {
        const evStations = sortNearest(list.filter((item) => item.type === 'ev')).slice(0, 35);
        const petrolStations = sortNearest(list.filter((item) => item.type === 'petrol')).slice(0, 35);
        const otherFacilities = list.filter((item) => item.type !== 'ev' && item.type !== 'petrol');
        return [...evStations, ...petrolStations, ...otherFacilities];
      }

      if (currentCategory === 'petrol' && petrolBrandFilter === 'all') {
        return sortNearest(list).slice(0, 120);
      }
    }

    return list;
  }, [
    facilities,
    currentCategory,
    petrolBrandFilter,
    stationsOnly,
    stationsOnlyType,
    nearbyFacilitiesOnly,
    activeRadiusKm,
    userLocation?.lat,
    userLocation?.lng,
  ]);

  const fitMapToStations = useCallback((location, radiusKm) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const stationCoordinates = visibleFacilities
      .filter((facility) => Number.isFinite(facility.lat) && Number.isFinite(facility.lng))
      .map((facility) => [facility.lat, facility.lng]);
    const bounds = L.latLngBounds(stationCoordinates);

    if (location && Number.isFinite(radiusKm) && Number.isFinite(location.lat) && Number.isFinite(location.lng)) {
      bounds.extend(L.latLng(location.lat, location.lng).toBounds(radiusKm * 2000));
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        padding: [28, 28],
        maxZoom: location ? 13 : 12,
      });
    }
  }, [visibleFacilities]);

  // Trigger Leaflet map invalidateSize so tiles fill the full expanded viewport
  useEffect(() => {
    if (mapInstanceRef.current) {
      setTimeout(() => {
        mapInstanceRef.current?.invalidateSize();
      }, 150);
    }
  }, [isBigMap]);

  // Bengaluru coordinates
  const BENGALURU_CENTER = [12.9716, 77.5946];

  // Category Configuration
  const categoryConfig = {
    ev: { color: '#f59e0b', bg: '#f59e0b', label: 'EV Station', icon: '⚡' },
    petrol: { color: '#ef4444', bg: '#dc2626', label: 'Petrol Pump', icon: '⛽' },
    hospital: { color: '#f43f5e', bg: '#e11d48', label: 'Hospital', icon: '➕' },
    metro: { color: '#3b82f6', bg: '#2563eb', label: 'Metro', icon: '🚇' },
    park: { color: '#10b981', bg: '#059669', label: 'Park', icon: '🌳' },
  };

  // Expose global callback for popup button
  useEffect(() => {
    window[routeCallbackName] = (facData) => {
      setSelectedFacility(facData);
      setIsRouteModalOpen(true);
    };
    return () => {
      delete window[routeCallbackName];
    };
  }, [routeCallbackName]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: BENGALURU_CENTER,
        zoom: 12,
        zoomControl: false,
        attributionControl: false,
        dragging: true,
        scrollWheelZoom: true,
        doubleClickZoom: true,
        touchZoom: true,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Define authentic tile layers
      const googleRoadmap = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: 'Google Maps',
      });

      const satelliteTiles = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18,
        attribution: 'Esri Satellite',
      });

      const googleHybrid = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        attribution: 'Google Hybrid',
      });

      tileLayersRef.current = {
        'google': googleRoadmap,
        'satellite': satelliteTiles,
        'hybrid': googleHybrid,
      };

      // Default to Google Roadmap as requested ("add the google map for that")
      googleRoadmap.addTo(map);
      activeTileLayerRef.current = googleRoadmap;

      // Bengaluru Boundary Ring in Golden / Amber
      const bengaluruRing = [
        [13.0600, 77.5400],
        [13.0800, 77.5900],
        [13.0500, 77.6600],
        [12.9900, 77.7200],
        [12.9400, 77.7300],
        [12.8700, 77.6800],
        [12.8500, 77.6000],
        [12.8900, 77.5200],
        [12.9400, 77.5000],
        [13.0100, 77.5100],
      ];

      L.polygon(bengaluruRing, {
        color: '#dc2626',
        weight: 2,
        opacity: 0.7,
        dashArray: '5, 6',
        fillColor: '#f59e0b',
        fillOpacity: 0.02,
      }).addTo(map);

      const markersGroup = L.layerGroup().addTo(map);
      markersLayerRef.current = markersGroup;
      mapInstanceRef.current = map;
    }
  }, []);

  // Update User GPS Location Marker & Pulsing Beacon on Map
  useEffect(() => {
    if (!mapInstanceRef.current || !userLocation?.lat || !userLocation?.lng) return;

    if (userLocationLayerRef.current) {
      mapInstanceRef.current.removeLayer(userLocationLayerRef.current);
    }

    const userGroup = L.layerGroup();

    // Accuracy Circle if GPS
    if (userLocation.isGPS) {
      L.circle([userLocation.lat, userLocation.lng], {
        radius: userLocation.accuracy || 350,
        color: '#38bdf8',
        fillColor: '#38bdf8',
        fillOpacity: 0.12,
        weight: 1.5,
      }).addTo(userGroup);
    }

    if (Number.isFinite(activeRadiusKm) && activeRadiusKm > 0) {
      L.circle([userLocation.lat, userLocation.lng], {
        radius: activeRadiusKm * 1000,
        color: '#f59e0b',
        fillColor: '#f59e0b',
        fillOpacity: 0.04,
        weight: 1.5,
        dashArray: '6, 6',
      }).addTo(userGroup);
    }

    // High-tech Pulsing User Marker
    const userGpsIcon = L.divIcon({
      className: 'custom-user-gps-pin',
      html: `
        <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; transform: translate(-50%, -50%); cursor: pointer;">
          <span style="position: absolute; width: 36px; height: 36px; border-radius: 50%; background: rgba(56, 189, 248, 0.45); animation: ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
          <span style="position: relative; width: 18px; height: 18px; border-radius: 50%; background: #0284c7; border: 3px solid #ffffff; box-shadow: 0 0 16px #38bdf8; display: flex; align-items: center; justify-content: center;">
            <span style="width: 6px; height: 6px; border-radius: 50%; background: #ffffff;"></span>
          </span>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });

    const userMarker = L.marker([userLocation.lat, userLocation.lng], {
      icon: userGpsIcon,
      zIndexOffset: 3000,
    });

    userMarker.bindPopup(`
      <div style="padding: 4px; text-align: center; font-family: sans-serif;">
        <div style="font-size: 10px; font-weight: 800; color: #38bdf8; text-transform: uppercase;">📍 Your Current Location</div>
        <div style="font-size: 13px; font-weight: 800; color: #ffffff; margin-top: 2px;">${userLocation.name || 'Live Position'}</div>
        <div style="font-size: 10.5px; color: #94a3b8; font-family: monospace; margin-top: 2px;">${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}</div>
        <div style="font-size: 10.5px; color: #34d399; margin-top: 4px; font-weight: 700;">${nearbyFacilitiesOnly ? 'Nearby search centered here' : 'All EV distances calculated from here'}</div>
      </div>
    `);

    userMarker.addTo(userGroup);
    userGroup.addTo(mapInstanceRef.current);
    userLocationLayerRef.current = userGroup;

    // Smoothly fly to user when GPS is activated
    if (userLocation.isGPS && !Number.isFinite(activeRadiusKm)) {
      mapInstanceRef.current.flyTo([userLocation.lat, userLocation.lng], 13.5, { duration: 1.2 });
    }
  }, [userLocation, activeRadiusKm]);

  const handleLocateMe = () => {
    if (onGetCurrentLocation) {
      onGetCurrentLocation();
      return;
    }
    if (mapInstanceRef.current && userLocation?.lat && userLocation?.lng) {
      mapInstanceRef.current.flyTo([userLocation.lat, userLocation.lng], 13.5, { duration: 1.2 });
    }
  };

  // Handle Map Style Switch
  const handleStyleChange = (styleKey) => {
    if (!mapInstanceRef.current || !tileLayersRef.current[styleKey]) return;

    if (activeTileLayerRef.current) {
      mapInstanceRef.current.removeLayer(activeTileLayerRef.current);
    }

    const nextLayer = tileLayersRef.current[styleKey];
    nextLayer.addTo(mapInstanceRef.current);
    activeTileLayerRef.current = nextLayer;
    setMapStyle(styleKey);
  };

  // Update Markers with calculated Distance (km) and Google Map Route button
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    visibleFacilities.forEach((fac) => {
      if (!fac.lat || !fac.lng) return;

      const conf = categoryConfig[fac.type] || categoryConfig.ev;
      const markerColor = fac.type === 'petrol' && (fac.brandColor || fac.details?.brandColor)
        ? fac.brandColor || fac.details.brandColor
        : conf.color;

      // Calculate distance in KM from user's location
      const distKm = haversineDistanceKm(
        userLocation.lat,
        userLocation.lng,
        fac.lat,
        fac.lng
      );
      const estMins = Math.max(3, Math.round((distKm / 22) * 60));

      const customIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `
          <div style="
            background: radial-gradient(circle, ${markerColor} 30%, #000 100%);
            border: 2px solid #ffffff;
            box-shadow: 0 0 14px ${markerColor}, 0 2px 6px rgba(0,0,0,0.8);
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            cursor: pointer;
            transform: translate(-50%, -50%);
          ">
            <span>${conf.icon}</span>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([fac.lat, fac.lng], { icon: customIcon });

      const facEncoded = encodeURIComponent(JSON.stringify({
        ...fac,
        distanceKm: distKm,
        estimatedTravelTimeMins: estMins,
      }));

      // High-End Clean Popup HTML with Distance, Destination, and Google Map Trigger
      const popupHtml = `
        <div style="min-width: 240px; padding: 4px; font-family: sans-serif;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
            <span style="font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 2px 7px; border-radius: 9999px; background: ${markerColor}25; color: ${markerColor}; border: 1px solid ${markerColor}50;">
              ${fac.type === 'petrol' && (fac.brand || fac.details?.brand) ? fac.brand || fac.details.brand : conf.label}
            </span>
            <span style="font-size: 11px; color: #fbbf24; font-weight: 700;">★ ${fac.rating || 4.8}</span>
          </div>

          <h4 style="font-weight: 800; font-size: 13.5px; color: #ffffff; margin: 0 0 3px 0; line-height: 1.25;">
            ${fac.name}
          </h4>

          ${fac.details?.operator || (fac.type === 'petrol' && fac.brand) ? `
            <div style="font-size: 10.5px; color: #f59e0b; font-weight: 600; margin-bottom: 4px;">
              ${fac.type === 'petrol' ? '⛽' : '⚡'} ${fac.details?.operator || fac.brand} ${fac.details?.chargerType ? '• ' + fac.details.chargerType : ''}
            </div>
          ` : ''}

          ${fac.type === 'petrol' && (fac.brand || fac.details?.brand) ? `
            <div style="font-size: 10.5px; color: #94a3b8; margin-bottom: 5px; display: flex; align-items: center; justify-content: space-between;">
              <span>Petrol ₹${fac.pricePetrol || fac.details?.pricePetrol || '—'} • Diesel ₹${fac.priceDiesel || fac.details?.priceDiesel || '—'}</span>
              ${(fac.hasCNG || fac.details?.hasCNG) ? `<span style="font-size: 9px; font-weight: 800; background: rgba(16,185,129,0.25); color: #34d399; border: 1px solid rgba(16,185,129,0.5); padding: 1px 5px; border-radius: 4px;">CNG</span>` : ''}
            </div>
          ` : ''}

          <p style="font-size: 11px; color: #cbd5e1; margin: 0 0 8px 0; line-height: 1.35;">
            ${fac.address || fac.area}
          </p>

          <!-- Distance & Travel Time Badge -->
          <div style="display: flex; align-items: center; justify-content: space-between; background: rgba(0,0,0,0.5); padding: 5px 8px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.08); margin-bottom: 8px;">
            <div style="display: flex; align-items: center; gap: 4px;">
              <span style="font-size: 11px; color: #94a3b8;">Distance:</span>
              <strong style="color: #38bdf8; font-size: 12px; font-weight: 800;">${distKm} km</strong>
            </div>
            <div style="display: flex; align-items: center; gap: 4px;">
              <span style="font-size: 11px; color: #94a3b8;">Est. Drive:</span>
              <strong style="color: #34d399; font-size: 12px; font-weight: 800;">~${estMins} mins</strong>
            </div>
          </div>

          <!-- Clean Google Map Action Button -->
          <button
            onclick="window['${routeCallbackName}'](JSON.parse(decodeURIComponent('${facEncoded}')))"
            style="
              width: 100%;
              background: linear-gradient(135deg, #dc2626 0%, #ea580c 50%, #f59e0b 100%);
              color: #ffffff;
              border: none;
              border-radius: 8px;
              padding: 7px 10px;
              font-size: 11.5px;
              font-weight: 800;
              cursor: pointer;
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 6px;
              box-shadow: 0 2px 10px rgba(245,158,11,0.3);
            "
          >
            <span>🧭 View Google Map & Route (${distKm} km)</span>
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml, { maxWidth: 280 });
      marker.on('click', () => {
        setSelectedFacility({
          ...fac,
          distanceKm: distKm,
          estimatedTravelTimeMins: estMins,
        });
      });

      markersLayerRef.current.addLayer(marker);
    });
  }, [visibleFacilities, userLocation, routeCallbackName, nearbyFacilitiesOnly]);

  useEffect(() => {
    if (stationsOnly) fitMapToStations();
  }, [stationsOnly, fitMapToStations]);

  useEffect(() => {
    if (nearbyFacilitiesOnly || Number.isFinite(activeRadiusKm)) {
      fitMapToStations(userLocation, activeRadiusKm);
    }
  }, [
    nearbyFacilitiesOnly,
    fitMapToStations,
    userLocation.lat,
    userLocation.lng,
    activeRadiusKm,
  ]);

  const handleRadiusSelect = (km) => {
    setSelectedRadiusKm(km);
    if (km === null && mapInstanceRef.current && userLocation?.lat && userLocation?.lng) {
      mapInstanceRef.current.flyTo([userLocation.lat, userLocation.lng], 12, { duration: 0.8 });
    }
    if (km !== null) {
      onLogSearch?.({
        query: `Within ${km} km (${currentCategory === 'all' ? 'All Stations' : currentCategory.toUpperCase()})`,
        category: currentCategory === 'petrol' ? 'petrol' : currentCategory === 'ev' ? 'ev' : 'general',
        resultName: `Radius filter: ${km} km`,
        resultArea: userLocation?.name || 'Bengaluru',
        distanceKm: km,
        meta: { category: currentCategory, radiusKm: km },
      });
    }
  };

  useEffect(() => {
    if ((!stationsOnly && !nearbyFacilitiesOnly && !showRadiusFilter) || !focusedFacility || !mapInstanceRef.current) return;
    if (!Number.isFinite(focusedFacility.lat) || !Number.isFinite(focusedFacility.lng)) return;

    const map = mapInstanceRef.current;
    map.flyTo([focusedFacility.lat, focusedFacility.lng], 14, { duration: 0.6 });

    const marker = markersLayerRef.current?.getLayers().find((layer) => {
      const position = layer.getLatLng();
      return position.lat === focusedFacility.lat && position.lng === focusedFacility.lng;
    });
    marker?.openPopup();
  }, [focusedFacility, stationsOnly, nearbyFacilitiesOnly, showRadiusFilter]);

  const categories = useMemo(() => {
    const base = [
      { id: 'all', label: 'All' },
      { id: 'ev', label: '⚡ EV' },
      { id: 'petrol', label: '⛽ Petrol' },
    ];
    if ((facilities || []).some((f) => f.type === 'hospital')) {
      base.push({ id: 'hospital', label: '➕ Hospitals' });
    }
    if ((facilities || []).some((f) => f.type === 'metro')) {
      base.push({ id: 'metro', label: '🚇 Metro' });
    }
    return base;
  }, [facilities]);

  const radiusOptions = [
    { value: null, label: 'All' },
    { value: 1, label: '1 km' },
    { value: 2, label: '2 km' },
    { value: 5, label: '5 km' },
    { value: 10, label: '10 km' },
  ];

  const mapHeightClass = isBigMap
    ? 'h-[640px] md:h-[700px] lg:h-[750px]'
    : isCompact
      ? 'h-[400px] md:h-[440px]'
      : 'h-[490px]';

  return (
    <div className={`glass-panel rounded-3xl overflow-hidden border border-white/[0.08] bg-[#0d1017]/95 shadow-2xl flex flex-col relative transition-all duration-300 ${mapHeightClass}`}>
      {/* Map Card Header with Google Map Switcher */}
      <div className="p-3.5 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5 bg-[#111520]/90 z-10">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-red-600/20 border border-red-500/40 text-red-400">
            <MapPin className="w-4 h-4 text-red-500" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white tracking-wide">
                {nearbyFacilitiesOnly
                  ? 'Nearby Places'
                  : petrolStationsOnly
                    ? 'Bengaluru Petrol Stations'
                  : evStationsOnly
                    ? 'Bengaluru EV Charging Stations'
                    : 'Bengaluru City Map'}
              </h3>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                Google Maps Active
              </span>
            </div>
            <p className="text-[10px] text-gray-400">
              {nearbyFacilitiesOnly
                ? `${visibleFacilities.length} results within ${searchRadiusKm} km • Drag to move, scroll to zoom`
                : stationsOnly
                ? `All ${visibleFacilities.length} ${petrolStationsOnly ? 'petrol' : 'EV'} stations • Drag to move, scroll to zoom`
                : Number.isFinite(activeRadiusKm)
                  ? `Showing ${visibleFacilities.length} ${currentCategory === 'all' ? 'stations' : currentCategory.toUpperCase() + ' stations'} within ${activeRadiusKm} km of you`
                  : `Showing ${visibleFacilities.length} stations • Filter by distance (1–10 km) or EV / Petrol`}
            </p>
          </div>
        </div>

        {/* View Switcher: Google Map / Satellite / Hybrid + Locate Me */}
        <div className="flex items-center gap-2">
          {(stationsOnly || nearbyFacilitiesOnly) && (
            <button
              onClick={() => (
                nearbyFacilitiesOnly
                  ? fitMapToStations(userLocation, searchRadiusKm)
                  : fitMapToStations()
              )}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold border border-amber-500/30 bg-black/60 text-amber-300 hover:bg-amber-500/10 flex items-center gap-1.5 transition cursor-pointer"
              title={nearbyFacilitiesOnly ? 'Fit map to nearby results' : 'Show all Bengaluru stations'}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{nearbyFacilitiesOnly ? 'Fit results' : 'Fit all'}</span>
            </button>
          )}

          {/* Locate Me / GPS Button */}
          <button
            onClick={handleLocateMe}
            disabled={gpsLoading}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer shadow-md disabled:cursor-wait disabled:opacity-70 ${
              userLocation?.isGPS
                ? 'bg-sky-950/80 border-sky-400 text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                : 'bg-black/60 hover:bg-black/80 border-amber-500/30 text-amber-300 hover:border-amber-400'
            }`}
            title="Use my current GPS location to calculate distances"
          >
            <Compass className={`w-3.5 h-3.5 ${userLocation?.isGPS ? 'text-sky-400' : 'text-amber-400'}`} />
            <span>{gpsLoading ? 'Locating...' : userLocation?.isGPS ? '📍 GPS Active' : '📍 Use My Location'}</span>
          </button>

          <div className="flex items-center bg-black/60 p-1 rounded-xl border border-white/10 text-xs font-semibold">
            <button
              onClick={() => handleStyleChange('google')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                mapStyle === 'google'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <span>🗺️ Google Map</span>
            </button>

            <button
              onClick={() => handleStyleChange('hybrid')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                mapStyle === 'hybrid'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <span>🛰️ Google Hybrid</span>
            </button>

            <button
              onClick={() => handleStyleChange('satellite')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                mapStyle === 'satellite'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <span>🌌 Dark Night</span>
            </button>
          </div>

          {/* Category Filters */}
          {!stationsOnly && !nearbyFacilitiesOnly && (
            <div className="flex items-center gap-1 bg-black/60 p-1 rounded-xl border border-white/10">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => handleCategorySelect(cat.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    currentCategory === cat.id
                      ? 'bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-md'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Distance Radius Filter Bar (1km, 2km, 5km, 10km, All) + Quick EV/Petrol Count */}
      {(showRadiusFilter || !stationsOnly) && !nearbyFacilitiesOnly && (
        <div className="px-3.5 py-2 bg-[#0b0e16] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs z-10 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mr-1 flex items-center gap-1">
              <span>📍 Distance:</span>
            </span>
            {radiusOptions.map((opt) => {
              const isSelected = activeRadiusKm === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => handleRadiusSelect(opt.value)}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer border ${
                    isSelected
                      ? 'bg-sky-500/20 text-sky-300 border-sky-400/60 shadow-[0_0_12px_rgba(56,189,248,0.25)]'
                      : 'bg-white/[0.04] text-gray-400 hover:text-white border-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <span className="text-[11px] text-gray-400 font-medium">
            Matches: <strong className="text-amber-300">{visibleFacilities.length}</strong>
            {Number.isFinite(activeRadiusKm) ? ` within ${activeRadiusKm} km` : ' across Bengaluru'}
          </span>
        </div>
      )}

      {/* Petrol Brand Selector Bar (Active when Petrol Category is selected) */}
      {!nearbyFacilitiesOnly && currentCategory === 'petrol' && (
        <div className="px-3.5 py-2 bg-[#0a0c13] border-b border-white/[0.08] flex items-center gap-1.5 overflow-x-auto text-[11px] z-10 shrink-0">
          <span className="text-gray-400 font-bold uppercase tracking-wider text-[10px] shrink-0 mr-1 flex items-center gap-1">
            <span>⛽ Brand Filter:</span>
          </span>
          {(() => {
            const petrols = (facilities || []).filter(f => f.type === 'petrol');
            const getBrand = (s) => s.brand || s.details?.brand;
            const brandCounts = {
              'all': petrols.length,
              'Indian Oil': petrols.filter(s => getBrand(s) === 'Indian Oil').length,
              'Hindustan Petroleum (HP)': petrols.filter(s => getBrand(s) === 'Hindustan Petroleum (HP)').length,
              'Bharat Petroleum (BPCL)': petrols.filter(s => getBrand(s) === 'Bharat Petroleum (BPCL)').length,
              'Shell': petrols.filter(s => getBrand(s) === 'Shell').length,
              'Jio-bp': petrols.filter(s => getBrand(s) === 'Jio-bp').length,
              'Nayara Energy': petrols.filter(s => getBrand(s) === 'Nayara Energy').length,
            };
            return [
              { id: 'all', label: `All Brands (${brandCounts['all']})` },
              { id: 'Indian Oil', label: `Indian Oil (${brandCounts['Indian Oil']})`, color: '#ea580c' },
              { id: 'Hindustan Petroleum (HP)', label: `HP (${brandCounts['Hindustan Petroleum (HP)']})`, color: '#3b82f6' },
              { id: 'Bharat Petroleum (BPCL)', label: `BPCL (${brandCounts['Bharat Petroleum (BPCL)']})`, color: '#eab308' },
              { id: 'Shell', label: `Shell (${brandCounts['Shell']})`, color: '#ef4444' },
              { id: 'Jio-bp', label: `Jio-bp (${brandCounts['Jio-bp']})`, color: '#0284c7' },
              { id: 'Nayara Energy', label: `Nayara (${brandCounts['Nayara Energy']})`, color: '#0d9488' },
            ].map((b) => (
              <button
                key={b.id}
                onClick={() => setPetrolBrandFilter(b.id)}
                className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap cursor-pointer text-xs ${
                  petrolBrandFilter === b.id
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/60 shadow-sm'
                    : 'text-gray-400 hover:text-white bg-white/[0.04]'
                }`}
              >
                <span style={{ color: b.color || 'inherit' }}>{b.label}</span>
              </button>
            ));
          })()}
        </div>
      )}

      {/* Map Container */}
      <div className="flex-1 min-h-0 w-full relative">
        <div ref={mapContainerRef} className="absolute inset-0 z-0" />

        {/* Empty Radius Notice */}
        {visibleFacilities.length === 0 && Number.isFinite(activeRadiusKm) && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-[#121622]/95 border border-amber-500/40 rounded-xl px-3.5 py-2 text-xs text-gray-200 flex items-center gap-2.5 shadow-xl">
            <span>No {currentCategory === 'all' ? 'stations' : currentCategory.toUpperCase()} found within {activeRadiusKm} km.</span>
            <button
              type="button"
              onClick={() => handleRadiusSelect(activeRadiusKm < 5 ? 5 : null)}
              className="px-2 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold border border-amber-500/40 cursor-pointer"
            >
              {activeRadiusKm < 5 ? 'Try 5 km' : 'Show All'}
            </button>
          </div>
        )}

        {/* Selected Station Floating Quick-Action Bar */}
        {selectedFacility && (
          <div className="absolute top-3 left-3 right-3 sm:left-auto sm:right-3 z-20 bg-[#121622]/95 backdrop-blur-md border-2 border-amber-500/50 rounded-xl p-3 shadow-2xl max-w-sm flex items-center justify-between gap-3 animate-fade-in">
            <div className="min-w-0">
              <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-wider block">
                Selected Destination
              </span>
              <h5 className="text-xs font-extrabold text-white truncate">{selectedFacility.name}</h5>
              <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                <span className="text-sky-400 font-extrabold">{selectedFacility.distanceKm || 2.4} km</span>
                <span className="text-gray-500">•</span>
                <span className="text-emerald-400 font-semibold">~{selectedFacility.estimatedTravelTimeMins || 7} mins</span>
              </div>
            </div>

            <button
              onClick={() => setIsRouteModalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs font-bold shrink-0 shadow-md flex items-center gap-1 transition cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Route & KM</span>
            </button>
          </div>
        )}

        {/* Legend Overlay at Bottom Left */}
        <div className="absolute bottom-3 left-3 z-10 bg-black/85 backdrop-blur-md border border-white/10 rounded-xl p-2.5 text-[11px] space-y-1.5 shadow-2xl pointer-events-auto">
          {nearbyFacilitiesOnly ? (
            <div className="flex items-center gap-2 text-gray-300">
              <span className="w-3 h-3 rounded-full bg-sky-400 inline-block shadow-[0_0_8px_#38bdf8]"></span>
              <span>Nearby Places ({visibleFacilities.length})</span>
            </div>
          ) : petrolStationsOnly ? (
            <div className="flex items-center gap-2 text-gray-300">
              <span className="w-3 h-3 rounded-full bg-red-500 inline-block shadow-[0_0_8px_#ef4444]"></span>
              <span>Petrol Pumps ({visibleFacilities.filter(f => f.type === 'petrol').length})</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-gray-300">
              <span className="w-3 h-3 rounded-full bg-amber-400 inline-block shadow-[0_0_8px_#f59e0b]"></span>
              <span>EV Stations ({(facilities || []).filter(f => f.type === 'ev' && (!Number.isFinite(activeRadiusKm) || haversineDistanceKm(userLocation.lat, userLocation.lng, f.lat, f.lng) <= activeRadiusKm)).length})</span>
            </div>
          )}
          {!stationsOnly && !nearbyFacilitiesOnly && (
            <>
              <div className="flex items-center gap-2 text-gray-300">
                <span className="w-3 h-3 rounded-full bg-red-600 inline-block shadow-[0_0_8px_#dc2626]"></span>
                <span>Petrol Pumps ({(facilities || []).filter(f => f.type === 'petrol' && (!Number.isFinite(activeRadiusKm) || haversineDistanceKm(userLocation.lat, userLocation.lng, f.lat, f.lng) <= activeRadiusKm)).length})</span>
              </div>
              {(facilities || []).some(f => f.type === 'hospital') && (
                <div className="flex items-center gap-2 text-gray-300">
                  <span className="w-3 h-3 rounded-full bg-rose-500 inline-block shadow-[0_0_8px_#f43f5e]"></span>
                  <span>Hospitals</span>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Google Maps Route & Destination Modal */}
      <GoogleRouteModal
        isOpen={isRouteModalOpen}
        onClose={() => setIsRouteModalOpen(false)}
        destination={selectedFacility}
        userLocation={userLocation}
        onGetCurrentLocation={onGetCurrentLocation}
        gpsLoading={gpsLoading}
      />
    </div>
  );
}
