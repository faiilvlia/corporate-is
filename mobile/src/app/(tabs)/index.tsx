import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as api from '../../api';
import ProductCard from '../../components/ProductCard';
import ScreenMessage from '../../components/ScreenMessage';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useGarage } from '../../context/GarageContext';
import { colors, TOUCH_SIZE } from '../../theme';
import type { Category, Product } from '../../types/api';

export default function CatalogScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { getQuantity } = useCart();
  const { cars, isCompatible } = useGarage();

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [onlyGarage, setOnlyGarage] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestSeqRef = useRef(0);

  const activeOnlyGarage = Boolean(user) && cars.length > 0 && onlyGarage;

  // Дебаунс поиска, чтобы не слать лишние запросы на каждую букву
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      setDebouncedSearch((prev) => {
        if (prev !== trimmed) {
          setStatus('loading');
        }
        return trimmed;
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let ignore = false;
    api
      .fetchCategories()
      .then((list) => {
        if (!ignore) {
          setCategories(list);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const loadPage = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' | 'more') => {
      const seq = ++requestSeqRef.current;
      if (mode === 'initial') {
        setStatus('loading');
        setError(null);
      } else if (mode === 'refresh') {
        setRefreshing(true);
        setError(null);
      } else {
        setLoadingMore(true);
      }

      try {
        const res = await api.fetchProducts({
          page: targetPage,
          search: debouncedSearch,
          category: selectedCategory,
          garage: activeOnlyGarage,
        });
        if (seq !== requestSeqRef.current) {
          return;
        }
        setProducts((prev) => (targetPage === 1 ? res.results : [...prev, ...res.results]));
        setPage(targetPage);
        setHasNext(res.next !== null);
        setTotalCount(res.count);
        setStatus('ready');
      } catch (err) {
        if (seq !== requestSeqRef.current) {
          return;
        }
        const message = err instanceof Error ? err.message : 'Не удалось загрузить каталог';
        if (mode === 'more') {
          setError(message);
        } else {
          setError(message);
          setStatus('error');
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [debouncedSearch, selectedCategory, activeOnlyGarage],
  );

  useEffect(() => {
    const seq = ++requestSeqRef.current;
    api
      .fetchProducts({
        page: 1,
        search: debouncedSearch,
        category: selectedCategory,
        garage: activeOnlyGarage,
      })
      .then((res) => {
        if (seq !== requestSeqRef.current) {
          return;
        }
        setProducts(res.results);
        setPage(1);
        setHasNext(res.next !== null);
        setTotalCount(res.count);
        setError(null);
        setStatus('ready');
      })
      .catch((err) => {
        if (seq !== requestSeqRef.current) {
          return;
        }
        const message = err instanceof Error ? err.message : 'Не удалось загрузить каталог';
        setError(message);
        setStatus('error');
      });
  }, [debouncedSearch, selectedCategory, activeOnlyGarage]);

  function handleLoadMore() {
    if (!hasNext || loadingMore || refreshing || status !== 'ready') {
      return;
    }
    loadPage(page + 1, 'more');
  }

  const listHeader = (
    <View style={styles.headerBox}>
      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Поиск запчасти, артикула или OEM..."
          placeholderTextColor={colors.muted}
          value={searchInput}
          onChangeText={setSearchInput}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        {searchInput.length > 0 ? (
          <Pressable
            onPress={() => setSearchInput('')}
            accessibilityLabel="Очистить поиск"
            hitSlop={8}
            style={styles.clearSearchBtn}
          >
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        <FilterChip
          label="Все"
          active={selectedCategory === ''}
          onPress={() => {
            if (selectedCategory !== '') {
              setStatus('loading');
              setSelectedCategory('');
            }
          }}
        />
        {categories.map((cat) => (
          <FilterChip
            key={cat.id}
            label={cat.name}
            active={selectedCategory === cat.slug}
            onPress={() => {
              setStatus('loading');
              setSelectedCategory((prev) => (prev === cat.slug ? '' : cat.slug));
            }}
          />
        ))}
      </ScrollView>

      {user && cars.length > 0 ? (
        <Pressable
          onPress={() => {
            setStatus('loading');
            setOnlyGarage((prev) => !prev);
          }}
          accessibilityRole="switch"
          accessibilityState={{ checked: activeOnlyGarage }}
          style={({ pressed }) => [
            styles.garageBanner,
            activeOnlyGarage && styles.garageBannerActive,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name="car-sport"
            size={18}
            color={activeOnlyGarage ? '#ffffff' : colors.primary}
          />
          <Text
            style={[styles.garageBannerText, activeOnlyGarage && styles.garageBannerTextActive]}
          >
            {activeOnlyGarage
              ? `Фильтр по гаражу: ${cars[0].brand} ${cars[0].model} (${cars[0].year})`
              : `Подобрать для моего гаража (${cars.length})`}
          </Text>
        </Pressable>
      ) : null}

      {status === 'ready' ? (
        <Text style={styles.countText}>Найдено запчастей: {totalCount}</Text>
      ) : null}
    </View>
  );

  if (status === 'loading') {
    return (
      <View style={styles.screen}>
        {listHeader}
        <ScreenMessage loading text="Загружаем каталог запчастей..." />
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={styles.screen}>
        {listHeader}
        <ScreenMessage
          text={error ?? 'Ошибка загрузки'}
          actionTitle="Повторить"
          onAction={() => loadPage(1, 'initial')}
        />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.listContent}
      data={products}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={listHeader}
      keyboardDismissMode="on-drag"
      refreshing={refreshing}
      onRefresh={() => loadPage(1, 'refresh')}
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.4}
      ListEmptyComponent={
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>По вашему запросу запчасти не найдены.</Text>
        </View>
      }
      ListFooterComponent={
        loadingMore ? (
          <View style={styles.footerLoader}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.footerLoaderText}>Загружаем ещё...</Text>
          </View>
        ) : error ? (
          <Pressable onPress={handleLoadMore} style={styles.footerError}>
            <Text style={styles.footerErrorText}>{error} · Нажмите, чтобы повторить</Text>
          </Pressable>
        ) : undefined
      }
      renderItem={({ item }) => (
        <ProductCard
          product={item}
          quantityInCart={getQuantity(item.id)}
          hasGarage={Boolean(user) && cars.length > 0}
          compatibleWithGarage={isCompatible(item)}
          onPress={() => router.push(`/product/${item.id}`)}
        />
      )}
    />
  );
}

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipActive,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  headerBox: {
    gap: 10,
    marginBottom: 4,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: TOUCH_SIZE,
    paddingHorizontal: 12,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    paddingVertical: 8,
  },
  clearSearchBtn: {
    padding: 4,
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    minHeight: TOUCH_SIZE - 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  chipTextActive: {
    color: '#ffffff',
  },
  garageBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: TOUCH_SIZE,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  garageBannerActive: {
    backgroundColor: colors.primary,
  },
  garageBannerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  garageBannerTextActive: {
    color: '#ffffff',
  },
  countText: {
    fontSize: 13,
    color: colors.muted,
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: colors.muted,
    textAlign: 'center',
  },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  footerLoaderText: {
    fontSize: 14,
    color: colors.muted,
  },
  footerError: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  footerErrorText: {
    fontSize: 14,
    color: colors.danger,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
