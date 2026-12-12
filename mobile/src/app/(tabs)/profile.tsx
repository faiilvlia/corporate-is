import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import * as api from '../../api';
import Button from '../../components/Button';
import ScreenMessage from '../../components/ScreenMessage';
import { useAuth } from '../../context/AuthContext';
import { useGarage } from '../../context/GarageContext';
import { colors } from '../../theme';
import type { Order, User } from '../../types/api';
import { formatDate, formatPrice } from '../../utils/format';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  if (!user) {
    return (
      <View style={styles.guest}>
        <Text style={styles.guestText}>
          Войдите в аккаунт покупателя, чтобы управлять гаражом, оформлять заказы и видеть их
          историю.
        </Text>
        <Button title="Войти" onPress={() => router.push('/login')} />
        <Button
          title="Зарегистрироваться"
          variant="secondary"
          onPress={() => router.push('/register')}
        />
      </View>
    );
  }

  function confirmLogout() {
    Alert.alert('Выйти из аккаунта?', 'Для доступа к заказам потребуется войти снова.', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Выйти', style: 'destructive', onPress: logout },
    ]);
  }

  return <MyOrders user={user} onLogout={confirmLogout} />;
}

function MyOrders({ user, onLogout }: { user: User; onLogout: () => void }) {
  const router = useRouter();
  const { cars } = useGarage();

  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setStatus('loading');
    }
    setError(null);
    try {
      const data = await api.fetchOrders();
      setOrders(data);
      setStatus('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить заказы');
      setStatus('error');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadOrders(false);
    }, [loadOrders]),
  );

  const header = (
    <View style={styles.userBox}>
      <Text style={styles.userName}>{user.first_name || user.username}</Text>
      <Text style={styles.userLogin}>
        Логин: {user.username}
        {user.email ? ` · ${user.email}` : ''}
      </Text>

      <View style={styles.actions}>
        <Button
          title={`Мой гараж (${cars.length} авто)`}
          onPress={() => router.push('/garage')}
        />
        <Button title="Выйти" variant="secondary" onPress={onLogout} />
      </View>

      <Text style={styles.section}>Мои заказы</Text>
    </View>
  );

  if (status === 'loading') {
    return <ScreenMessage loading text="Загружаем профиль и заказы..." />;
  }

  if (status === 'error') {
    return (
      <ScreenMessage
        text={error ?? 'Ошибка загрузки'}
        actionTitle="Повторить"
        onAction={() => loadOrders(false)}
      />
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={orders}
      keyExtractor={(order) => String(order.id)}
      refreshing={refreshing}
      onRefresh={() => loadOrders(true)}
      ListHeaderComponent={header}
      ListEmptyComponent={<Text style={styles.empty}>Заказов пока нет</Text>}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => router.push(`/orders/${item.id}`)}
          style={({ pressed }) => [styles.order, pressed && styles.pressed]}
        >
          <View style={styles.orderRow}>
            <Text style={styles.orderTitle}>Заказ №{item.id}</Text>
            <Text style={styles.orderStatus}>{item.status_display}</Text>
          </View>
          <View style={styles.orderRow}>
            <Text style={styles.orderDate}>{formatDate(item.created_at)}</Text>
            <Text style={styles.orderTotal}>{formatPrice(item.total_price)}</Text>
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  guest: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: colors.background,
  },
  guestText: {
    fontSize: 16,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 22,
  },
  list: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    gap: 10,
  },
  userBox: {
    gap: 8,
    marginBottom: 4,
  },
  userName: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  userLogin: {
    fontSize: 14,
    color: colors.muted,
  },
  actions: {
    gap: 8,
    marginTop: 6,
  },
  section: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginTop: 14,
  },
  empty: {
    color: colors.muted,
    fontSize: 16,
  },
  order: {
    padding: 14,
    gap: 6,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.75,
  },
  orderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  orderStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  orderDate: {
    fontSize: 14,
    color: colors.muted,
  },
  orderTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
});
