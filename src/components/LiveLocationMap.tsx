import React, { useEffect, useRef, memo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LiveLocationMapProps {
  clientLocation?: { lat: number; lng: number } | null;
  providerLocation?: { lat: number; lng: number } | null;
  isProvider: boolean;
}

const defaultCenter = {
  lat: 31.5204,
  lng: 74.3587,
};

// Custom marker icons
const createClientIcon = () => L.divIcon({
  className: 'custom-marker',
  html: `<div style="
    width: 28px;
    height: 28px;
    background-color: #3b82f6;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const createProviderIcon = () => L.divIcon({
  className: 'custom-marker',
  html: `<div style="
    width: 28px;
    height: 28px;
    background-color: #22c55e;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const LiveLocationMap: React.FC<LiveLocationMapProps> = memo(({ clientLocation, providerLocation }) => {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const clientMarkerRef = useRef<L.Marker | null>(null);
  const providerMarkerRef = useRef<L.Marker | null>(null);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const center = clientLocation || providerLocation || defaultCenter;
    
    mapRef.current = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(mapRef.current);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update client marker
  useEffect(() => {
    if (!mapRef.current) return;

    if (clientLocation) {
      if (clientMarkerRef.current) {
        clientMarkerRef.current.setLatLng([clientLocation.lat, clientLocation.lng]);
      } else {
        clientMarkerRef.current = L.marker([clientLocation.lat, clientLocation.lng], {
          icon: createClientIcon(),
        })
          .addTo(mapRef.current)
          .bindPopup('Client');
      }
    } else if (clientMarkerRef.current) {
      clientMarkerRef.current.remove();
      clientMarkerRef.current = null;
    }
  }, [clientLocation]);

  // Update provider marker
  useEffect(() => {
    if (!mapRef.current) return;

    if (providerLocation) {
      if (providerMarkerRef.current) {
        providerMarkerRef.current.setLatLng([providerLocation.lat, providerLocation.lng]);
      } else {
        providerMarkerRef.current = L.marker([providerLocation.lat, providerLocation.lng], {
          icon: createProviderIcon(),
        })
          .addTo(mapRef.current)
          .bindPopup('Provider');
      }
    } else if (providerMarkerRef.current) {
      providerMarkerRef.current.remove();
      providerMarkerRef.current = null;
    }
  }, [providerLocation]);

  // Fit bounds when both markers exist
  useEffect(() => {
    if (!mapRef.current) return;

    if (clientLocation && providerLocation) {
      const bounds = L.latLngBounds(
        [clientLocation.lat, clientLocation.lng],
        [providerLocation.lat, providerLocation.lng]
      );
      mapRef.current.fitBounds(bounds, { padding: [50, 50] });
    } else if (clientLocation) {
      mapRef.current.setView([clientLocation.lat, clientLocation.lng], 15);
    } else if (providerLocation) {
      mapRef.current.setView([providerLocation.lat, providerLocation.lng], 15);
    }
  }, [clientLocation, providerLocation]);

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full"
      style={{ minHeight: '200px' }}
    />
  );
});

LiveLocationMap.displayName = 'LiveLocationMap';

export default LiveLocationMap;
