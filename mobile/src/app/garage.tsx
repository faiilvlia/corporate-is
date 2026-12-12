import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as api from '../api';
import Button from '../components/Button';
import Field from '../components/Field';
import FormScreen from '../components/FormScreen';
import { useGarage } from '../context/GarageContext';
import { colors, TOUCH_SIZE } from '../theme';
import type { CarBrand, CarModel } from '../types/api';

export default function GarageScreen() {
  const { cars, addCar, removeCar } = useGarage();

  const [brands, setBrands] = useState<CarBrand[]>([]);
  const [models, setModels] = useState<CarModel[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<CarModel | null>(null);
  const [year, setYear] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    api
      .fetchCarBrands()
      .then((list) => {
        if (!ignore) {
          setBrands(list);
          if (list.length > 0) {
            setSelectedBrand(list[0].name);
          }
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedBrand) {
      return;
    }
    let ignore = false;
    api
      .fetchCarModels(selectedBrand)
      .then((list) => {
        if (!ignore) {
          setModels(list);
          setSelectedModel(list[0] ?? null);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [selectedBrand]);

  async function handleAdd() {
    if (!selectedModel) {
      setError('Выберите модель автомобиля');
      return;
    }
    const parsedYear = Number(year.trim());
    if (!Number.isInteger(parsedYear) || parsedYear < 1900) {
      setError('Укажите корректный год выпуска (например, 2018)');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await addCar(selectedModel.id, parsedYear);
      setYear('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось добавить автомобиль');
    } finally {
      setSubmitting(false);
    }
  }

  function confirmDelete(id: number, title: string) {
    Alert.alert('Удалить автомобиль из гаража?', title, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeCar(id);
          } catch (err) {
            Alert.alert(
              'Ошибка',
              err instanceof Error ? err.message : 'Не удалось удалить автомобиль',
            );
          }
        },
      },
    ]);
  }

  return (
    <FormScreen>
      <Text style={styles.sectionTitle}>Мои автомобили</Text>
      {cars.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.muted}>
            В гараже пока нет автомобилей. Добавьте свой автомобиль для подбора совместимых
            запчастей.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {cars.map((car) => (
            <View key={car.id} style={styles.carCard}>
              <View style={styles.carInfo}>
                <Text style={styles.carTitle}>
                  {car.brand} {car.model}
                </Text>
                <Text style={styles.muted}>
                  Год выпуска: {car.year} (модельный ряд {car.year_from}–{car.year_to})
                </Text>
              </View>
              <Pressable
                onPress={() => confirmDelete(car.id, `${car.brand} ${car.model} (${car.year})`)}
                accessibilityLabel={`Удалить ${car.brand} ${car.model}`}
                hitSlop={8}
                style={styles.deleteBtn}
              >
                <Ionicons name="trash-outline" size={22} color={colors.danger} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>Добавить автомобиль</Text>

        <Text style={styles.label}>Марка</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {brands.map((brand) => (
            <Pressable
              key={brand.id}
              onPress={() => setSelectedBrand(brand.name)}
              style={[styles.chip, selectedBrand === brand.name && styles.chipActive]}
            >
              <Text
                style={[styles.chipText, selectedBrand === brand.name && styles.chipTextActive]}
              >
                {brand.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.label}>Модель</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {models.map((model) => (
            <Pressable
              key={model.id}
              onPress={() => setSelectedModel(model)}
              style={[styles.chip, selectedModel?.id === model.id && styles.chipActive]}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedModel?.id === model.id && styles.chipTextActive,
                ]}
              >
                {model.name} ({model.year_from}–{model.year_to})
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Field
          label={
            selectedModel
              ? `Год выпуска * (допустимо ${selectedModel.year_from}–${selectedModel.year_to})`
              : 'Год выпуска *'
          }
          value={year}
          onChangeText={setYear}
          placeholder="Например, 2018"
          keyboardType="number-pad"
          maxLength={4}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button
          title="Добавить в гараж"
          onPress={handleAdd}
          loading={submitting}
          disabled={!selectedModel || year.trim() === ''}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  emptyCard: {
    padding: 14,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  list: {
    gap: 10,
  },
  carCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  carInfo: {
    flex: 1,
    gap: 4,
  },
  carTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  muted: {
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  deleteBtn: {
    minWidth: TOUCH_SIZE,
    minHeight: TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCard: {
    padding: 14,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
    marginTop: 6,
  },
  label: {
    fontSize: 14,
    color: colors.muted,
  },
  chips: {
    gap: 8,
  },
  chip: {
    minHeight: TOUCH_SIZE - 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.background,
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
    color: colors.text,
  },
  chipTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  error: {
    fontSize: 14,
    color: colors.danger,
  },
});
