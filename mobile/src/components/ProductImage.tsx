import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { mediaUrl } from '../api';
import { colors } from '../theme';

interface ProductImageProps {
  uri: string | null | undefined;
  size?: number;
}

export default function ProductImage({ uri, size = 72 }: ProductImageProps) {
  const resolved = mediaUrl(uri);
  const boxStyle = { width: size, height: size, borderRadius: size >= 120 ? 16 : 10 };

  if (!resolved) {
    return (
      <View style={[styles.placeholder, boxStyle]}>
        <Ionicons name="car-sport-outline" size={Math.round(size * 0.42)} color={colors.muted} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri: resolved }}
      style={[styles.image, boxStyle]}
      contentFit="cover"
      transition={150}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.background,
  },
  placeholder: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
