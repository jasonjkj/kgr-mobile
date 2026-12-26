import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { colors } from "../lib/theme";
import {
  CARD_BORDER_RADIUS,
  SMALL_BORDER_RADIUS,
  SPACING,
} from "../lib/layout-constants";

import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { AppButton } from "../components/AppButton";
import { PageTopBar } from "../components/PageTopBar";
import { TitleText } from "../components/TitleText";
import {
  useConfig,
  useConfigActions,
  useHydrated,
} from "../lib/app-store";
import {
  customPlanTemplate,
  defaultPlans,
  DIFFICULTY_LEVELS,
  innerPlan,
  type TrainingPlanConfig,
} from "../lib/training-config";

type PlanField =
  | "tightenSeconds"
  | "relaxSeconds"
  | "restSeconds"
  | "repetitions";

const CUSTOM_PLAN_ID = customPlanTemplate[0]?.id ?? "custom-plan";
const CUSTOM_PLAN_NAME = customPlanTemplate[0]?.name ?? "custom-plan";

const PLAN_NAME_MESSAGE_BY_ID: Record<string, string> = {
  "sedentary-recovery": "settings.plan.sedentaryRecovery",
  "postpartum-strength": "settings.plan.postpartumStrength",
  "relax-mode": "settings.plan.relaxMode",
  [CUSTOM_PLAN_ID]: "settings.plan.custom",
};

const CREATED_PLAN_IDS = new Set(innerPlan.map((plan) => plan.id));

const isDefaultPlanId = (planId: string) =>
  defaultPlans.some((plan) => plan.id === planId);

const isCreatedPlanId = (planId: string) => CREATED_PLAN_IDS.has(planId);

const clampValue = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const resolveSelectedPlanIdForMode = (
  planList: TrainingPlanConfig[],
  selectedId: string,
  customMode: boolean,
): string => {
  if (customMode) {
    const existsInList = planList.some((plan) => plan.id === selectedId);
    if (
      (isCreatedPlanId(selectedId) || selectedId === CUSTOM_PLAN_ID) &&
      existsInList
    ) {
      return selectedId;
    }

    return innerPlan[0]?.id ?? CUSTOM_PLAN_ID ?? planList[0]?.id;
  }

  if (isDefaultPlanId(selectedId)) return selectedId;
  return defaultPlans[0]?.id ?? planList[0]?.id ?? CUSTOM_PLAN_ID;
};

const getCustomPlan = (
  sourcePlans: TrainingPlanConfig[],
): TrainingPlanConfig => {
  const existingCustom = sourcePlans.find((plan) => plan.id === CUSTOM_PLAN_ID);

  if (existingCustom) {
    return {
      ...existingCustom,
      id: CUSTOM_PLAN_ID,
      name: CUSTOM_PLAN_NAME,
    };
  }

  const seed = customPlanTemplate[0];
  if (seed) {
    return {
      id: CUSTOM_PLAN_ID,
      name: CUSTOM_PLAN_NAME,
      groups: seed.groups.map((group) => ({ ...group })),
    };
  }

  return {
    id: CUSTOM_PLAN_ID,
    name: CUSTOM_PLAN_NAME,
    groups: defaultPlans[0].groups.map((group) => ({ ...group })),
  };
};

const normalizePlansForSettings = (
  sourcePlans: TrainingPlanConfig[],
): TrainingPlanConfig[] => {
  const defaults = defaultPlans.map((plan) => {
    const matched = sourcePlans.find((p) => p.id === plan.id);
    return matched ? { ...matched, name: plan.name } : { ...plan };
  });

  const created = innerPlan.map((plan) => {
    const matched = sourcePlans.find((p) => p.id === plan.id);
    return matched ? { ...matched, name: plan.name } : { ...plan };
  });

  return [...defaults, ...created, getCustomPlan(sourcePlans)];
};

