import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as api from '../../api';
import Button from '../../components/Button';
import Field from '../../components/Field';
import ProductImage from '../../components/ProductImage';
import ScreenMessage from '../../components/ScreenMessage';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useGarage } from '../../context/GarageContext';
import { colors, TOUCH_SIZE } from '../../theme';
import type { Product, Review } from '../../types/api';
import { formatDate, formatPrice } from '../../utils/format';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const productId = Number(id);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getQuantity, addToCart } = useCart();
  const { cars, isCompatible } = useGarage();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!Number.isFinite(productId) || productId <= 0) {
      setError('Некорректный идентификатор товара');
      setStatus('error');
      return;
    }
    setStatus('loading');
    setError(null);
    try {
      const [prod, revs] = await Promise.all([
        api.fetchProduct(productId),
        api.fetchProductReviews(productId, 1),
      ]);
      setProduct(prod);
      setReviews(revs.results);
      setStatus('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить товар');
      setStatus('error');
    }
  }, [productId]);

  useEffect(() => {
    if (!Number.isFinite(productId) || productId <= 0) {
      return;
    }
    let ignore = false;
    Promise.all([api.fetchProduct(productId), api.fetchProductReviews(productId, 1)])
      .then(([prod, revs]) => {
        if (!ignore) {
          setProduct(prod);
          setReviews(revs.results);
          setError(null);
          setStatus('ready');
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить товар');
          setStatus('error');
        }
      });
    return () => {
      ignore = true;
    };
  }, [productId]);

  async function submitReview() {
    if (!product) {
      return;
    }
    setReviewSubmitting(true);
    setReviewError(null);
    setReviewSuccess(null);
    try {
      await api.createProductReview(product.id, {
        rating,
        text: reviewText.trim(),
      });
      setReviewText('');
      setReviewSuccess('Отзыв отправлен на модерацию и появится после проверки менеджером.');
      const refreshed = await api.fetchProduct(product.id);
      setProduct(refreshed);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Не удалось отправить отзыв');
    } finally {
      setReviewSubmitting(false);
    }
  }

  if (status === 'loading') {
    return <ScreenMessage loading text="Загружаем карточку запчасти..." />;
  }

  if (status === 'error' || !product) {
    return (
      <ScreenMessage
        text={error ?? 'Товар не найден'}
        actionTitle="Повторить"
        onAction={loadData}
      />
    );
  }

  const quantity = getQuantity(product.id);
  const canAdd = product.stock > quantity;
  const hasGarage = Boolean(user) && cars.length > 0;
  const compatible = isCompatible(product);

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <Stack.Screen options={{ title: product.title }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.imageBox}>
          <ProductImage uri={product.image} size={220} />
        </View>

        <Text style={styles.category}>
          {product.category} · {product.manufacturer}
        </Text>
        <Text style={styles.title}>{product.title}</Text>
        <Text style={styles.sku}>
          Артикул: {product.sku}
          {product.oem_number ? ` · OEM: ${product.oem_number}` : ''}
        </Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatPrice(product.price)}</Text>
          <Text style={[styles.stock, product.stock === 0 && styles.outOfStock]}>
            {product.stock > 0 ? `В наличии: ${product.stock} шт.` : 'Нет в наличии'}
          </Text>
        </View>

        {hasGarage ? (
          <View
            style={[
              styles.compatBanner,
              compatible ? styles.compatOk : styles.compatWarn,
            ]}
          >
            <Ionicons
              name={compatible ? 'checkmark-circle' : 'alert-circle'}
              size={20}
              color={compatible ? colors.success : colors.danger}
            />
            <Text
              style={[
                styles.compatText,
                compatible ? styles.compatOkText : styles.compatWarnText,
              ]}
            >
              {compatible
                ? 'Деталь совместима с автомобилем из вашего гаража'
                : 'Внимание: деталь не совместима с автомобилями из вашего гаража'}
            </Text>
          </View>
        ) : null}

        {product.compat.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Совместимые автомобили</Text>
            <Text style={styles.bodyText}>
              {product.compat.map((item) => item.replace('_', ' ')).join(', ')}
            </Text>
          </View>
        ) : null}

        {product.description ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Описание</Text>
            <Text style={styles.bodyText}>{product.description}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.reviewsHeader}>
            <Text style={styles.sectionTitle}>Отзывы покупателей</Text>
            {product.avg_rating !== null ? (
              <View style={styles.ratingSummary}>
                <Ionicons name="star" size={16} color={colors.star} />
                <Text style={styles.ratingValue}>
                  {product.avg_rating.toFixed(1)} ({product.reviews_count})
                </Text>
              </View>
            ) : null}
          </View>

          {reviews.length === 0 ? (
            <Text style={styles.muted}>Пока нет одобренных отзывов.</Text>
          ) : (
            <View style={styles.reviewsList}>
              {reviews.map((rev) => (
                <View key={rev.id} style={styles.reviewItem}>
                  <View style={styles.reviewTop}>
                    <Text style={styles.reviewAuthor}>{rev.author_username}</Text>
                    <Text style={styles.reviewStars}>
                      {'★'.repeat(rev.rating)}
                      {'☆'.repeat(5 - rev.rating)}
                    </Text>
                  </View>
                  <Text style={styles.reviewDate}>{formatDate(rev.created_at)}</Text>
                  {rev.text ? <Text style={styles.bodyText}>{rev.text}</Text> : null}
                </View>
              ))}
            </View>
          )}

          {user ? (
            <View style={styles.reviewForm}>
              <Text style={styles.formSubtitle}>Оставить отзыв</Text>
              {!product.can_review ? (
                <Text style={styles.muted}>
                  Отзыв доступен покупателям, получившим этот товар в выполненном заказе (и ещё не
                  оставлявшим отзыв).
                </Text>
              ) : null}
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <Pressable
                    key={value}
                    onPress={() => setRating(value)}
                    accessibilityLabel={`Оценка ${value}`}
                    hitSlop={6}
                    style={styles.starBtn}
                  >
                    <Ionicons
                      name={value <= rating ? 'star' : 'star-outline'}
                      size={28}
                      color={colors.star}
                    />
                  </Pressable>
                ))}
              </View>
              <Field
                label="Комментарий"
                value={reviewText}
                onChangeText={setReviewText}
                placeholder="Поделитесь впечатлениями о детали"
                multiline
              />
              {reviewError ? <Text style={styles.errorText}>{reviewError}</Text> : null}
              {reviewSuccess ? <Text style={styles.successText}>{reviewSuccess}</Text> : null}
              <Button
                title="Отправить отзыв"
                variant="secondary"
                onPress={submitReview}
                loading={reviewSubmitting}
                disabled={reviewText.trim().length < 3}
              />
            </View>
          ) : (
            <Button
              title="Войдите, чтобы оставить отзыв"
              variant="secondary"
              onPress={() => router.push('/login')}
            />
          )}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button
          title={
            product.stock === 0
              ? 'Нет в наличии'
              : quantity > 0
                ? `Добавить ещё (в корзине ${quantity})`
                : 'В корзину'
          }
          onPress={() => addToCart(product)}
          disabled={!canAdd}
        />
        {quantity > 0 ? (
          <Button
            title="Перейти в корзину"
            variant="secondary"
            onPress={() => router.navigate('/cart')}
          />
        ) : null}
      </View>
    </KeyboardAvoidingView>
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
  imageBox: {
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  category: {
    fontSize: 13,
    color: colors.muted,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  sku: {
    fontSize: 13,
    color: colors.muted,
  },
  priceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  price: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  stock: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.success,
  },
  outOfStock: {
    color: colors.danger,
  },
  compatBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  compatOk: {
    backgroundColor: colors.successSoft,
  },
  compatWarn: {
    backgroundColor: colors.dangerSoft,
  },
  compatText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  compatOkText: {
    color: colors.success,
  },
  compatWarnText: {
    color: colors.danger,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  muted: {
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  reviewsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ratingSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  reviewsList: {
    gap: 10,
    marginTop: 4,
  },
  reviewItem: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: 4,
  },
  reviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewAuthor: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  reviewStars: {
    fontSize: 14,
    color: colors.star,
  },
  reviewDate: {
    fontSize: 12,
    color: colors.muted,
  },
  reviewForm: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: 10,
  },
  formSubtitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  starBtn: {
    minWidth: TOUCH_SIZE,
    minHeight: TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 14,
    color: colors.danger,
  },
  successText: {
    fontSize: 14,
    color: colors.success,
    fontWeight: '600',
  },
  footer: {
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
