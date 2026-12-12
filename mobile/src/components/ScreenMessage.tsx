import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import Button from './Button';

interface ScreenMessageProps {
  loading?: boolean;
  text?: string;
  actionTitle?: string;
  onAction?: () => void;
}

export default function ScreenMessage({
  loading = false,
  text,
  actionTitle,
  onAction,
}: ScreenMessageProps) {
  return (
    <View style={styles.container}>
      {loading ? <ActivityIndicator size="large" color={colors.primary} /> : null}
      {text ? <Text style={styles.text}>{text}</Text> : null}
      {actionTitle && onAction ? (
        <View style={styles.action}>
          <Button title={actionTitle} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
    backgroundColor: colors.background,
  },
  text: {
    fontSize: 16,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 22,
  },
  action: {
    minWidth: 200,
  },
});
