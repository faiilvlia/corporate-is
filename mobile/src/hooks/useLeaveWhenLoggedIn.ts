import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export function useLeaveWhenLoggedIn(): string | undefined {
  const router = useRouter();
  const { user } = useAuth();
  const { next } = useLocalSearchParams<{ next?: string }>();

  useEffect(() => {
    if (!user) {
      return;
    }
    if (next) {
      router.replace(next as Href);
    } else {
      router.back();
    }
  }, [user, next, router]);

  return next;
}
