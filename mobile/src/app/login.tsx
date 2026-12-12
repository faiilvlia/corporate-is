import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, type TextInput } from 'react-native';
import Button from '../components/Button';
import Field from '../components/Field';
import FormScreen from '../components/FormScreen';
import { useAuth } from '../context/AuthContext';
import { useLeaveWhenLoggedIn } from '../hooks/useLeaveWhenLoggedIn';
import { colors } from '../theme';
import { ApiError } from '../types/api';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const next = useLeaveWhenLoggedIn();

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      await login(username.trim(), password);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError('Неверный логин или пароль');
      } else {
        setError(err instanceof Error ? err.message : 'Ошибка входа');
      }
      setSubmitting(false);
    }
  }

  return (
    <FormScreen>
      <Field
        label="Логин"
        testID="login-username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="ascii-capable"
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />
      <Field
        ref={passwordRef}
        label="Пароль"
        testID="login-password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        keyboardType="ascii-capable"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button
        title="Войти"
        onPress={submit}
        loading={submitting}
        disabled={username.trim() === '' || password === ''}
      />
      <Button
        title="Нет аккаунта? Регистрация"
        variant="secondary"
        onPress={() =>
          router.replace({
            pathname: '/register',
            params: next ? { next } : {},
          })
        }
      />
      <Text style={styles.hint}>Демо-покупатель: buyer / buyer123</Text>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  error: {
    color: colors.danger,
    fontSize: 15,
  },
  hint: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 4,
  },
});
