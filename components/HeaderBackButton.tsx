import { Ionicons } from '@expo/vector-icons';
import { StyleProp, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { colors } from '../lib/theme';

type HeaderBackButtonProps = {
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export function HeaderBackButton({ onPress, style }: HeaderBackButtonProps) {
  return (
    <TouchableOpacity style={[styles.backButton, style]} onPress={onPress}>
      <Ionicons name='chevron-back' size={24} color={colors.primary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.card.background,
  },
});
