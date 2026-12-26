import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { HeaderBackButton } from './HeaderBackButton';
import { TopBarContainer } from './TopBarContainer';
import { colors } from '../lib/theme';

type SessionTopBarProps = {
  onBack: () => void;
  rightContent?: ReactNode;
  metaText?: string;
};

export function SessionTopBar({
  onBack,
  rightContent,
  metaText,
}: SessionTopBarProps) {
  return (
    <TopBarContainer>
      <View style={styles.wrapper}>
        <View style={styles.topRow}>
          <HeaderBackButton onPress={onBack} />

          {rightContent ? (
            <View style={styles.rightContent}>{rightContent}</View>
          ) : (
            <View style={styles.rightPlaceholder} />
          )}
        </View>

        {metaText ? <Text style={styles.metaText}>{metaText}</Text> : null}
      </View>
    </TopBarContainer>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 4,
  },
  rightContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rightPlaceholder: {
    width: 44,
    height: 44,
  },
  metaText: {
    marginTop: 8,
    textAlign: "right",
    fontSize: 16,
    fontFamily: 'font-bold',
    color: colors.text.primary,
    paddingRight: 6,
  },
});
