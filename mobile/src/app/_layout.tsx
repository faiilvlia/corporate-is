import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { CartProvider, useCart } from '../context/CartContext';
import { GarageProvider } from '../context/GarageContext';
import { colors } from '../theme';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, status } = useAuth();
  const { loaded: cartLoaded } = useCart();
  const ready = status === 'ready' && cartLoaded;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="product/[id]" options={{ title: 'Запчасть' }} />
      <Stack.Screen
        name="login"
        options={{ presentation: 'modal', title: 'Вход в аккаунт' }}
      />
      <Stack.Screen
        name="register"
        options={{ presentation: 'modal', title: 'Регистрация' }}
      />
      <Stack.Protected guard={Boolean(user)}>
        <Stack.Screen name="checkout" options={{ title: 'Оформление заказа' }} />
        <Stack.Screen name="orders/[id]" options={{ title: 'Заказ' }} />
        <Stack.Screen name="garage" options={{ title: 'Мой гараж' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <GarageProvider>
          <CartProvider>
            <RootNavigator />
          </CartProvider>
        </GarageProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
