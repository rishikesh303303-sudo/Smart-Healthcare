'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Hospital, ViewMode } from './data';

export type MapPanelProps = {
  hospitals: Hospital[];
  activeId: number;
  onSelect: (hospital: Hospital) => void;
  onLocation: () => void;
  viewMode: ViewMode;
  onView: (mode: ViewMode) => void;
};

const BHOPAL_CENTER: [number, number] = [23.2599, 77.4126];

export default function MapPanel({
  hospitals,
  activeId,
  onSelect,
  onLocation,
  viewMode,
  onView,
}: MapPanelProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const markers = useRef<L.Marker[]>([]);

  // Map ek baar banega
  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const map = L.map(mapRef.current, { zoomControl: false }).setView(BHOPAL_CENTER, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(map);

    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  // List se map par wapas aane par size theek karo
  useEffect(() => {
    mapInstance.current?.invalidateSize();
  }, [viewMode]);

  // Hospital pins update karo
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;

    markers.current.forEach((marker) => marker.remove());

    markers.current = hospitals.map((hospital) => {
      const selected = hospital.id === activeId;
      const icon = L.divIcon({
        className: '',
        html: `<div class="custom-marker ${selected ? 'selected' : ''}"></div>`,
        iconSize: selected ? [40, 42] : [32, 38],
        iconAnchor: selected ? [20, 38] : [16, 34],
        popupAnchor: [0, -30],
      });

      const marker = L.marker(hospital.coords, { icon, title: hospital.name })
        .addTo(map)
        .bindPopup(
          `<div class="popup-name">${hospital.name}</div>
           <div class="popup-distance">${hospital.distance} km · ${hospital.type}</div>`,
        );

      marker.on('click', () => onSelect(hospital));
      return marker;
    });
  }, [hospitals, activeId, onSelect]);

  // Filter badle to saare visible pins screen par fit karo
  useEffect(() => {
    const map = mapInstance.current;
    if (!map || hospitals.length === 0) return;

    const bounds = L.latLngBounds(hospitals.map((hospital) => hospital.coords));
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
  }, [hospitals]);

  return (
    <div className="map-frame raised-surface">
      <div ref={mapRef} id="map" aria-label="Map of hospitals near Bhopal" />

      <div className="map-controls">
        <div className="map-mode" role="group" aria-label="Map or list">
          <button
            className={`map-mode-btn ${viewMode !== 'list' ? 'active' : ''}`}
            onClick={() => onView('split')}
            type="button"
          >
            <span>⌾</span>Map
          </button>
          <button
            className={`map-mode-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => onView('list')}
            type="button"
          >
            <span>☷</span>List
          </button>
        </div>
        <button
          className="current-location map-control-button"
          onClick={onLocation}
          type="button"
          aria-label="Use current location"
        >
          ➤
        </button>
      </div>

      <div className="map-zoom">
        <button onClick={() => mapInstance.current?.zoomIn()} type="button" aria-label="Zoom in">
          +
        </button>
        <button onClick={() => mapInstance.current?.zoomOut()} type="button" aria-label="Zoom out">
          −
        </button>
      </div>
    </div>
  );
}