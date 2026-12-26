import { type TrainingPlanConfig } from "./training-config";
import type { IntlShape } from "react-intl";

export type TrainingPhase = "收紧" | "放松" | "组间休息";

export type AdjustedTrainingGroup = {
  tightenSeconds: number;
  relaxSeconds: number;
  restSeconds: number;
  repetitions: number;
};

export const createAdjustedGroups = (params: {
  plan: TrainingPlanConfig;
}) => {
  const { plan } = params;

  // 节奏与训练配置保持一致：页面展示与倒计时都按 plan.groups 原始值执行。
  const adjustedGroups: AdjustedTrainingGroup[] = plan.groups.map((group) => ({
    tightenSeconds: group.tightenSeconds,
    relaxSeconds: group.relaxSeconds,
    restSeconds: group.restSeconds,
    repetitions: group.repetitions,
  }));

  return {
    adjustedGroups,
  };
};

export const getTotalSessionSeconds = (groups: AdjustedTrainingGroup[]) =>
  groups.reduce((sum, group, index) => {
    const hasNextGroup = index < groups.length - 1;
    return (
      sum +
      group.repetitions * (group.tightenSeconds + group.relaxSeconds) +
      (hasNextGroup ? group.restSeconds : 0)
    );
  }, 0);

type PhaseChangeResult =
  | { kind: "finish" }
  | {
      kind: "continue";
      nextPhase: TrainingPhase;
      nextTime: number;
      repsDelta?: number;
      nextGroupIndex?: number;
      nextGroupRepetitions?: number;
    };

export const resolvePhaseChange = (params: {
  groups: AdjustedTrainingGroup[];
  phase: TrainingPhase;
  repsLeft: number;
  groupIndex: number;
}): PhaseChangeResult => {
  const { groups, phase, repsLeft, groupIndex } = params;
  const group = groups[groupIndex];
  if (!group) return { kind: "finish" };

  if (phase === "收紧") {
    return {
      kind: "continue",
      nextPhase: "放松",
      nextTime: group.relaxSeconds,
    };
  }

  if (phase === "放松") {
    if (repsLeft > 1) {
      return {
        kind: "continue",
        nextPhase: "收紧",
        nextTime: group.tightenSeconds,
        repsDelta: -1,
      };
    }

    const nextGroupIndex = groupIndex + 1;
    const nextGroup = groups[nextGroupIndex];
    const hasNextGroup = Boolean(nextGroup);

    if (hasNextGroup && group.restSeconds > 0) {
      return {
        kind: "continue",
        nextPhase: "组间休息",
        nextTime: group.restSeconds,
      };
    }

    if (!nextGroup) return { kind: "finish" };

    return {
      kind: "continue",
      nextPhase: "收紧",
      nextTime: nextGroup.tightenSeconds,
      nextGroupIndex,
      nextGroupRepetitions: nextGroup.repetitions,
    };
  }

  if (groupIndex >= groups.length - 1) {
    return { kind: "finish" };
  }

  const nextGroupIndex = groupIndex + 1;
  const nextGroup = groups[nextGroupIndex];
  if (!nextGroup) return { kind: "finish" };

  return {
    kind: "continue",
    nextPhase: "收紧",
    nextTime: nextGroup.tightenSeconds,
    nextGroupIndex,
    nextGroupRepetitions: nextGroup.repetitions,
  };
};

export const getPhaseDuration = (params: {
  groups: AdjustedTrainingGroup[];
  phase: TrainingPhase;
  groupIndex: number;
  fallback: number;
}) => {
  const { groups, phase, groupIndex, fallback } = params;
  const group = groups[groupIndex];
  if (!group) return fallback;

  if (phase === "收紧") return group.tightenSeconds;
  if (phase === "放松") return group.relaxSeconds;
  return group.restSeconds;
};

export const getPhaseVoice = (params: {
  phase: TrainingPhase;
  intl: IntlShape;
}) => {
  const { phase, intl } = params;

  if (phase === "收紧") {
    return intl.formatMessage({ id: "training.phase.voice.tighten" });
  }

  if (phase === "放松") {
    return intl.formatMessage({ id: "training.phase.voice.relax" });
  }

  return intl.formatMessage({ id: "training.phase.voice.rest" });
};

export const getPhaseLabel = (params: {
  phase: TrainingPhase;
  intl: IntlShape;
}) => {
  const { phase, intl } = params;

  if (phase === "收紧") {
    return intl.formatMessage({ id: "training.phase.tighten" });
  }

  if (phase === "放松") {
    return intl.formatMessage({ id: "training.phase.relax" });
  }

  return intl.formatMessage({ id: "training.phase.rest" });
};

export const getPhaseInfo = (params: {
  groups: AdjustedTrainingGroup[];
  currentPhase: TrainingPhase;
  currentGroupIndex: number;
  repetitionsLeft: number;
  intl: IntlShape;
}) => {
  const { groups, currentPhase, currentGroupIndex, repetitionsLeft, intl } =
    params;
  const g = groups[currentGroupIndex];
  if (!g) return { line1: "", line2: "" };

  if (currentPhase === "组间休息") {
    return {
      line1: intl.formatMessage(
        { id: "training.phaseInfo.rest.line1" },
        { group: currentGroupIndex + 1 },
      ),
      line2: intl.formatMessage({ id: "training.phaseInfo.remaining" }, { count: 0 }),
    };
  }

  return {
    line1: intl.formatMessage(
      { id: "training.phaseInfo.active.line1" },
      {
        current: currentGroupIndex + 1,
        total: groups.length,
        tighten: g.tightenSeconds,
        relax: g.relaxSeconds,
        rest: g.restSeconds,
      },
    ),
    line2: intl.formatMessage(
      { id: "training.phaseInfo.remaining" },
      { count: repetitionsLeft },
    ),
  };
};

export const formatTime = (seconds: number, intl: IntlShape) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return intl.formatMessage(
    { id: "training.time.format" },
    { minutes: mins, seconds: secs },
  );
};