const arePlansEqual = (
  left: TrainingPlanConfig[],
  right: TrainingPlanConfig[],
): boolean => {
  if (left.length !== right.length) return false;

  return left.every((plan, planIndex) => {
    const otherPlan = right[planIndex];
    if (!otherPlan) return false;
    if (plan.id !== otherPlan.id || plan.name !== otherPlan.name) return false;
    if (plan.groups.length !== otherPlan.groups.length) return false;

    return plan.groups.every((group, groupIndex) => {
      const otherGroup = otherPlan.groups[groupIndex];
      if (!otherGroup) return false;

      return (
        group.tightenSeconds === otherGroup.tightenSeconds &&
        group.relaxSeconds === otherGroup.relaxSeconds &&
        group.restSeconds === otherGroup.restSeconds &&
        group.repetitions === otherGroup.repetitions
      );
    });
  });
};

export default function Settings() {
  const intl = useIntl();
  const config = useConfig();
  const hydrated = useHydrated();
  const { updateConfig } = useConfigActions();
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [selectedDifficulty, setSelectedDifficulty] = useState("Lv1");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [autoUpgrade, setAutoUpgrade] = useState(true);
  const [plans, setPlans] = useState<TrainingPlanConfig[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const isSyncingFromStoreRef = useRef(false);

  useEffect(() => {
    if (!hydrated) return;
    const normalizedPlans = normalizePlansForSettings(config.plans);
    const nextSelectedPlanId = resolveSelectedPlanIdForMode(
      normalizedPlans,
      config.selectedPlanId,
      config.customMode,
    );

    isSyncingFromStoreRef.current = true;
    setIsCustomMode(config.customMode);
    const selectedDefaultPlan = defaultPlans.find(
      (plan) => plan.id === nextSelectedPlanId,
    );
    setSelectedDifficulty(
      selectedDefaultPlan?.name ?? defaultPlans[0]?.name ?? "Lv1",
    );
    setSelectedPlanId(nextSelectedPlanId);
    setAutoUpgrade(config.customMode ? false : config.autoUpgrade);
    setPlans(normalizedPlans);
  }, [config, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (plans.length === 0) return;

    if (isSyncingFromStoreRef.current) {
      isSyncingFromStoreRef.current = false;
      return;
    }

    const normalizedStorePlans = normalizePlansForSettings(config.plans);
    const activePlan =
      plans.find((plan) => plan.id === selectedPlanId) ?? plans[0];
    if (!activePlan) return;

    const nextSelectedPlanId = activePlan.id;
    const nextSelectedPlanName = activePlan.name;

    const hasChanges =
      config.customMode !== isCustomMode ||
      config.autoUpgrade !== autoUpgrade ||
      config.selectedPlanId !== nextSelectedPlanId ||
      config.selectedPlan !== nextSelectedPlanName ||
      !arePlansEqual(normalizedStorePlans, plans);

    if (!hasChanges) return;

    void updateConfig({
      customMode: isCustomMode,
      selectedPlan: nextSelectedPlanName,
      selectedPlanId: nextSelectedPlanId,
      autoUpgrade: isCustomMode ? false : autoUpgrade,
      plans,
    });
  }, [
    autoUpgrade,
    config,
    hydrated,
    isCustomMode,
    plans,
    selectedPlanId,
    updateConfig,
  ]);

  const selectedPlan =
    plans.find((plan) => plan.id === selectedPlanId) ?? plans[0];
  const customModePlans = plans.filter(
    (plan) => isCreatedPlanId(plan.id) || plan.id === CUSTOM_PLAN_ID,
  );
  const canEditSelectedPlan =
    isCustomMode && selectedPlan?.id === CUSTOM_PLAN_ID;

  const getPlanDisplayName = (plan?: TrainingPlanConfig) => {
    if (!plan) return "-";
    const messageId = PLAN_NAME_MESSAGE_BY_ID[plan.id];
    if (!messageId) return plan.name;
    return intl.formatMessage({ id: messageId });
  };

  useEffect(() => {
    if (!isCustomMode) return;
    if (!autoUpgrade) return;
    setAutoUpgrade(false);
  }, [autoUpgrade, isCustomMode]);

  const updatePlanValue = (
    groupIndex: number,
    field: PlanField,
    delta: number,
  ) => {
    if (!selectedPlan || !canEditSelectedPlan) return;

    setPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== selectedPlan.id) return plan;

        const group = plan.groups[groupIndex];
        if (!group) return plan;
        const current = group[field];
        const next =
          field === "repetitions"
            ? clampValue(current + delta, 1, 60)
            : clampValue(current + delta, 1, 30);

        const nextGroups = plan.groups.map((item, index) =>
          index === groupIndex ? { ...item, [field]: next } : item,
        );
        return { ...plan, groups: nextGroups };
      }),
    );
  };

  const addGroup = () => {
    if (!selectedPlan || !canEditSelectedPlan) return;
    setPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== selectedPlan.id) return plan;
        if (plan.groups.length >= 4) return plan;
        const last = plan.groups[plan.groups.length - 1];
        return {
          ...plan,
          groups: [...plan.groups, { ...last }],
        };
      }),
    );
  };

  const removeGroup = (groupIndex: number) => {
    if (!selectedPlan || !canEditSelectedPlan) return;
    setPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== selectedPlan.id) return plan;
        if (plan.groups.length <= 1) return plan;
        return {
          ...plan,
          groups: plan.groups.filter((_, index) => index !== groupIndex),
        };
      }),
    );
  };

  const resetCustomPlanToDefault = () => {
    const seed = customPlanTemplate[0] ?? defaultPlans[0];
    if (!seed) return;

    setSelectedPlanId(CUSTOM_PLAN_ID);
    setPlans((prev) =>
      prev.map((plan) =>
        plan.id === CUSTOM_PLAN_ID
          ? {
              ...plan,
              groups: seed.groups.map((group) => ({ ...group })),
            }
          : plan,
      ),
    );
  };

  return (
    <View style={styles.container}>
      <PageTopBar
        fallbackHref="/(tabs)"
        title={intl.formatMessage({ id: "settings.title" })}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <TitleText variant="level2">
            {intl.formatMessage({ id: "settings.mode.title" })}
          </TitleText>
          <View style={styles.switchContainer}>
            <TouchableOpacity
              style={[
                styles.switchOption,
                !isCustomMode && styles.switchOptionActive,
              ]}
              onPress={() => {
                setIsCustomMode(false);
                const fallbackDefaultId =
                  defaultPlans[0]?.id ?? plans[0]?.id ?? CUSTOM_PLAN_ID;
                setSelectedPlanId((prev) =>
                  isDefaultPlanId(prev) ? prev : fallbackDefaultId,
                );
              }}
            >
              <Text
                style={[
                  styles.switchText,
                  !isCustomMode && styles.switchTextActive,
                ]}
              >
                {intl.formatMessage({ id: "settings.mode.default" })}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.switchOption,
                isCustomMode && styles.switchOptionActive,
              ]}
              onPress={() => {
                setIsCustomMode(true);
                setSelectedPlanId((prev) => {
                  if (isCreatedPlanId(prev) || prev === CUSTOM_PLAN_ID)
                    return prev;
                  return innerPlan[0]?.id ?? CUSTOM_PLAN_ID;
                });
              }}
            >
              <Text
                style={[
                  styles.switchText,
                  isCustomMode && styles.switchTextActive,
                ]}
              >
                {intl.formatMessage({ id: "settings.mode.custom" })}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {!isCustomMode ? (
          <View style={styles.section}>
            <View style={styles.formField}>
              <TitleText variant="level3">
                {intl.formatMessage({ id: "settings.auto.autoUpgrade" })}
              </TitleText>
              <View style={styles.formControlRow}>
                <TouchableOpacity
                  style={[
                    styles.autoUpgradeSwitch,
                    autoUpgrade && styles.autoUpgradeSwitchActive,
                  ]}
                  onPress={() => setAutoUpgrade(!autoUpgrade)}
                >
                  <View
                    style={[
                      styles.autoUpgradeKnob,
                      autoUpgrade && styles.autoUpgradeKnobActive,
                    ]}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.formField}>
              <TitleText variant="level3">
                {intl.formatMessage({ id: "settings.auto.currentDifficulty" })}
              </TitleText>
              <View style={styles.formControlRow}>
                <Text style={styles.currentDifficulty}>
                  {selectedDifficulty}
                </Text>
              </View>
            </View>

            <View style={styles.formField}>
              <TitleText variant="level3">
                {intl.formatMessage({ id: "settings.auto.switchDifficulty" })}
              </TitleText>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowPicker(true)}
              >
                <Text style={styles.pickerButtonText}>
                  {selectedDifficulty}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.section}>
            <View style={styles.formField}>
              <TitleText variant="level2">
                {intl.formatMessage({ id: "settings.custom.selectPlan" })}
              </TitleText>
              <View style={styles.customPlansContainer}>
                {customModePlans.map((plan) => (
                  <TouchableOpacity
                    key={plan.id}
                    style={[
                      styles.planOption,
                      selectedPlanId === plan.id && styles.planOptionActive,
                    ]}
                    onPress={() => setSelectedPlanId(plan.id)}
                  >
                    <Text
                      style={[
                        styles.planOptionText,
                        selectedPlanId === plan.id &&
                          styles.planOptionTextActive,
                      ]}
                    >
                      {getPlanDisplayName(plan)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <TitleText variant="level2">
            {intl.formatMessage({ id: "settings.params.title" })}
          </TitleText>
          <View style={styles.paramCard}>
            {!canEditSelectedPlan && (
              <Text style={styles.readonlyHint}>
                {intl.formatMessage({ id: "settings.params.readonlyHint" })}
              </Text>
            )}
            {selectedPlan?.groups.map((group, groupIndex) => {
              const isLastGroup = groupIndex === selectedPlan.groups.length - 1;

              return (
                <View key={`${selectedPlan.id}-group-${groupIndex}`}>
                  <View style={styles.groupCard}>
                    <View style={styles.groupHeader}>
                      <TitleText
                        variant="level3"
                        style={styles.groupTitleText}
                      >
                        {intl.formatMessage(
                          { id: "settings.params.groupTitle" },
                          { index: groupIndex + 1 },
                        )}
                      </TitleText>
                      {canEditSelectedPlan && (
                        <TouchableOpacity
                          style={[
                            styles.groupDeleteButton,
                            selectedPlan.groups.length <= 1 &&
                              styles.groupDeleteButtonDisabled,
                          ]}
                          onPress={() => removeGroup(groupIndex)}
                          disabled={selectedPlan.groups.length <= 1}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={16}
                            color="#fff"
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                    <StepRow
                      label={intl.formatMessage({
                        id: "settings.params.tightenSeconds",
                      })}
                      value={group.tightenSeconds}
                      onMinus={() =>
                        updatePlanValue(groupIndex, "tightenSeconds", -1)
                      }
                      onPlus={() =>
                        updatePlanValue(groupIndex, "tightenSeconds", 1)
                      }
                      editable={canEditSelectedPlan}
                    />
                    <StepRow
                      label={intl.formatMessage({
                        id: "settings.params.relaxSeconds",
                      })}
                      value={group.relaxSeconds}
                      onMinus={() =>
                        updatePlanValue(groupIndex, "relaxSeconds", -1)
                      }
                      onPlus={() =>
                        updatePlanValue(groupIndex, "relaxSeconds", 1)
                      }
                      editable={canEditSelectedPlan}
                    />
                    <StepRow
                      label={intl.formatMessage({
                        id: "settings.params.repetitions",
                      })}
                      value={group.repetitions}
                      onMinus={() =>
                        updatePlanValue(groupIndex, "repetitions", -1)
                      }
                      onPlus={() =>
                        updatePlanValue(groupIndex, "repetitions", 1)
                      }
                      editable={canEditSelectedPlan}
                    />
                  </View>

                  {!isLastGroup && (
                    <View style={styles.groupRestRow}>
                      <StepRow
                        label={intl.formatMessage({
                          id: "settings.params.restSeconds",
                        })}
                        value={group.restSeconds}
                        onMinus={() =>
                          updatePlanValue(groupIndex, "restSeconds", -1)
                        }
                        onPlus={() =>
                          updatePlanValue(groupIndex, "restSeconds", 1)
                        }
                        editable={canEditSelectedPlan}
                      />
                    </View>
                  )}
                </View>
              );
            })}
            {canEditSelectedPlan && (
              <TouchableOpacity
                style={[
                  styles.addGroupButton,
                  (selectedPlan?.groups.length ?? 0) >= 4 &&
                    styles.addGroupButtonDisabled,
                ]}
                onPress={addGroup}
                disabled={(selectedPlan?.groups.length ?? 0) >= 4}
              >
                <Ionicons name="add-circle-outline" size={18} color="#fff" />
                <Text style={styles.addGroupText}>
                  {intl.formatMessage({ id: "settings.params.addGroup" })}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {isCustomMode && canEditSelectedPlan && (
          <AppButton
            title={intl.formatMessage({ id: "settings.actions.resetDefault" })}
            onPress={resetCustomPlanToDefault}
            style={styles.saveButton}
          />
        )}
      </ScrollView>

      <Modal visible={showPicker} transparent={true} animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setShowPicker(false)}
        >
          <View style={styles.pickerContainer}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>
                {intl.formatMessage({ id: "settings.picker.title" })}
              </Text>
            </View>
            <ScrollView style={styles.pickerContent}>
              {DIFFICULTY_LEVELS.map((diff) => (
                <TouchableOpacity
                  key={diff}
                  style={[
                    styles.pickerItem,
                    selectedDifficulty === diff && styles.pickerItemActive,
                  ]}
                  onPress={() => {
                    setSelectedDifficulty(diff);
                    const matchedPlan = defaultPlans.find(
                      (plan) => plan.name === diff,
                    );
                    if (matchedPlan) {
                      setSelectedPlanId(matchedPlan.id);
                    }
                    setShowPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerItemText,
                      selectedDifficulty === diff &&
                        styles.pickerItemTextActive,
                    ]}
                  >
                    {diff}
                  </Text>
                  {selectedDifficulty === diff && (
                    <Ionicons name="checkmark" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

function StepRow({
  label,
  value,
  onMinus,
  onPlus,
  editable = true,
}: {
  label: string;
  value: number;
  onMinus: () => void;
  onPlus: () => void;
  editable?: boolean;
}) {
  return (
    <View style={styles.stepRow}>
      <Text style={styles.stepLabel}>{label}</Text>
      {editable ? (
        <View style={styles.stepControls}>
          <TouchableOpacity style={styles.stepButton} onPress={onMinus}>
            <Ionicons name="remove" size={20} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.stepValue}>{value}</Text>
          <TouchableOpacity style={styles.stepButton} onPress={onPlus}>
            <Ionicons name="add" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>
      ) : (
        <Text style={styles.readonlyValue}>{value}</Text>
      )}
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
  section: {
    marginHorizontal: SPACING.xl + 10,
    marginBottom: SPACING.xl,
  },
  switchContainer: {
    flexDirection: "row",
    backgroundColor: colors.card.background,
    borderRadius: CARD_BORDER_RADIUS,
    padding: SPACING.xs,
  },
  switchOption: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: "center",
    borderRadius: 15,
  },
  switchOptionActive: {
    backgroundColor: colors.primaryLight,
  },
  switchText: {
    fontSize: 16,
    fontFamily: "font-bold",
    color: colors.text.secondary,
  },
  switchTextActive: {
    color: colors.text.primary,
  },
  formField: {
    marginBottom: SPACING.xl,
  },
  formControlRow: {
    minHeight: 44,
    justifyContent: "center",
  },
  currentDifficulty: {
    fontSize: 24,
    fontFamily: "font-bold",
    color: colors.text.primary,
  },
  autoUpgradeSwitch: {
    width: 60,
    height: 32,
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
    padding: 2,
    justifyContent: "center",
  },
  autoUpgradeSwitchActive: {
    backgroundColor: colors.primary,
  },
  autoUpgradeKnob: {
    width: 28,
    height: 28,
    backgroundColor: colors.card.background,
    borderRadius: 14,
    transform: [{ translateX: 0 }],
  },
  autoUpgradeKnobActive: {
    transform: [{ translateX: 28 }],
  },
  switchLabel: {
    fontSize: 18,
    fontFamily: "font-regular",
    color: colors.text.primary,
    marginBottom: SPACING.md,
    textAlign: "center",
  },
  pickerButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.card.background,
    borderRadius: SMALL_BORDER_RADIUS + 2,
    paddingHorizontal: SPACING.xl,
    paddingVertical: 14,
  },
  pickerButtonText: {
    fontSize: 18,
    fontFamily: "font-bold",
    color: colors.text.primary,
  },
  customPlansContainer: {
    gap: SPACING.md,
  },
  planOption: {
    paddingVertical: SPACING.md + 4,
    backgroundColor: colors.card.background,
    borderRadius: SMALL_BORDER_RADIUS + 2,
    alignItems: "center",
  },
  planOptionActive: {
    backgroundColor: colors.primary,
  },
  planOptionText: {
    fontSize: 18,
    fontFamily: "font-bold",
    color: colors.text.primary,
  },
  planOptionTextActive: {
    color: colors.text.light,
  },
  paramCard: {
    backgroundColor: colors.card.background,
    borderRadius: CARD_BORDER_RADIUS,
    padding: SPACING.md,
  },
  readonlyHint: {
    fontSize: 14,
    fontFamily: "font-regular",
    color: colors.text.secondary,
    marginBottom: SPACING.xs,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepLabel: {
    fontSize: 16,
    fontFamily: "font-regular",
    color: colors.text.primary,
  },
  stepControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  stepButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  stepValue: {
    minWidth: 30,
    textAlign: "center",
    fontSize: 18,
    fontFamily: "font-bold",
    color: colors.text.primary,
  },
  readonlyValue: {
    minWidth: 42,
    textAlign: "right",
    fontSize: 18,
    fontFamily: "font-bold",
    color: colors.text.primary,
    opacity: 0.95,
  },
  groupCard: {
    backgroundColor: colors.backgroundLight,
    borderRadius: SMALL_BORDER_RADIUS + 2,
    padding: SPACING.md,
    gap: 10,
  },
  groupRestRow: {
    marginVertical: 9,
    marginHorizontal: SPACING.xs,
    borderRadius: 999,
    backgroundColor: colors.backgroundLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  groupHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  groupTitleText: {
    marginBottom: 0,
  },
  groupDeleteButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  groupDeleteButtonDisabled: {
    opacity: 0.4,
  },
  addGroupButton: {
    marginTop: SPACING.xs,
    borderRadius: SMALL_BORDER_RADIUS,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: SPACING.xs,
  },
  addGroupButtonDisabled: {
    opacity: 0.5,
  },
  addGroupText: {
    fontSize: 15,
    fontFamily: "font-bold",
    color: colors.primary,
  },
  saveButton: {
    width: "80%",
    alignSelf: "center",
    marginVertical: SPACING.xl + 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "flex-end",
  },
  pickerContainer: {
    backgroundColor: colors.card.background,
    borderTopLeftRadius: SPACING.xl + 10,
    borderTopRightRadius: SPACING.xl + 10,
    paddingBottom: SPACING.xl + 10,
  },
  pickerHeader: {
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.card.border,
  },
  pickerTitle: {
    fontSize: 18,
    fontFamily: "font-bold",
    color: colors.text.primary,
  },
  pickerContent: {
    maxHeight: 400,
  },
  pickerItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.xl + 10,
    paddingVertical: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.card.border,
  },
  pickerItemActive: {
    backgroundColor: colors.background,
  },
  pickerItemText: {
    fontSize: 20,
    fontFamily: "font-regular",
    color: colors.text.primary,
  },
  pickerItemTextActive: {
    fontFamily: "font-bold",
    color: colors.primary,
  },
});
