import * as SecureStore from 'expo-secure-store';
import type { TokenPair } from '../types/api';

const ACCESS_KEY = 'veloce.access';
const REFRESH_KEY = 'veloce.refresh';

let accessCache: string | null = null;
let refreshCache: string | null = null;

export async function loadTokens(): Promise<boolean> {
  try {
    accessCache = await SecureStore.getItemAsync(ACCESS_KEY);
    refreshCache = await SecureStore.getItemAsync(REFRESH_KEY);
    return accessCache !== null || refreshCache !== null;
  } catch {
    accessCache = null;
    refreshCache = null;
    return false;
  }
}

export function getAccessToken(): string | null {
  return accessCache;
}

export function getRefreshToken(): string | null {
  return refreshCache;
}

export async function saveTokens(tokens: Partial<TokenPair>): Promise<void> {
  if (tokens.access) {
    accessCache = tokens.access;
    await SecureStore.setItemAsync(ACCESS_KEY, tokens.access);
  }
  if (tokens.refresh) {
    refreshCache = tokens.refresh;
    await SecureStore.setItemAsync(REFRESH_KEY, tokens.refresh);
  }
}

export async function clearTokens(): Promise<void> {
  accessCache = null;
  refreshCache = null;
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}
