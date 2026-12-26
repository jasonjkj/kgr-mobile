import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useIntl } from "react-intl";
import { PageTopBar } from "../../components/PageTopBar";
import { appAlert } from "../../lib/app-alert";
import {
  useConfig,
  useConfigActions,
  useHistoryActions,
  useHydrated,
} from "../../lib/app-store";
import { colors } from "../../lib/theme";
import {
  CARD_BORDER_RADIUS,
  SCREEN_PADDING_HORIZONTAL,
  SPACING,
} from "../../lib/layout-constants";

export default function ProfileTab() {
  const intl = useIntl();
  const config = useConfig();
  const hydrated = useHydrated();
  const { updateConfig } = useConfigActions();
  const { clearHistory } = useHistoryActions();
  const [mounted, setMounted] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  useEffect(() => {
    if (hydrated) setMounted(true);
  }, [hydrated]);

  if (!mounted) {
    return <View style={styles.container} />;
  }

  const pickAvatar = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        appAlert.alert(
          intl.formatMessage({ id: "common.tip" }),
          intl.formatMessage({ id: "profile.alert.allowPhoto" }),
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets[0]?.uri) return;

      setAvatarLoadError(false);
      await updateConfig({
        avatarUri: result.assets[0].uri,
      });
    } catch {
      appAlert.alert(
        intl.formatMessage({ id: "common.error" }),
        intl.formatMessage({ id: "profile.alert.avatarUpdateFailed" }),
      );
    }
  };

  const showAbout = () => {
    appAlert.alert(
      intl.formatMessage({ id: "profile.about.title" }),
      intl.formatMessage({ id: "profile.about.message" }),
    );
  };

  const showKegelInfo = () => {
    appAlert.alert(
      intl.formatMessage({ id: "profile.kegel.title" }),
      intl.formatMessage({ id: "profile.kegel.message" }),
    );
  };

  const handleFeedback = () => {
    appAlert.alert(
      intl.formatMessage({ id: "profile.feedback.title" }),
      intl.formatMessage({ id: "profile.feedback.message" }),
    );
  };

  const handleClearHistory = () => {
    const performClearHistory = async () => {
      try {
        await clearHistory();
        appAlert.alert(
          intl.formatMessage({ id: "profile.clear.done" }),
          intl.formatMessage({ id: "profile.clear.success" }),
        );
      } catch {
        appAlert.alert(
          intl.formatMessage({ id: "common.error" }),
          intl.formatMessage({ id: "profile.clear.failed" }),
        );
      }
    };

    appAlert.confirm({
      title: intl.formatMessage({ id: "profile.clear.confirmTitle" }),
      message: intl.formatMessage({ id: "profile.clear.confirmMessage" }),
      confirmText: intl.formatMessage({ id: "profile.clear.confirm" }),
      cancelText: intl.formatMessage({ id: "profile.clear.cancel" }),
      destructive: true,
      onConfirm: () => {
        void performClearHistory();
      },
    });
  };

  const handleToggleLocale = async () => {
    const nextLocale = config.locale === "zh-CN" ? "en-US" : "zh-CN";

    try {
      await updateConfig({ locale: nextLocale });
    } catch {
      appAlert.alert(
        intl.formatMessage({ id: "common.error" }),
        intl.formatMessage({ id: "profile.alert.localeSwitchFailed" }),
      );
    }
  };

  const currentLocaleLabel = intl.formatMessage({
    id: config.locale === "zh-CN" ? "profile.locale.zhCN" : "profile.locale.enUS",
  });

  const menuItems = [
    {
      title: `${intl.formatMessage({ id: "profile.menu.language" })} (${currentLocaleLabel})`,
      icon: "language-outline",
      onPress: () => {
        void handleToggleLocale();
      },
    },
    {
      title: intl.formatMessage({ id: "profile.menu.about" }),
      icon: "information-circle-outline",
      onPress: showAbout,
    },
    {
      title: intl.formatMessage({ id: "profile.menu.feedback" }),
      icon: "chatbubble-outline",
      onPress: handleFeedback,
    },
    {
      title: intl.formatMessage({ id: "profile.menu.kegelInfo" }),
      icon: "book-outline",
      onPress: showKegelInfo,
    },
    {
      title: intl.formatMessage({ id: "profile.menu.clearHistory" }),
      icon: "trash-outline",
      onPress: handleClearHistory,
      danger: true,
    },
  ];

  return (
    <View style={styles.container}>
      <PageTopBar
        fallbackHref="/(tabs)"
        title={intl.formatMessage({ id: "profile.title" })}
        hideBackButton
        titleStyle={styles.title}
      />

      <View style={styles.avatarContainer}>
        <View style={styles.avatar}>
          {config.avatarUri && !avatarLoadError ? (
            <Image
              source={{ uri: config.avatarUri }}
              style={styles.avatarImage}
              onError={() => setAvatarLoadError(true)}
            />
          ) : (
            <Ionicons name="person" size={72} color={colors.primary} />
          )}
        </View>
        <TouchableOpacity style={styles.avatarEdit} onPress={pickAvatar}>
          <Ionicons name="camera" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.menuSection}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.menuItem}
            onPress={item.onPress}
          >
            <Ionicons
              name={item.icon as any}
              size={24}
              color={item.danger ? "#ff4d4f" : "#333"}
            />
            <Text
              style={[
                styles.menuItemText,
                item.danger ? styles.menuItemDangerText : null,
              ]}
            >
              {item.title}
            </Text>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  title: {
    marginVertical: 0,
  },
  avatarContainer: {
    alignItems: "center",
    marginBottom: SPACING.xxl + SPACING.md,
    marginTop: SPACING.lg,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.card.background,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: colors.primaryLight,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarEdit: {
    position: "absolute",
    bottom: 0,
    right: "30%",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: colors.card.background,
  },
  menuSection: {
    backgroundColor: colors.card.background,
    marginHorizontal: SCREEN_PADDING_HORIZONTAL,
    borderRadius: CARD_BORDER_RADIUS,
    overflow: "hidden",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.card.border,
  },
  menuItemText: {
    flex: 1,
    fontSize: 16,
    fontFamily: "font-regular",
    color: colors.text.primary,
    marginLeft: SPACING.md,
  },
  menuItemDangerText: {
    color: colors.error,
  },
});
