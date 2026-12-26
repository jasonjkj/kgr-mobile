import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { AppButton } from "../components/AppButton";
import { SessionTopBar } from "../components/SessionTopBar";
import { TitleText } from "../components/TitleText";
import { useConfig } from "../lib/app-store";
import { colors } from "../lib/theme";
import {
  SPACING,
} from "../lib/layout-constants";
import { createAdjustedGroups } from "../lib/training-session";

const PLAN_NAME_MESSAGE_BY_ID: Record<string, string> = {
  "sedentary-recovery": "settings.plan.sedentaryRecovery",
  "postpartum-strength": "settings.plan.postpartumStrength",
  "relax-mode": "settings.plan.relaxMode",
  "custom-plan": "settings.plan.custom",
};

export default function Practice() {
  const router = useRouter();
  const intl = useIntl();
  const config = useConfig();
  const [showCountdown, setShowCountdown] = useState(false);
  const basePlan =
    config.plans.find((item) => item.id === config.selectedPlanId) ??
    config.plans[0];
  const planDisplayName = (() => {
    const messageId = PLAN_NAME_MESSAGE_BY_ID[basePlan.id];
    if (!messageId) return basePlan.name;
    return intl.formatMessage({ id: messageId });
  })();
  const { adjustedGroups } = createAdjustedGroups({ plan: basePlan });

  const totalSessionSeconds = adjustedGroups.reduce(
    (sum, group) =>
      sum +
      group.repetitions * (group.tightenSeconds + group.relaxSeconds) +
      group.restSeconds,
    0,
  );

  const formatSessionDuration = (seconds: number) => {
    if (seconds < 60) {
      return intl.formatMessage(
        { id: "practice.duration.seconds" },
        { seconds },
      );
    }

    const minutes = Math.floor(seconds / 60);
    const remain = seconds % 60;

    if (remain === 0) {
      return intl.formatMessage(
        { id: "practice.duration.minutesOnly" },
        { minutes },
      );
    }

    return intl.formatMessage(
      { id: "practice.duration.minutesSeconds" },
      { minutes, seconds: remain },
    );
  };
  const [countdown, setCountdown] = useState(3);
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(12);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (showCountdown && countdown > 0) {
      scale.value = 0.82;
      opacity.value = 0;
      translateY.value = 12;

      scale.value = withTiming(1, {
        duration: 520,
        easing: Easing.out(Easing.cubic),
      });
      opacity.value = withTiming(1, {
        duration: 260,
        easing: Easing.out(Easing.quad),
      });
      translateY.value = withTiming(0, {
        duration: 520,
        easing: Easing.out(Easing.cubic),
      });

      timer = setTimeout(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (showCountdown && countdown === 0) {
      scale.value = 0.9;
      opacity.value = 0;
      translateY.value = 10;

      scale.value = withTiming(1, {
        duration: 420,
        easing: Easing.out(Easing.back(1.3)),
      });
      opacity.value = withTiming(1, {
        duration: 260,
        easing: Easing.out(Easing.quad),
      });
      translateY.value = withTiming(0, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      });

      timer = setTimeout(() => {
        setShowCountdown(false);
        router.push("/training");
      }, 650);
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [showCountdown, countdown, router, opacity, scale, translateY]);

  const handleStart = () => {
    setCountdown(3);
    scale.value = 0.82;
    opacity.value = 0;
    translateY.value = 12;
    setShowCountdown(true);
  };

  const handleSkipCountdown = () => {
    setShowCountdown(false);
    setCountdown(3);
    router.push("/training");
  };

  const handleExitCountdown = () => {
    setShowCountdown(false);
    setCountdown(3);
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={styles.container}>
      <SessionTopBar onBack={() => router.back()} />
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <TitleText variant="level2" style={styles.sectionTitle}>
            {intl.formatMessage({ id: "practice.section.current.title" })}
          </TitleText>
          <Text style={styles.sectionText}>
            {intl.formatMessage(
              { id: "practice.section.current.plan" },
              { plan: planDisplayName },
            )}
          </Text>
          <Text style={styles.sectionText}>
            {intl.formatMessage(
              { id: "practice.section.current.duration" },
              { duration: formatSessionDuration(totalSessionSeconds) },
            )}
          </Text>
        </View>

        <View style={styles.section}>
          <TitleText variant="level2" style={styles.sectionTitle}>
            {intl.formatMessage({ id: "practice.section.prepare.title" })}
          </TitleText>
          <Text style={styles.sectionText}>
            {intl.formatMessage({ id: "practice.section.prepare.item1" })}
          </Text>
          <Text style={styles.sectionText}>
            {intl.formatMessage({ id: "practice.section.prepare.item2" })}
          </Text>
          <Text style={styles.sectionText}>
            {intl.formatMessage({ id: "practice.section.prepare.item3" })}
          </Text>
          <Text style={styles.sectionText}>
            {intl.formatMessage({ id: "practice.section.prepare.item4" })}
          </Text>
        </View>

        <AppButton
          title={intl.formatMessage({ id: "practice.actions.start" })}
          onPress={handleStart}
          style={styles.startButton}
        />
      </ScrollView>

      <Modal visible={showCountdown} transparent={true} animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.countdownCard}>
            <View style={styles.countdownTextWrap}>
              {countdown > 0 ? (
                <Animated.Text style={[styles.countdownText, animatedStyle]}>
                  {countdown}
                </Animated.Text>
              ) : (
                <Animated.Text
                  style={[
                    styles.countdownText,
                    styles.startText,
                    animatedStyle,
                  ]}
                >
                  {intl.formatMessage({ id: "practice.countdown.start" })}
                </Animated.Text>
              )}
            </View>
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleExitCountdown}
            >
              <Text style={styles.actionButtonText}>
                {intl.formatMessage({ id: "practice.actions.exit" })}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleSkipCountdown}
            >
              <Text style={styles.actionButtonText}>
                {intl.formatMessage({ id: "practice.actions.skipCountdown" })}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: SPACING.xl,
  },
  section: {
    marginHorizontal: SPACING.xl + 10,
    marginBottom: SPACING.xl + 10,
  },
  sectionTitle: {
    marginBottom: SPACING.md + SPACING.xs,
  },
  sectionText: {
    fontSize: 16,
    fontFamily: "font-regular",
    color: colors.text.primary,
    lineHeight: 26,
    marginBottom: SPACING.xs,
  },
  startButton: {
    width: "86%",
    alignSelf: "center",
    marginVertical: SPACING.xl + 10,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  countdownCard: {
    width: "70%",
    height: 280,
    borderRadius: 24,
    backgroundColor: colors.card.background,
    overflow: "hidden",
  },
  countdownTextWrap: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  countdownText: {
    fontSize: 88,
    fontFamily: "font-bold",
    color: colors.primary,
    textAlign: "center",
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  startText: {
    fontSize: 68,
  },
  modalActions: {
    marginTop: SPACING.xl,
    flexDirection: "row",
    gap: SPACING.md,
    alignItems: "center",
    justifyContent: "center",
    width: "74%",
  },
  actionButton: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonText: {
    fontSize: 20,
    lineHeight: 32,
    textAlign: "center",
    fontFamily: "font-bold",
    color: colors.primary,
  },
});
