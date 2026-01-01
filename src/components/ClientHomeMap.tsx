import React, { useCallback, useState, useEffect, useRef, memo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, Search, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ServiceIcon, type ServiceType } from '@/components/ServiceIcon';
import { useNavigate } from 'react-router-dom';
import { ClientNavBar } from '@/components/ClientNavBar';
import { MapSkeleton } from '@/components/MapSkeleton';

const defaultCenter = {
  lat: 31.5204,
  lng: 74.3587,
};

const serviceCategories: ServiceType[] = [
  "plumber",
  "electrician",
  "carpenter",
  "painter",
  "hvac",
  "handyman",
];

const recentLocations = [
  { name: "Home", address: "Your saved home address" },
  { name: "Office", address: "Your saved work address" },
];

// Custom user location marker
const createUserIcon = () => L.divIcon({
  className: 'user-location-marker',
  html: `
    <div style="position: relative;">
      <div style="
        position: absolute;
        width: 50px;
        height: 50px;
        background-color: rgba(59, 130, 246, 0.2);
        border: 1px solid rgba(59, 130, 246, 0.3);
        border-radius: 50%;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
      "></div>
      <div style="
        width: 20px;
        height: 20px;
        background-color: #3b82f6;
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      "></div>
    </div>
  `,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

export function ClientHomeMap() {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedService, setSelectedService] = useState<ServiceType | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isMapReady, setIsMapReady] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapRef.current = L.map(containerRef.current, {
      center: [defaultCenter.lat, defaultCenter.lng],
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(mapRef.current);

    setIsMapReady(true);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Get user's live location - optimized for speed
  useEffect(() => {
    if (!navigator.geolocation) return;

    setIsLocating(true);
    let watchId: number | null = null;

    // Get initial position immediately - use cached location for instant response
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(loc);
        setIsLocating(false);
        
        if (mapRef.current) {
          mapRef.current.setView([loc.lat, loc.lng], 15);
        }
      },
      () => {
        setUserLocation(defaultCenter);
        setIsLocating(false);
      },
      { enableHighAccuracy: false, timeout: 1000, maximumAge: 60000 }
    );

    // Watch position with aggressive update settings
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      undefined,
      { enableHighAccuracy: false, timeout: 2000, maximumAge: 500 }
    );

    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  // Update user marker
  useEffect(() => {
    if (!mapRef.current || !userLocation) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng]);
    } else {
      userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserIcon(),
      }).addTo(mapRef.current);
    }
  }, [userLocation]);

  const centerOnUser = useCallback(() => {
    if (mapRef.current && userLocation) {
      mapRef.current.setView([userLocation.lat, userLocation.lng], 16);
    }
  }, [userLocation]);

  const handleServiceSelect = useCallback((type: ServiceType) => {
    setSelectedService(type);
    navigate(`/services?type=${type}`);
  }, [navigate]);

  return (
    <div className="h-screen w-full relative overflow-hidden bg-background">
      {/* Fullscreen Map - z-0 to stay behind overlays */}
      <div className={`absolute inset-0 z-0 transition-opacity duration-300 ${isMapReady ? 'opacity-100' : 'opacity-0'}`}>
        <div ref={containerRef} className="w-full h-full" />
      </div>

      {/* Show skeleton while map loads */}
      {!isMapReady && (
        <div className="absolute inset-0 z-0">
          <MapSkeleton fullScreen />
        </div>
      )}

      {/* Navigation Bar */}
      <ClientNavBar />

      {/* Center on User Button */}
      <Button
        variant="ghost"
        size="icon"
        className="absolute bottom-[320px] right-4 z-30 bg-card/80 backdrop-blur-sm rounded-full w-12 h-12 shadow-lg transition-transform active:scale-95"
        onClick={centerOnUser}
        disabled={isLocating}
      >
        {isLocating ? (
          <div className="w-5 h-5 border-2 border-muted-foreground/30 border-t-primary rounded-full animate-spin" />
        ) : (
          <Navigation className="h-5 w-5" />
        )}
      </Button>

      {/* Bottom Sheet */}
      <div className="absolute bottom-0 left-0 right-0 z-30">
        <div className="bg-card rounded-t-3xl shadow-2xl border-t border-border">
          {/* Drag Handle */}
          <div className="flex justify-center py-3">
            <div className="w-12 h-1 bg-muted-foreground/30 rounded-full" />
          </div>

          {/* Service Categories */}
          <div className="px-4 pb-4">
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide scroll-smooth">
              {serviceCategories.map((type) => (
                <button
                  key={type}
                  onClick={() => handleServiceSelect(type)}
                  className={`flex flex-col items-center min-w-[80px] p-3 rounded-xl transition-all duration-200 active:scale-95 ${
                    selectedService === type
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/50 hover:bg-muted'
                  }`}
                >
                  <div className="w-10 h-10 flex items-center justify-center mb-1">
                    <ServiceIcon type={type} size="sm" showLabel={false} />
                  </div>
                  <span className="text-xs font-medium capitalize">{type}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Search Input */}
          <div className="px-4 pb-4">
            <button
              onClick={() => navigate('/services')}
              className="w-full flex items-center gap-3 bg-muted/50 rounded-2xl px-4 py-4 text-left transition-colors active:bg-muted"
            >
              <Search className="w-5 h-5 text-muted-foreground" />
              <span className="text-muted-foreground">Where to & for how much?</span>
            </button>
          </div>

          {/* Recent Locations */}
          <div className="px-4 pb-6 space-y-2">
            {recentLocations.map((location, index) => (
              <button
                key={index}
                onClick={() => navigate('/services')}
                className="w-full flex items-center gap-4 p-3 hover:bg-muted/50 rounded-xl transition-colors active:scale-[0.98]"
              >
                <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                  <Clock className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-foreground">{location.name}</p>
                  <p className="text-sm text-muted-foreground">{location.address}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
