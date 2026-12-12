import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Button from '../../components/Button';
import ProductImage from '../../components/ProductImage';
import ScreenMessage from '../../components/ScreenMessage';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { colors, TOUCH_SIZE } from '../../theme';
import { formatPrice } from '../../utils/format';

export default function CartScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, totalPrice, changeQuantity, removeFromCart, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <ScreenMessage
        text="Корзина пуста. Добавьте нужные запчасти из каталога."
        actionTitle="Перейти в каталог"
        onAction={() => router.navigate('/')}
      />
    );
  }

  function confirmClear() {
    Alert.alert('Очистить корзину?', 'Все товары будут удалены из корзины.', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Очистить', style: 'destructive', onPress: clearCart },
    ]);
  }

  function confirmRemove(productId: number, title: string) {
    Alert.alert('Удалить товар?', title, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => removeFromCart(productId),
      },
    ]);
  }

  function goToCheckout() {
    if (user) {
      router.push('/checkout');
    } else {
      router.push({ pathname: '/login', params: { next: '/checkout' } });
    }
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(line) => String(line.productId)}
        contentContainerStyle={styles.content}
        renderItem={({ item }) => (
          <View style={styles.line}>
            <ProductImage uri={item.product.image} size={64} />
            <View style={styles.info}>
              <Text style={styles.title} numberOfLines={2}>
                {item.product.title}
              </Text>
              <Text style={styles.price}>
                {formatPrice(item.product.price)} × {item.quantity} ={' '}
                {formatPrice(item.product.price * item.quantity)}
              </Text>
              <View style={styles.controls}>
                <RoundButton
                  icon="remove"
                  label="Уменьшить количество"
                  onPress={() => changeQuantity(item.productId, -1)}
                />
                <Text style={styles.quantity}>{item.quantity}</Text>
                <RoundButton
                  icon="add"
                  label="Увеличить количество"
                  disabled={item.quantity >= item.product.stock}
                  onPress={() => changeQuantity(item.productId, 1)}
                />
                <RoundButton
                  icon="trash-outline"
                  label="Удалить товар"
                  onPress={() => confirmRemove(item.productId, item.product.title)}
                />
              </View>
            </View>
          </View>
        )}
        ListFooterComponent={
          <Pressable onPress={confirmClear} style={styles.clearBtn}>
            <Text style={styles.clearText}>Очистить корзину</Text>
          </Pressable>
        }
      />

      <View style={styles.footer}>
        <Text style={styles.total}>Итого: {formatPrice(totalPrice)}</Text>
        <Button
          title={user ? 'Оформить заказ' : 'Войти и оформить'}
          onPress={goToCheckout}
        />
      </View>
    </View>
  );
}

function RoundButton({
  icon,
  label,
  onPress,
  disabled = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [
        styles.round,
        pressed && styles.roundPressed,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons name={icon} size={20} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  line: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  info: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  price: {
    fontSize: 14,
    color: colors.muted,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quantity: {
    fontSize: 16,
    fontWeight: '600',
    minWidth: 24,
    textAlign: 'center',
    color: colors.text,
  },
  round: {
    width: TOUCH_SIZE - 4,
    height: TOUCH_SIZE - 4,
    borderRadius: TOUCH_SIZE,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundPressed: {
    backgroundColor: colors.background,
  },
  disabled: {
    opacity: 0.4,
  },
  clearBtn: {
    alignSelf: 'center',
    minHeight: TOUCH_SIZE,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  clearText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    gap: 10,
    padding: 16,
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  total: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
});
