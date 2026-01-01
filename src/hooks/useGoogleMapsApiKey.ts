import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Global cache for API key to avoid multiple fetches
let cachedApiKey: string | null = null;
let fetchPromise: Promise<string> | null = null;

export const useGoogleMapsApiKey = () => {
  const [apiKey, setApiKey] = useState<string | null>(cachedApiKey);
  const [loading, setLoading] = useState(!cachedApiKey);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Already have cached key
    if (cachedApiKey) {
      setApiKey(cachedApiKey);
      setLoading(false);
      return;
    }

    // Already fetching, wait for that promise
    if (fetchPromise) {
      fetchPromise
        .then((key) => {
          setApiKey(key);
          setLoading(false);
        })
        .catch((err) => {
          setError(err.message);
          setLoading(false);
        });
      return;
    }

    // Start new fetch
    fetchPromise = (async () => {
      const { data, error } = await supabase.functions.invoke('get-google-maps-key');
      if (error) throw error;
      if (!data?.apiKey) throw new Error('API key not found');
      cachedApiKey = data.apiKey;
      return data.apiKey;
    })();

    fetchPromise
      .then((key) => {
        setApiKey(key);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Failed to load map');
        setLoading(false);
        fetchPromise = null; // Reset on error to allow retry
      });
  }, []);

  return { apiKey, loading, error };
};
