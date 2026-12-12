import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as api from '../../api';
import Button from '../../components/Button';
import ScreenMessage from '../../components/ScreenMessage';
import { colors } from '../../theme';
import type { Order } from '../../types/api';
import { formatDate, formatPrice } from '../../utils/format';

export default function OrderScreen() {
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>();
  const orderId = Number(id);
  const insets = useSafeAreaInsets();

  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!Number.isFinite(orderId) || orderId <= 0) {
      setError('Некорректный номер заказа');
      return;
    }
    setError(null);
    try {
      const data = await api.fetchOrder(orderId);
      setOrder(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить заказ');
    }
  }, [orderId]);

  useEffect(() => {
    if (!Number.isFinite(orderId) || orderId <= 0) {
      return;
    }
    let ignore = false;
    api
      .fetchOrder(orderId)
      .then((data) => {
        if (!ignore) {
          setOrder(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить заказ');
        }
      });
    return () => {
      ignore = true;
    };
  }, [orderId]);

  function handleCancel() {
    if (!order) {
      return;
    }
    Alert.alert(
      'Отменить заказ?',
      `Заказ №${order.id} будет отменён, а товары вернутся на склад.`,
      [
        { text: 'Нет', style: 'cancel' },
        {
          text: 'Отменить заказ',
          style: 'destructive',
          onPress: async () => {
            setCancelling(true);
            try {
              const updated = await api.cancelOrder(order.id);
              setOrder(updated);
            } catch (err) {
              Alert.alert(
                'Ошибка',
                err instanceof Error ? err.message : 'Не удалось отменить заказ',
              );
            } finally {
              setCancelling(false);
            }
          },
        },
      ],
    );
  }

  if (error) {
    return <ScreenMessage text={error} actionTitle="Повторить" onAction={loadOrder} />;
  }

  if (!order) {
    return <ScreenMessage loading text="Загружаем заказ..." />;
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen options={{ title: `Заказ №${order.id}` }} />

      {placed === '1' ? (
        <View style={styles.success}>
          <Text style={styles.successText}>Спасибо! Заказ оформлен.</Text>
        </View>
      ) : null}

      <Text style={styles.title}>Заказ №{order.id}</Text>
      <Text style={styles.status}>{order.status_display}</Text>
      <Text style={styles.muted}>{formatDate(order.created_at)}</Text>

      <View style={styles.card}>
        {order.items.map((item) => (
          <View key={item.product_id} style={styles.row}>
            <Text style={styles.itemTitle}>
              {item.title} × {item.quantity}
            </Text>
            <Text style={styles.itemPrice}>{formatPrice(item.price * item.quantity)}</Text>
          </View>
        ))}
        <View style={[styles.row, styles.totalRow]}>
          <Text style={styles.total}>Итого</Text>
          <Text style={styles.total}>{formatPrice(order.total_price)}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.muted}>Получатель</Text>
        <Text style={styles.value}>
          {order.full_name}, {order.phone}
        </Text>
        <Text style={styles.muted}>Адрес</Text>
        <Text style={styles.value}>{order.address}</Text>
        {order.comment ? (
          <>
            <Text style={styles.muted}>Комментарий</Text>
            <Text style={styles.value}>{order.comment}</Text>
          </>
        ) : null}
      </View>

      {order.can_be_cancelled ? (
        <View style={styles.cancelBox}>
          <Button
            title="Отменить заказ"
            variant="danger"
            onPress={handleCancel}
            loading={cancelling}
          />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    gap: 8,
  },
  success: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.successSoft,
  },
  successText: {
    color: colors.success,
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  status: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  muted: {
    fontSize: 14,
    color: colors.muted,
  },
  card: {
    padding: 14,
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  itemTitle: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  itemPrice: {
    fontSize: 15,
    color: colors.text,
  },
  totalRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 8,
  },
  total: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  value: {
    fontSize: 16,
    color: colors.text,
    marginBottom: 4,
  },
  cancelBox: {
    marginTop: 12,
  },
});
