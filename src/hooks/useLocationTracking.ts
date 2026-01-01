import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface LocationData {
  lat: number;
  lng: number;
}

interface UseLocationTrackingOptions {
  bookingId: string;
  isProvider: boolean;
  enabled?: boolean;
}

// Optimized for faster updates
const LOCATION_UPDATE_INTERVAL = 1500; // 1.5 seconds minimum between updates
const LOCATION_CHANGE_THRESHOLD = 0.00005; // ~5 meters for more responsive tracking

export const useLocationTracking = ({ bookingId, isProvider, enabled = true }: UseLocationTrackingOptions) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [myLocation, setMyLocation] = useState<LocationData | null>(null);
  const [otherLocation, setOtherLocation] = useState<LocationData | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const lastUpdateRef = useRef<number>(0);
  const lastLocationRef = useRef<LocationData | null>(null);

  // Check if location has changed significantly
  const hasLocationChanged = useCallback((newLoc: LocationData): boolean => {
    if (!lastLocationRef.current) return true;
    const latDiff = Math.abs(newLoc.lat - lastLocationRef.current.lat);
    const lngDiff = Math.abs(newLoc.lng - lastLocationRef.current.lng);
    return latDiff > LOCATION_CHANGE_THRESHOLD || lngDiff > LOCATION_CHANGE_THRESHOLD;
  }, []);

  // Update my location in database with throttling
  const updateLocationInDb = useCallback(async (lat: number, lng: number) => {
    if (!user) return;

    const now = Date.now();
    const newLocation = { lat, lng };

    // Throttle updates and check if location changed significantly
    if (now - lastUpdateRef.current < LOCATION_UPDATE_INTERVAL) return;
    if (!hasLocationChanged(newLocation)) return;

    lastUpdateRef.current = now;
    lastLocationRef.current = newLocation;

    const updateData = isProvider
      ? {
          provider_latitude: lat,
          provider_longitude: lng,
          provider_location_updated_at: new Date().toISOString(),
        }
      : {
          client_latitude: lat,
          client_longitude: lng,
          client_location_updated_at: new Date().toISOString(),
        };

    // Fire and forget - don't await
    supabase
      .from('bookings')
      .update(updateData)
      .eq('id', bookingId)
      .then(({ error }) => {
        if (error) console.error('Failed to update location:', error);
      });
  }, [bookingId, isProvider, user, hasLocationChanged]);

  // Start tracking my location
  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      toast({
        title: "Location not supported",
        description: "Your browser doesn't support location services",
        variant: "destructive",
      });
      return;
    }

    setIsTracking(true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const newLocation = { lat: latitude, lng: longitude };
        setMyLocation(newLocation);
        updateLocationInDb(latitude, longitude);
      },
      (error) => {
        console.error('Geolocation error:', error);
        toast({
          title: "Location error",
          description: "Unable to get your location. Please enable location services.",
          variant: "destructive",
        });
        setIsTracking(false);
      },
      {
        enableHighAccuracy: false,
        timeout: 2000,
        maximumAge: 500, // Very frequent updates for real-time feel
      }
    );
  }, [toast, updateLocationInDb]);

  // Stop tracking
  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTracking(false);
  }, []);

  // Fetch initial booking data and subscribe to changes
  useEffect(() => {
    if (!enabled || !bookingId) return;

    const fetchBooking = async () => {
      const { data, error } = await supabase
        .from('bookings')
        .select('client_latitude, client_longitude, provider_latitude, provider_longitude')
        .eq('id', bookingId)
        .single();

      if (error) {
        console.error('Failed to fetch booking:', error);
        return;
      }

      if (data) {
        const clientLoc = data.client_latitude && data.client_longitude
          ? { lat: Number(data.client_latitude), lng: Number(data.client_longitude) }
          : null;
        const providerLoc = data.provider_latitude && data.provider_longitude
          ? { lat: Number(data.provider_latitude), lng: Number(data.provider_longitude) }
          : null;

        if (isProvider) {
          setOtherLocation(clientLoc);
          setMyLocation(providerLoc);
        } else {
          setOtherLocation(providerLoc);
          setMyLocation(clientLoc);
        }
      }
    };

    fetchBooking();

    // Subscribe to realtime updates
    const channel = supabase
      .channel(`booking-location-${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'bookings',
          filter: `id=eq.${bookingId}`,
        },
        (payload) => {
          const newData = payload.new as Record<string, unknown>;
          
          if (isProvider) {
            if (newData.client_latitude && newData.client_longitude) {
              setOtherLocation({
                lat: Number(newData.client_latitude),
                lng: Number(newData.client_longitude),
              });
            }
          } else {
            if (newData.provider_latitude && newData.provider_longitude) {
              setOtherLocation({
                lat: Number(newData.provider_latitude),
                lng: Number(newData.provider_longitude),
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [bookingId, isProvider, enabled]);

  // Auto-start tracking when enabled
  useEffect(() => {
    if (enabled && watchIdRef.current === null) {
      startTracking();
    }

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [enabled, startTracking]);

  return {
    myLocation,
    otherLocation,
    isTracking,
    startTracking,
    stopTracking,
  };
};
