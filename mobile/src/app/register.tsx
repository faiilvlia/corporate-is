import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Button from '../components/Button';
import Field from '../components/Field';
import FormScreen from '../components/FormScreen';
import { useAuth } from '../context/AuthContext';
import { useLeaveWhenLoggedIn } from '../hooks/useLeaveWhenLoggedIn';
import { colors } from '../theme';
import type { RegisterPayload } from '../types/api';

const initialForm: RegisterPayload = {
  username: '',
  first_name: '',
  email: '',
  password: '',
};

export default function RegisterScreen() {
  const { register } = useAuth();
  const [form, setForm] = useState<RegisterPayload>(initialForm);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useLeaveWhenLoggedIn();

  function change(field: keyof RegisterPayload) {
    return (value: string) => setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      await register({
        ...form,
        username: form.username.trim(),
        email: form.email.trim(),
        first_name: form.first_name.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка регистрации');
      setSubmitting(false);
    }
  }

  return (
    <FormScreen>
      <Field
        label="Логин *"
        value={form.username}
        onChangeText={change('username')}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="ascii-capable"
        autoComplete="username-new"
      />
      <Field
        label="Имя"
        value={form.first_name}
        onChangeText={change('first_name')}
        autoComplete="given-name"
        textContentType="givenName"
      />
      <Field
        label="Электронная почта"
        value={form.email}
        onChangeText={change('email')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <Field
        label="Пароль *"
        value={form.password}
        onChangeText={change('password')}
        secureTextEntry
        keyboardType="ascii-capable"
        autoComplete="new-password"
        textContentType="newPassword"
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button
        title="Зарегистрироваться"
        onPress={submit}
        loading={submitting}
        disabled={form.username.trim() === '' || form.password === ''}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  error: {
    color: colors.danger,
    fontSize: 15,
  },
});
