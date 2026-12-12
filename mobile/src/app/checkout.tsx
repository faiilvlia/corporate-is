import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import * as api from '../api';
import Button from '../components/Button';
import Field from '../components/Field';
import FormScreen from '../components/FormScreen';
import ScreenMessage from '../components/ScreenMessage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useGarage } from '../context/GarageContext';
import { colors } from '../theme';
import { ApiError } from '../types/api';
import { formatPrice } from '../utils/format';

interface CheckoutForm {
  full_name: string;
  phone: string;
  address: string;
  comment: string;
  agree: boolean;
  confirm_incompatible: boolean;
}

function validate(form: CheckoutForm): Partial<Record<keyof CheckoutForm, string>> {
  const errors: Partial<Record<keyof CheckoutForm, string>> = {};
  if (form.full_name.trim().length < 2) {
    errors.full_name = 'Укажите имя получателя';
  }
  if (form.phone.replace(/\D/g, '').length !== 11) {
    errors.phone = 'Номер телефона должен содержать 11 цифр';
  }
  if (form.address.trim() === '') {
    errors.address = 'Укажите адрес доставки';
  }
  if (!form.agree) {
    errors.agree = 'Нужно согласие на обработку персональных данных';
  }
  return errors;
}

export default function CheckoutScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, totalCount, totalPrice, clearCart } = useCart();
  const { cars, isCompatible } = useGarage();

  const [form, setForm] = useState<CheckoutForm>({
    full_name: user ? [user.first_name, user.last_name].filter(Boolean).join(' ') : '',
    phone: user?.phone ?? '',
    address: '',
    comment: '',
    agree: false,
    confirm_incompatible: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [incompatibleNeeded, setIncompatibleNeeded] = useState(false);

  if (items.length === 0 && !submitting) {
    return <ScreenMessage text="Корзина пуста" />;
  }

  const incompatibleItems =
    cars.length > 0 ? items.filter((line) => !isCompatible(line.product)) : [];
  const showCompatWarning = incompatibleItems.length > 0 || incompatibleNeeded;

  const errors = validate(form);
  const shown = submitted ? errors : {};

  function changeText(field: 'full_name' | 'phone' | 'address' | 'comment') {
    return (value: string) => setForm((prev) => ({ ...prev, [field]: value }));
  }

  function changeBool(field: 'agree' | 'confirm_incompatible') {
    return (value: boolean) => setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function submit() {
    setSubmitted(true);
    if (Object.keys(errors).length > 0) {
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const order = await api.createOrder({
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        comment: form.comment.trim(),
        confirm_incompatible: form.confirm_incompatible,
        items: items.map((line) => ({
          product_id: line.productId,
          quantity: line.quantity,
        })),
      });
      router.replace({
        pathname: '/orders/[id]',
        params: { id: String(order.id), placed: '1' },
      });
      clearCart();
    } catch (err) {
      if (err instanceof ApiError && err.data?.incompatible_product_ids?.length) {
        setIncompatibleNeeded(true);
      }
      setSubmitError(err instanceof Error ? err.message : 'Не удалось оформить заказ');
      setSubmitting(false);
    }
  }

  return (
    <FormScreen>
      <View style={styles.summary}>
        <Text style={styles.summaryText}>Товаров: {totalCount}</Text>
        <Text style={styles.summaryTotal}>{formatPrice(totalPrice)}</Text>
      </View>

      {showCompatWarning ? (
        <View style={styles.warningCard}>
          <Text style={styles.warningTitle}>Проверка совместимости (Д11)</Text>
          <Text style={styles.warningText}>
            В заказе есть запчасти, которые не подходят к автомобилям из вашего гаража
            {incompatibleItems.length > 0
              ? `: ${incompatibleItems.map((i) => i.product.title).join(', ')}.`
              : '.'}
          </Text>
          <View style={styles.switchRow}>
            <Switch
              testID="checkout-confirm-incompatible"
              value={form.confirm_incompatible}
              onValueChange={changeBool('confirm_incompatible')}
            />
            <Text style={styles.switchText}>
              Подтверждаю оформление несовместимых запчастей
            </Text>
          </View>
        </View>
      ) : null}

      <Field
        label="Получатель *"
        value={form.full_name}
        onChangeText={changeText('full_name')}
        error={shown.full_name}
        autoComplete="name"
        textContentType="name"
      />
      <Field
        label="Телефон *"
        testID="checkout-phone"
        value={form.phone}
        onChangeText={changeText('phone')}
        error={shown.phone}
        placeholder="+7 900 123-45-67"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
      />
      <Field
        label="Адрес доставки *"
        testID="checkout-address"
        value={form.address}
        onChangeText={changeText('address')}
        error={shown.address}
        autoComplete="street-address"
        textContentType="fullStreetAddress"
      />
      <Field
        label="Комментарий"
        value={form.comment}
        onChangeText={changeText('comment')}
        multiline
      />

      <View style={styles.switchRow}>
        <Switch
          testID="checkout-agree"
          value={form.agree}
          onValueChange={changeBool('agree')}
        />
        <Text style={styles.switchText}>Согласен на обработку персональных данных</Text>
      </View>
      {shown.agree ? <Text style={styles.error}>{shown.agree}</Text> : null}
      {submitError ? <Text style={styles.error}>{submitError}</Text> : null}

      <Button title="Подтвердить заказ" onPress={submit} loading={submitting} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryText: {
    fontSize: 16,
    color: colors.muted,
  },
  summaryTotal: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  warningCard: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: colors.warning,
    gap: 8,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.warning,
  },
  warningText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchText: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  error: {
    color: colors.danger,
    fontSize: 15,
  },
});
