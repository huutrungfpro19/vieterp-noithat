'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, ExternalLink, Layers, Loader2, Search } from 'lucide-react';

interface LocationMapPickerProps {
  lat: number;
  lng: number;
  radiusM: number;
  onChange: (lat: number, lng: number, resolvedAddress?: string) => void;
  height?: number;
}

type MapLayerMode = 'street' | 'satellite' | 'google';

function parseCoordsOrGoogleMapsUrl(input: string): { lat: number; lng: number } | null {
  const trimmed = input.trim();
  // Match @lat,lng in Google Maps URLs
  const atMatch = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    return { lat: Number(atMatch[1]), lng: Number(atMatch[2]) };
  }
  // Match ?q=lat,lng or ll=lat,lng
  const qMatch = trimmed.match(/[?&](?:q|ll|query)=(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)/);
  if (qMatch) {
    return { lat: Number(qMatch[1]), lng: Number(qMatch[2]) };
  }
  // Match plain "lat, lng"
  const plainMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (plainMatch) {
    const lat = Number(plainMatch[1]);
    const lng = Number(plainMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat, lng };
    }
  }
  return null;
}

export default function LocationMapPicker({
  lat,
  lng,
  radiusM,
  onChange,
  height = 260,
}: LocationMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const streetLayerRef = useRef<L.TileLayer | null>(null);
  const satLayerRef = useRef<L.TileLayer | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [layerMode, setLayerMode] = useState<MapLayerMode>('street');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 16,
      zoomControl: true,
    });

    const streetLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });

    const satLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri',
        maxZoom: 19,
      },
    );

    streetLayer.addTo(map);
    streetLayerRef.current = streetLayer;
    satLayerRef.current = satLayer;

    const pinIcon = L.divIcon({
      className: 'vieterp-map-pin',
      html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#DC2626;border:3px solid #FFFFFF;transform:rotate(-45deg);box-shadow:0 4px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#FFFFFF;transform:rotate(45deg);"></div></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    });

    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: pinIcon,
    }).addTo(map);

    const circle = L.circle([lat, lng], {
      radius: radiusM,
      color: '#4F46E5',
      weight: 2,
      fillColor: '#4F46E5',
      fillOpacity: 0.14,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      onChangeRef.current(nextLat, nextLng);
    });

    mapRef.current = map;
    markerRef.current = marker;
    circleRef.current = circle;

    // Ensure proper sizing inside popovers/modals
    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
  }, []);

  // Sync marker, circle, and pan when lat/lng/radiusM change
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    const circle = circleRef.current;
    if (!map || !marker || !circle) return;

    const current = marker.getLatLng();
    if (Math.abs(current.lat - lat) > 0.000001 || Math.abs(current.lng - lng) > 0.000001) {
      marker.setLatLng([lat, lng]);
      circle.setLatLng([lat, lng]);
      map.panTo([lat, lng], { animate: true });
    }
    circle.setRadius(Math.max(10, radiusM));
  }, [lat, lng, radiusM]);

  // Switch street / satellite layer
  useEffect(() => {
    const map = mapRef.current;
    const street = streetLayerRef.current;
    const sat = satLayerRef.current;
    if (!map || !street || !sat) return;
    if (layerMode === 'satellite') {
      if (map.hasLayer(street)) map.removeLayer(street);
      if (!map.hasLayer(sat)) sat.addTo(map);
    } else if (layerMode === 'street') {
      if (map.hasLayer(sat)) map.removeLayer(sat);
      if (!map.hasLayer(street)) street.addTo(map);
      setTimeout(() => map.invalidateSize(), 60);
    }
  }, [layerMode]);

  const handleSearchInputChange = (val: string) => {
    setSearchQuery(val);
    setSearchError(null);
    const directCoords = parseCoordsOrGoogleMapsUrl(val);
    if (directCoords) {
      const nextLat = Number(directCoords.lat.toFixed(6));
      const nextLng = Number(directCoords.lng.toFixed(6));
      onChange(nextLat, nextLng);
      mapRef.current?.setView([nextLat, nextLng], 17);
    }
  };

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearchError(null);

    const directCoords = parseCoordsOrGoogleMapsUrl(q);
    if (directCoords) {
      const nextLat = Number(directCoords.lat.toFixed(6));
      const nextLng = Number(directCoords.lng.toFixed(6));
      onChange(nextLat, nextLng);
      mapRef.current?.setView([nextLat, nextLng], 17);
      return;
    }

    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
      );
      const data = (await res.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
      }>;
      if (!data || data.length === 0) {
        setSearchError('Không tìm thấy địa điểm. Hãy thử nhập địa chỉ khác hoặc dán link Google Maps.');
        return;
      }
      const nextLat = Number(Number(data[0].lat).toFixed(6));
      const nextLng = Number(Number(data[0].lon).toFixed(6));
      onChange(nextLat, nextLng, data[0].display_name);
      mapRef.current?.setView([nextLat, nextLng], 17);
    } catch {
      setSearchError('Không thể tra cứu địa chỉ. Bạn có thể bấm trực tiếp lên bản đồ để ghim.');
    } finally {
      setSearching(false);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setSearchError('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    setSearchError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        onChange(nextLat, nextLng);
        mapRef.current?.setView([nextLat, nextLng], 17);
      },
      () => {
        setSearchError('Không lấy được vị trí hiện tại. Vui lòng cấp quyền định vị hoặc ghim trực tiếp trên bản đồ.');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {/* Search & Controls */}
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search
            size={13}
            style={{
              position: 'absolute',
              left: 9,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#94A3B8',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSearch();
              }
            }}
            placeholder="Tìm địa chỉ hoặc dán link Google Maps / tọa độ (lat, lng)..."
            style={{
              width: '100%',
              padding: '6px 10px 6px 28px',
              borderRadius: 7,
              border: '1px solid #CBD5E1',
              fontSize: 12,
              color: '#0F172A',
              background: '#FFFFFF',
              outline: 'none',
            }}
          />
        </div>
        <button
          type="button"
          onClick={() => void handleSearch()}
          disabled={searching}
          style={{
            padding: '6px 10px',
            borderRadius: 7,
            border: '1px solid #CBD5E1',
            background: '#F8FAFC',
            color: '#1E293B',
            fontSize: 11.5,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            whiteSpace: 'nowrap',
          }}
        >
          {searching ? <Loader2 size={12} /> : <Search size={12} />}
          Tìm
        </button>
        <button
          type="button"
          onClick={handleLocateMe}
          title="Lấy tọa độ hiện tại"
          style={{
            padding: '6px 8px',
            borderRadius: 7,
            border: '1px solid #CBD5E1',
            background: '#FFFFFF',
            color: '#4F46E5',
            fontSize: 11.5,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            whiteSpace: 'nowrap',
          }}
        >
          <Crosshair size={13} />
        </button>
      </div>

      {searchError && (
        <div style={{ fontSize: 11, color: '#B91C1C', padding: '2px 4px' }}>{searchError}</div>
      )}

      {/* Map Container */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height,
          borderRadius: 9,
          overflow: 'hidden',
          border: '1px solid #CBD5E1',
          background: '#E2E8F0',
        }}
      >
        <div
          ref={containerRef}
          style={{
            width: '100%',
            height: '100%',
            display: layerMode === 'google' ? 'none' : 'block',
          }}
        />
        {layerMode === 'google' && (
          <iframe
            title="Google Maps Preview"
            src={`https://maps.google.com/maps?q=${lat},${lng}&z=17&output=embed&hl=vi`}
            style={{ width: '100%', height: '100%', border: 'none' }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        )}

        {/* Map Layer Toggle + Open Google Maps */}
        <div
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 500,
            display: 'flex',
            gap: 4,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              background: 'rgba(255,255,255,0.95)',
              borderRadius: 6,
              border: '1px solid rgba(15,23,42,0.15)',
              padding: 2,
              boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
            }}
          >
            {(
              [
                { id: 'street', label: 'Bản đồ' },
                { id: 'satellite', label: 'Vệ tinh' },
                { id: 'google', label: 'Google Maps' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLayerMode(tab.id)}
                style={{
                  padding: '3px 7px',
                  borderRadius: 4,
                  border: 'none',
                  background: layerMode === tab.id ? '#4F46E5' : 'transparent',
                  color: layerMode === tab.id ? '#FFFFFF' : '#1E293B',
                  fontSize: 10.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                {tab.id === 'street' && <Layers size={10} />}
                {tab.label}
              </button>
            ))}
          </div>

          <a
            href={`https://www.google.com/maps?q=${lat},${lng}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: '4px 8px',
              borderRadius: 6,
              border: '1px solid rgba(15,23,42,0.15)',
              background: 'rgba(255,255,255,0.95)',
              color: '#2563EB',
              fontSize: 11,
              fontWeight: 600,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
            }}
            title="Mở vị trí này trên Google Maps"
          >
            <ExternalLink size={11} />
          </a>
        </div>

        {/* Bottom hint */}
        {layerMode !== 'google' && (
          <div
            style={{
              position: 'absolute',
              bottom: 8,
              left: 8,
              zIndex: 500,
              padding: '3px 8px',
              borderRadius: 6,
              background: 'rgba(15, 23, 42, 0.75)',
              color: '#FFFFFF',
              fontSize: 10.5,
              pointerEvents: 'none',
            }}
          >
            Nhấn lên bản đồ hoặc kéo ghim đỏ để chọn tọa độ • Vòng tròn = {radiusM}m
          </div>
        )}
      </div>
    </div>
  );
}
