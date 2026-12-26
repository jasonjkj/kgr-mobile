import { ReactNode } from 'react';
import { StyleProp, StyleSheet, Text, TextStyle } from 'react-native';
import { colors } from '../lib/theme';

type TitleVariant = 'level1' | 'level2' | 'level3' | 'text';

type TitleTextProps = {
  children: ReactNode;
  variant: TitleVariant;
  style?: StyleProp<TextStyle>;
};

export function TitleText({ children, variant, style }: TitleTextProps) {
  return <Text style={[styles.base, stylesByVariant[variant], style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  base: {
    color: colors.text.primary,
  },
  level1: {
    fontSize: 28,
    fontFamily: 'font-bold',
  },
  level2: {
    fontSize: 24,
    fontFamily: 'font-bold',
    marginBottom: 16,
  },
  level3: {
    fontSize: 18,
    fontFamily: 'font-bold',
    marginBottom: 8,
  },
  text: {
    fontSize: 16,
    fontFamily: 'font-regular',
  },
});

const stylesByVariant: Record<TitleVariant, TextStyle> = {
  level1: styles.level1,
  level2: styles.level2,
  level3: styles.level3,
  text: styles.text,
};
