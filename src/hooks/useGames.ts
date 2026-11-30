import { useEffect, useState } from 'react';
import type { Game } from '../types';
import { subscribeToGames } from '../services/gameService';

export function useGames() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeToGames(
      (items) => {
        setGames(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err instanceof Error ? err.message : 'Unable to load games.');
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  return { games, loading, error };
}
