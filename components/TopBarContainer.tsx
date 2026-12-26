import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TOP_BAR } from '../lib/layout-constants';

type TopBarContainerProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  topSpacing?: number;
};

export function TopBarContainer({
  children,
  style,
  topSpacing = TOP_BAR.topSpacing,
}: TopBarContainerProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + topSpacing }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
});
