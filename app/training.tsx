import { AntDesign, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { colors, alpha } from "../lib/theme";
import {
  CARD_BORDER_RADIUS,
  SCREEN_PADDING_HORIZONTAL,
  SPACING,
} from "../lib/layout-constants";

import { AppButton } from "../components/AppButton";
import { SessionTopBar } from "../components/SessionTopBar";
import { TitleText } from "../components/TitleText";
import {
  useConfig,
  useConfigActions,
  useHistoryActions,
} from "../lib/app-store";
import { defaultPlans } from "../lib/training-config";
import {
  createAdjustedGroups,
  formatTime,
  getPhaseDuration,
  getPhaseInfo,
  getPhaseLabel,
  getPhaseVoice,
  getTotalSessionSeconds,
  resolvePhaseChange,
  type TrainingPhase,
} from "../lib/training-session";

const PLAN_NAME_MESSAGE_BY_ID: Record<string, string> = {
  "sedentary-recovery": "settings.plan.sedentaryRecovery",
  "postpartum-strength": "settings.plan.postpartumStrength",
  "relax-mode": "settings.plan.relaxMode",
  "custom-plan": "settings.plan.custom",
};
const TRAINING_KEEP_AWAKE_TAG = "training-session";

export default function Training() {
  const router = useRouter();
  const intl = useIntl();
  const config = useConfig();
  const { updateConfig } = useConfigActions();
  const { addTrainingRecord } = useHistoryActions();
  const basePlan =
    config.plans.find((item) => item.id === config.selectedPlanId) ??
    config.plans[0];
  const isDefaultPlan = defaultPlans.some((plan) => plan.id === basePlan?.id);
  const activeAutoUpgrade = isDefaultPlan ? config.autoUpgrade : false;
  const { adjustedGroups } = useMemo(
    () =>
      createAdjustedGroups({
        plan: basePlan,
      }),
    [basePlan],
  );
  const totalSessionSeconds = useMemo(
    () => getTotalSessionSeconds(adjustedGroups),
    [adjustedGroups],
  );

  const [isPaused, setIsPaused] = useState(false);
  const [remainingTime, setRemainingTime] = useState(totalSessionSeconds);
  const [currentGroupIndex, setCurrentGroupIndex] = useState(0);
  const [currentPhase, setCurrentPhase] = useState<TrainingPhase>("收紧");
  const [phaseTime, setPhaseTime] = useState(
    adjustedGroups[0]?.tightenSeconds ?? 4,
  );
  const [repetitionsLeft, setRepetitionsLeft] = useState(
    adjustedGroups[0]?.repetitions ?? 1,
  );
  const [soundEnabled, setSoundEnabled] = useState(config.soundEnabled);
  const [vibrationEnabled, setVibrationEnabled] = useState(
    config.vibrationEnabled,
  );
  const [showCelebrate, setShowCelebrate] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const initialCueRef = useRef<NodeJS.Timeout | null>(null);
  const hasPlayedInitialCueRef = useRef(false);
  const hapticTokenRef = useRef(0);
  const hapticTimeoutsRef = useRef<NodeJS.Timeout[]>([]);
  const startedAtRef = useRef(new Date());
  const completedRef = useRef(false);
  const keepAwakeActiveRef = useRef(false);

  const breatheScale = useSharedValue(1);
  const breatheOpacity1 = useSharedValue(0.6);
  const breatheOpacity2 = useSharedValue(0.4);
  const breatheOpacity3 = useSharedValue(0.2);
  const celebrateScale = useSharedValue(0.7);
  const celebrateOpacity = useSharedValue(0);

  const clearHapticTimeouts = useCallback(() => {
    if (hapticTimeoutsRef.current.length === 0) return;
    hapticTimeoutsRef.current.forEach((timeout) => clearTimeout(timeout));
    hapticTimeoutsRef.current = [];
  }, []);

  const stopHapticSequence = useCallback(() => {
    hapticTokenRef.current += 1;
    clearHapticTimeouts();
  }, [clearHapticTimeouts]);

  const triggerHaptic = useCallback(
    (phase: TrainingPhase, phaseSeconds: number) => {
      if (!vibrationEnabled) return;

      stopHapticSequence();

      if (phase === "放松") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        return;
      }

      const safePhaseSeconds = Math.max(1, phaseSeconds);
      const targetDurationMs = Math.min(
        1500,
        Math.max(300, Math.floor(safePhaseSeconds * 1000 * 0.8)),
      );

      const token = ++hapticTokenRef.current;

      const schedulePulse = (elapsedMs: number) => {
        if (hapticTokenRef.current !== token || !vibrationEnabled) return;
        if (elapsedMs >= targetDurationMs) return;

        const progress = Math.min(1, elapsedMs / targetDurationMs);
        const style =
          progress < 0.34
            ? Haptics.ImpactFeedbackStyle.Medium
            : progress < 0.67
              ? Haptics.ImpactFeedbackStyle.Light
              : Haptics.ImpactFeedbackStyle.Soft;

        void Haptics.impactAsync(style);

        const nextGapMs = Math.round(35 + progress * 65);
        const timeout = setTimeout(() => {
          schedulePulse(elapsedMs + nextGapMs);
        }, nextGapMs);

        hapticTimeoutsRef.current.push(timeout);
      };

      schedulePulse(0);
    },
    [stopHapticSequence, vibrationEnabled],
  );

  const triggerSound = useCallback(
    (text?: string, phaseSeconds?: number) => {
      if (!soundEnabled || typeof text !== "string" || !text.trim()) return;
      if (typeof phaseSeconds === "number" && phaseSeconds <= 1) return;

      try {
        Speech.speak(text, {
          pitch: 1,
          rate: 0.95,
          onError: (error) => {
            console.log("Sound error:", error);
          },
        });
      } catch (error) {
        console.log("Sound error:", error);
      }
    },
    [soundEnabled],
  );

  const resetBreathingAnimation = (duration = 500) => {
    breatheScale.value = withTiming(1, { duration });
    breatheOpacity1.value = withTiming(0.6, { duration });
    breatheOpacity2.value = withTiming(0.4, { duration });
    breatheOpacity3.value = withTiming(0.2, { duration });
  };

  const startBreathingAnimation = (phase: TrainingPhase) => {
    const durationSeconds = getPhaseDuration({
      groups: adjustedGroups,
      phase,
      groupIndex: currentGroupIndex,
      fallback: phase === "收紧" ? 4 : phase === "放松" ? 6 : 4,
    });

    if (phase === "收紧") {
      const tightenDuration = durationSeconds * 1000;

      breatheScale.value = withTiming(0.82, {
        duration: tightenDuration,
        easing: Easing.inOut(Easing.sin),
      });
      breatheOpacity1.value = withTiming(0.82, {
        duration: tightenDuration,
        easing: Easing.inOut(Easing.sin),
      });
      breatheOpacity2.value = withTiming(0.62, {
        duration: tightenDuration,
        easing: Easing.inOut(Easing.sin),
      });
      breatheOpacity3.value = withTiming(0.42, {
        duration: tightenDuration,
        easing: Easing.inOut(Easing.sin),
      });
      return;
    }

    if (phase === "放松") {
      const relaxDuration = durationSeconds * 1000;

      breatheScale.value = withTiming(1.18, {
        duration: relaxDuration,
        easing: Easing.inOut(Easing.sin),
      });
      breatheOpacity1.value = withTiming(0.3, {
        duration: relaxDuration,
        easing: Easing.inOut(Easing.sin),
      });
      breatheOpacity2.value = withTiming(0.22, {
        duration: relaxDuration,
        easing: Easing.inOut(Easing.sin),
      });
      breatheOpacity3.value = withTiming(0.14, {
        duration: relaxDuration,
        easing: Easing.inOut(Easing.sin),
      });
      return;
    }

    resetBreathingAnimation();
  };

  useEffect(() => {
    setSoundEnabled(config.soundEnabled);
    setVibrationEnabled(config.vibrationEnabled);
  }, [config.soundEnabled, config.vibrationEnabled]);

  useEffect(() => {
    if (vibrationEnabled) return;
    stopHapticSequence();
  }, [vibrationEnabled]);

  useEffect(() => {
    const shouldKeepAwake = !isPaused && !showCelebrate && remainingTime > 0;
    const tag = TRAINING_KEEP_AWAKE_TAG;
    let cancelled = false;

    const activateKeepAwake = async () => {
      try {
        await activateKeepAwakeAsync(tag);
        if (!cancelled) {
          keepAwakeActiveRef.current = true;
        }
      } catch (error) {
        console.warn("Failed to activate keep awake:", error);
      }
    };

    const deactivateKeepAwakeSafe = async () => {
      if (!keepAwakeActiveRef.current) return;
      try {
        await deactivateKeepAwake(tag);
      } catch (error) {
        console.warn("Failed to deactivate keep awake:", error);
      } finally {
        keepAwakeActiveRef.current = false;
      }
    };

    if (shouldKeepAwake) {
      void activateKeepAwake();
    } else {
      void deactivateKeepAwakeSafe();
    }

    return () => {
      cancelled = true;
      void deactivateKeepAwakeSafe();
    };
  }, [isPaused, remainingTime, showCelebrate]);

  useEffect(() => {
    if (hasPlayedInitialCueRef.current || isPaused || showCelebrate) return;

    initialCueRef.current = setTimeout(() => {
      const initialPhase: TrainingPhase = "收紧";
      triggerHaptic(
        initialPhase,
        getPhaseDuration({
          groups: adjustedGroups,
          phase: initialPhase,
          groupIndex: 0,
          fallback: 4,
        }),
      );
      triggerSound(
        getPhaseVoice({ phase: initialPhase, intl }),
        getPhaseDuration({
          groups: adjustedGroups,
          phase: initialPhase,
          groupIndex: 0,
          fallback: 4,
        }),
      );
      hasPlayedInitialCueRef.current = true;
      initialCueRef.current = null;
    }, 600);

    return () => {
      if (initialCueRef.current) {
        clearTimeout(initialCueRef.current);
        initialCueRef.current = null;
      }
      stopHapticSequence();
    };
  }, [adjustedGroups, isPaused, showCelebrate, soundEnabled, vibrationEnabled]);

  // Animation/timer shared values are intentionally stable during one training session.
  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    if (isPaused) {
      resetBreathingAnimation(300);
      stopHapticSequence();
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }

    startBreathingAnimation(currentPhase);
    timerRef.current = setInterval(() => {
      setRemainingTime((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });

      setPhaseTime((prev) => {
        if (prev > 1) return prev - 1;

        const next = resolvePhaseChange({
          groups: adjustedGroups,
          phase: currentPhase,
          repsLeft: repetitionsLeft,
          groupIndex: currentGroupIndex,
        });

        if (next.kind === "finish") {
          if (timerRef.current) clearInterval(timerRef.current);
          setRemainingTime(0);
          return 0;
        }

        const repsDelta = next.repsDelta;
        if (typeof repsDelta === "number") {
          setRepetitionsLeft((prevRep) => prevRep + repsDelta);
        }

        if (typeof next.nextGroupIndex === "number") {
          setCurrentGroupIndex(next.nextGroupIndex);
        }

        if (typeof next.nextGroupRepetitions === "number") {
          setRepetitionsLeft(next.nextGroupRepetitions);
        }

        setCurrentPhase(next.nextPhase);
        setTimeout(() => {
          triggerHaptic(next.nextPhase, next.nextTime);
          triggerSound(
            getPhaseVoice({ phase: next.nextPhase, intl }),
            next.nextTime,
          );
        }, 0);

        return next.nextTime;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [
    adjustedGroups,
    currentGroupIndex,
    currentPhase,
    isPaused,
    repetitionsLeft,
  ]);
  /* eslint-enable react-hooks/exhaustive-deps */

  useEffect(() => {
    if (remainingTime !== 0 || completedRef.current) return;
    completedRef.current = true;
    setIsPaused(true);
    setShowCelebrate(true);
    celebrateScale.value = withTiming(1, {
      duration: 500,
      easing: Easing.out(Easing.back(1.2)),
    });
    celebrateOpacity.value = withTiming(1, { duration: 350 });

    if (vibrationEnabled) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    if (soundEnabled) {
      Speech.speak(intl.formatMessage({ id: "training.complete.voice" }), {
        pitch: 1,
        rate: 0.95,
        onError: (error) => {
          console.log("Sound error:", error);
        },
      });
    }
    const endedAt = new Date();
    const durationSeconds = Math.max(
      1,
      Math.floor((endedAt.getTime() - startedAtRef.current.getTime()) / 1000),
    );
    void addTrainingRecord({
      date: endedAt.toISOString().slice(0, 10),
      time: intl.formatMessage(
        { id: "training.record.durationSeconds" },
        { seconds: durationSeconds },
      ),
      plan: planDisplayName,
      durationSeconds,
    });

    if (activeAutoUpgrade && isDefaultPlan) {
      const currentPlanIndex = defaultPlans.findIndex(
        (plan) => plan.id === basePlan.id,
      );
      const nextPlan =
        currentPlanIndex >= 0 && currentPlanIndex < defaultPlans.length - 1
          ? defaultPlans[currentPlanIndex + 1]
          : null;

      if (nextPlan) {
        void updateConfig({
          selectedPlanId: nextPlan.id,
          selectedPlan: nextPlan.name,
        });
      }
    }
  }, [
    activeAutoUpgrade,
    addTrainingRecord,
    basePlan.id,
    basePlan.name,
    celebrateOpacity,
    celebrateScale,

    isDefaultPlan,
    remainingTime,
    soundEnabled,
    updateConfig,
    vibrationEnabled,
  ]);

  const togglePause = () => {
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    if (nextPaused) {
      stopHapticSequence();
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (initialCueRef.current) {
        clearTimeout(initialCueRef.current);
        initialCueRef.current = null;
      }
    }
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    void updateConfig({ soundEnabled: next });
  };

  const toggleVibration = () => {
    const next = !vibrationEnabled;
    setVibrationEnabled(next);
    if (!next) {
      stopHapticSequence();
    }
    void updateConfig({ vibrationEnabled: next });
  };

  const cleanupAndExit = () => {
    stopHapticSequence();
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (initialCueRef.current) {
      clearTimeout(initialCueRef.current);
      initialCueRef.current = null;
    }
    void Speech.stop();
    router.replace("/");
  };

  const rippleStyle1 = useAnimatedStyle(() => {
    const phaseProgressRaw = (breatheScale.value - 0.82) / 0.36;
    const phaseProgress = Math.min(1, Math.max(0, phaseProgressRaw));

    return {
      transform: [{ scale: breatheScale.value * (1 + 0.08 * phaseProgress) }],
      opacity: breatheOpacity1.value * (1 - 0.25 * phaseProgress),
    };
  });

  const rippleStyle2 = useAnimatedStyle(() => {
    const phaseProgressRaw = (breatheScale.value - 0.82) / 0.36;
    const phaseProgress = Math.min(1, Math.max(0, phaseProgressRaw));

    return {
      transform: [
        { scale: breatheScale.value * 1.08 * (1 + 0.16 * phaseProgress) },
      ],
      opacity: breatheOpacity2.value * (1 - 0.35 * phaseProgress),
    };
  });

  const rippleStyle3 = useAnimatedStyle(() => {
    const phaseProgressRaw = (breatheScale.value - 0.82) / 0.36;
    const phaseProgress = Math.min(1, Math.max(0, phaseProgressRaw));

    return {
      transform: [
        { scale: breatheScale.value * 1.16 * (1 + 0.26 * phaseProgress) },
      ],
      opacity: breatheOpacity3.value * (1 - 0.45 * phaseProgress),
    };
  });

  const centerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breatheScale.value }],
  }));
  const celebrateCardStyle = useAnimatedStyle(() => ({
    opacity: celebrateOpacity.value,
    transform: [{ scale: celebrateScale.value }],
  }));

  const phaseInfo = getPhaseInfo({
    groups: adjustedGroups,
    currentPhase,
    currentGroupIndex,
    repetitionsLeft,
    intl,
  });

  const planDisplayName = (() => {
    const messageId = PLAN_NAME_MESSAGE_BY_ID[basePlan.id];
    if (!messageId) return basePlan.name;
    return intl.formatMessage({ id: messageId });
  })();

  return (
    <View style={styles.container}>
      <SessionTopBar
        onBack={cleanupAndExit}
        metaText={intl.formatMessage(
          { id: "training.meta.remainingTime" },
          { time: formatTime(remainingTime, intl) },
        )}
        rightContent={
          <>
            <TouchableOpacity
              style={[
                styles.settingButton,
                soundEnabled && styles.settingButtonActive,
              ]}
              onPress={toggleSound}
            >
              <Ionicons
                name={soundEnabled ? "volume-high" : "volume-mute"}
                size={20}
                color={soundEnabled ? colors.primary : colors.text.secondary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.settingButton,
                vibrationEnabled && styles.settingButtonActive,
              ]}
              onPress={toggleVibration}
            >
              <AntDesign
                name="shake"
                size={20}
                color={vibrationEnabled ? colors.primary : colors.text.secondary}
              />
            </TouchableOpacity>
          </>
        }
      />

      <TitleText variant="level2" style={styles.planHeaderTitleSpacing}>
        {planDisplayName}
      </TitleText>

      <View style={styles.planContainer}>
        <View style={styles.phaseInfoContainer}>
          <Text style={styles.phaseInfo}>{phaseInfo.line1}</Text>
          <Text style={styles.phaseInfo}>{phaseInfo.line2}</Text>
        </View>

        <View style={styles.progressContainer}>
          <Animated.View
            style={[styles.ripple, styles.ripple3, rippleStyle3]}
          />
          <Animated.View
            style={[styles.ripple, styles.ripple2, rippleStyle2]}
          />
          <Animated.View
            style={[styles.ripple, styles.ripple1, rippleStyle1]}
          />

          <Animated.View style={[styles.centerCircle, centerStyle]}>
            <Text style={styles.phaseTimeText}>{phaseTime}s</Text>
            <Text style={styles.phaseText}>
              {getPhaseLabel({ phase: currentPhase, intl })}
            </Text>
          </Animated.View>
        </View>
      </View>

      <View style={styles.buttonContainer}>
        <AppButton
          title={intl.formatMessage({ id: "training.actions.exit" })}
          onPress={cleanupAndExit}
          style={styles.actionButton}
        />
        <AppButton
          title={intl.formatMessage({
            id: isPaused ? "training.actions.resume" : "training.actions.pause",
          })}
          onPress={togglePause}
          variant={isPaused ? "secondary" : "primary"}
          style={styles.actionButton}
        />
      </View>

      {showCelebrate ? (
        <View style={styles.celebrateOverlay}>
          <Animated.View style={[styles.celebrateCard, celebrateCardStyle]}>
            <Text style={styles.celebrateTitle}>
              {intl.formatMessage({ id: "training.complete.title" })}
            </Text>
            <Text style={styles.celebrateSubtitle}>
              {intl.formatMessage({ id: "training.complete.subtitle" })}
            </Text>
            <Text style={styles.celebrateEmoji}>🎉 ✨ 🌸 🎊 ✨ 🎉</Text>
            <TouchableOpacity
              style={styles.celebrateButton}
              onPress={cleanupAndExit}
            >
              <Text style={styles.celebrateButtonText}>
                {intl.formatMessage({ id: "training.complete.backHome" })}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  settingButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: alpha.primary20,
    justifyContent: "center",
    alignItems: "center",
  },
  settingButtonActive: {
    backgroundColor: colors.card.background,
  },
  planHeaderTitleSpacing: {
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
  },
  planContainer: {
    backgroundColor: colors.card.background,
    marginHorizontal: SCREEN_PADDING_HORIZONTAL,
    borderRadius: CARD_BORDER_RADIUS + 4,
    padding: SPACING.xxl,
    alignItems: "center",
    width: "90%",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  phaseInfoContainer: {
    width: "100%",
    marginBottom: 24,
  },
  phaseInfo: {
    fontSize: 16,
    fontFamily: "font-regular",
    color: colors.text.primary,
    textAlign: "center",
    lineHeight: 24,
  },
  progressContainer: {
    width: 280,
    height: 280,
    justifyContent: "center",
    alignItems: "center",
  },
  ripple: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 16,
    borderColor: colors.primaryLight,
  },
  ripple1: {
    borderColor: colors.primaryLight,
  },
  ripple2: {
    borderColor: alpha.primary30,
  },
  ripple3: {
    borderColor: alpha.primary10,
  },
  centerCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: alpha.primary20,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: colors.primaryLight,
  },
  phaseTimeText: {
    fontSize: 44,
    fontFamily: "font-bold",
    color: colors.primary,
  },
  phaseText: {
    fontSize: 28,
    fontFamily: "font-bold",
    color: colors.text.primary,
    marginTop: 8,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "center",
    width: "88%",
    alignSelf: "center",
    marginTop: SPACING.xl + SPACING.md,
    gap: SPACING.sm,
  },
  actionButton: {
    flex: 1,
  },
  celebrateOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  celebrateCard: {
    width: "100%",
    backgroundColor: colors.card.background,
    borderRadius: 20,
    paddingVertical: 28,
    paddingHorizontal: SPACING.xl,
    alignItems: "center",
  },
  celebrateTitle: {
    fontSize: 28,
    fontFamily: "font-bold",
    color: colors.primary,
  },
  celebrateSubtitle: {
    marginTop: 10,
    fontSize: 20,
    fontFamily: "font-bold",
    color: colors.text.primary,
  },
  celebrateEmoji: {
    marginTop: 14,
    fontSize: 28,
  },
  celebrateButton: {
    marginTop: 22,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: "rgba(224, 138, 156, 0.4)",
    borderRadius: 12,
    paddingVertical: SPACING.md,
    paddingHorizontal: 28,
  },
  celebrateButtonText: {
    fontSize: 18,
    fontFamily: "font-bold",
    color: colors.text.light,
  },
});
