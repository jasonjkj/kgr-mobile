import { ReactNode } from 'react';
import { Href, useRouter } from 'expo-router';
import {
  StyleProp,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { HeaderBackButton } from './HeaderBackButton';
import { TopBarContainer } from './TopBarContainer';
import { TitleText } from './TitleText';
import { TOP_BAR } from '../lib/layout-constants';

type PageTopBarProps = {
  onBack?: () => void;
  fallbackHref?: Href;
  title?: string;
  rightContent?: ReactNode;
  hideBackButton?: boolean;
  style?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
};

export function PageTopBar({
  onBack,
  fallbackHref = '/(tabs)',
  title,
  rightContent,
  hideBackButton = false,
  style,
  titleStyle,
}: PageTopBarProps) {
  const router = useRouter();

  const handleBackPress = () => {
    if (onBack) {
      onBack();
      return;
    }

    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace(fallbackHref);
  };

  return (
    <TopBarContainer>
      <View style={[styles.wrapper, style]}>
        <View style={styles.side}>
          {hideBackButton ? <View style={styles.placeholder} /> : <HeaderBackButton onPress={handleBackPress} />}
        </View>
        <View style={styles.center}>
          {title ? (
            <TitleText variant="level1" style={[styles.title, titleStyle]}>
              {title}
            </TitleText>
          ) : null}
        </View>
        <View style={styles.side}>
          {rightContent ? rightContent : <View style={styles.placeholder} />}
        </View>
      </View>
    </TopBarContainer>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: TOP_BAR.paddingHorizontal,
    paddingBottom: TOP_BAR.paddingBottom,
  },
  side: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    paddingHorizontal: 12,
  },
  title: {
    textAlign: 'center',
  },
  placeholder: {
    width: 44,
    height: 44,
  },
});
