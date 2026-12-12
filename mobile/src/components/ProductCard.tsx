import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, TOUCH_SIZE } from '../theme';
import type { Product } from '../types/api';
import { formatPrice } from '../utils/format';
import ProductImage from './ProductImage';

interface ProductCardProps {
  product: Product;
  quantityInCart: number;
  hasGarage: boolean;
  compatibleWithGarage: boolean;
  onPress: () => void;
}

export default function ProductCard({
  product,
  quantityInCart,
  hasGarage,
  compatibleWithGarage,
  onPress,
}: ProductCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <ProductImage uri={product.image} size={82} />
      <View style={styles.body}>
        <Text style={styles.meta} numberOfLines={1}>
          {product.category} · {product.manufacturer}
        </Text>
        <Text style={styles.title} numberOfLines={2}>
          {product.title}
        </Text>
        <Text style={styles.sku}>Артикул: {product.sku}</Text>

        <View style={styles.badges}>
          {product.avg_rating !== null ? (
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={13} color={colors.star} />
              <Text style={styles.ratingText}>
                {product.avg_rating.toFixed(1)} ({product.reviews_count})
              </Text>
            </View>
          ) : null}

          {hasGarage ? (
            <View
              style={[
                styles.compatBadge,
                compatibleWithGarage ? styles.compatOk : styles.compatWarn,
              ]}
            >
              <Text
                style={[
                  styles.compatText,
                  compatibleWithGarage ? styles.compatOkText : styles.compatWarnText,
                ]}
              >
                {compatibleWithGarage ? 'Подходит к гаражу' : 'Не для вашего авто'}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.footer}>
          <Text style={styles.price}>{formatPrice(product.price)}</Text>
          {quantityInCart > 0 ? (
            <View style={styles.inCartBadge}>
              <Text style={styles.inCartText}>В корзине: {quantityInCart}</Text>
            </View>
          ) : (
            <Text style={[styles.stock, product.stock === 0 && styles.outOfStock]}>
              {product.stock > 0 ? `В наличии: ${product.stock}` : 'Нет в наличии'}
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    minHeight: TOUCH_SIZE,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.78,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  meta: {
    fontSize: 12,
    color: colors.muted,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  sku: {
    fontSize: 12,
    color: colors.muted,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.warning,
  },
  compatBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  compatOk: {
    backgroundColor: colors.successSoft,
  },
  compatWarn: {
    backgroundColor: colors.dangerSoft,
  },
  compatText: {
    fontSize: 12,
    fontWeight: '600',
  },
  compatOkText: {
    color: colors.success,
  },
  compatWarnText: {
    color: colors.danger,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  price: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  stock: {
    fontSize: 13,
    color: colors.success,
  },
  outOfStock: {
    color: colors.danger,
  },
  inCartBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  inCartText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
});
