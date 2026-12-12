import Constants from 'expo-constants';

/**
 * Адрес Django REST API.
 * Приоритет:
 * 1) EXPO_PUBLIC_API_URL из .env.local (или eas.json при сборке APK);
 * 2) IP компьютера, с которого Expo Go загрузил JS-бандл (порт 8000).
 */
function guessApiUrl(): string {
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) {
    return 'http://127.0.0.1:8000';
  }
  const host = hostUri.split(':')[0];
  return `http://${host}:8000`;
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || guessApiUrl()).replace(/\/+$/, '');
