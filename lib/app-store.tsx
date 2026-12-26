import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getDefaultLocale } from "./config";
import {
  customPlanTemplate,
  defaultPlans,
  innerPlan,
  type TrainingGroupConfig,
  type TrainingPlanConfig,
} from "./training-config";

export type UserConfig = {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  autoUpgrade: boolean;
  customMode: boolean;
  selectedPlan: string;
  selectedPlanId: string;
  plans: TrainingPlanConfig[];
  avatarUri: string | null;
  locale: string;
};

export type TrainingRecord = {
  id: string;
  date: string;
  time: string;
  plan: string;
  durationSeconds: number;
  createdAt: string;
};

type PersistedState = {
  config: UserConfig;
  history: TrainingRecord[];
};

type AppStoreValue = {
  config: UserConfig;
  history: TrainingRecord[];
  hydrated: boolean;
  updateConfig: (patch: Partial<UserConfig>) => Promise<void>;
  clearHistory: () => Promise<void>;
  addTrainingRecord: (
    record: Omit<TrainingRecord, "id" | "createdAt">,
  ) => Promise<void>;
};

const STORAGE_KEY = "kgr:app-state";
const MAX_HISTORY = 200;

const defaultConfig: UserConfig = {
  soundEnabled: true,
  vibrationEnabled: true,
  autoUpgrade: true,
  customMode: false,
  selectedPlan: defaultPlans[0].name,
  selectedPlanId: defaultPlans[0].id,
  plans: [...defaultPlans, ...innerPlan, ...customPlanTemplate],
  avatarUri: null,
  locale: getDefaultLocale(),
};

const defaultState: PersistedState = {
  config: defaultConfig,
  history: [],
};

const AppStoreContext = createContext<AppStoreValue | null>(null);

const normalizeGroups = (groups: unknown): TrainingGroupConfig[] => {
  if (!Array.isArray(groups) || groups.length === 0) {
    return [defaultPlans[0].groups[0]];
  }

  return groups.slice(0, 4).map((group) => {
    const g = (group ?? {}) as Partial<TrainingGroupConfig>;
    return {
      tightenSeconds: Number.isFinite(g.tightenSeconds)
        ? Math.max(1, Math.floor(g.tightenSeconds!))
        : 4,
      relaxSeconds: Number.isFinite(g.relaxSeconds)
        ? Math.max(1, Math.floor(g.relaxSeconds!))
        : 6,
      restSeconds: Number.isFinite(g.restSeconds)
        ? Math.max(1, Math.floor(g.restSeconds!))
        : 4,
      repetitions: Number.isFinite(g.repetitions)
        ? Math.max(1, Math.floor(g.repetitions!))
        : 8,
    };
  });
};

const parsePlans = (plans: unknown): TrainingPlanConfig[] => {
  if (!Array.isArray(plans) || plans.length === 0) return [];

  return plans.map((plan, index) => {
    const p = (plan ?? {}) as Partial<TrainingPlanConfig> & {
      tightenSeconds?: number;
      relaxSeconds?: number;
      restSeconds?: number;
      repetitions?: number;
    };

    // Backward compatibility: single-stage legacy plan fields.
    const legacyGroup =
      Number.isFinite(p.tightenSeconds) &&
      Number.isFinite(p.relaxSeconds) &&
      Number.isFinite(p.restSeconds) &&
      Number.isFinite(p.repetitions)
        ? [
            {
              tightenSeconds: p.tightenSeconds!,
              relaxSeconds: p.relaxSeconds!,
              restSeconds: p.restSeconds!,
              repetitions: p.repetitions!,
            },
          ]
        : undefined;

    return {
      id: p.id || `plan-${index + 1}`,
      name: p.name || `计划${index + 1}`,
      groups: normalizeGroups(p.groups ?? legacyGroup),
    };
  });
};

const normalizePlans = (plans: unknown): TrainingPlanConfig[] => {
  const parsedPlans = parsePlans(plans);
  const customPlanId = customPlanTemplate[0]?.id ?? "custom-plan";

  const persistedCustomPlan = parsedPlans.find(
    (plan) => plan.id === customPlanId,
  );
  const customPlan = persistedCustomPlan
    ? {
        ...persistedCustomPlan,
        id: customPlanId,
        name: customPlanTemplate[0]?.name ?? persistedCustomPlan.name,
      }
    : {
        id: customPlanId,
        name: customPlanTemplate[0]?.name ?? "自定义方案",
        groups: (customPlanTemplate[0]?.groups ?? defaultPlans[0].groups).map(
          (group) => ({
            ...group,
          }),
        ),
      };

  // 默认方案和内置方案始终从配置文件读取；仅保留本地自定义方案内容。
  return [...defaultPlans, ...innerPlan, customPlan];
};

const normalizeConfig = (raw?: Partial<UserConfig>): UserConfig => {
  const plans = normalizePlans(raw?.plans);
  const selectedPlanId =
    typeof raw?.selectedPlanId === "string" &&
    plans.some((p) => p.id === raw.selectedPlanId)
      ? raw.selectedPlanId
      : (plans.find((p) => p.name === raw?.selectedPlan)?.id ?? plans[0].id);
  const selectedPlan =
    plans.find((p) => p.id === selectedPlanId)?.name ?? plans[0].name;

  return {
    ...defaultConfig,
    ...raw,
    plans,
    selectedPlanId,
    selectedPlan,
    avatarUri:
      typeof raw?.avatarUri === "string" || raw?.avatarUri === null
        ? (raw.avatarUri ?? null)
        : null,
    locale: typeof raw?.locale === "string" ? raw.locale : getDefaultLocale(),
  };
};

const normalizeState = (raw?: Partial<PersistedState>): PersistedState => ({
  config: normalizeConfig(raw?.config),
  history:
    raw && Array.isArray(raw.history) ? raw.history.slice(0, MAX_HISTORY) : [],
});

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(defaultState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const hydrate = async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          setState(normalizeState(JSON.parse(raw) as Partial<PersistedState>));
        }
      } finally {
        setHydrated(true);
      }
    };

    void hydrate();
  }, []);

  const persist = async (nextState: PersistedState) => {
    setState(nextState);

    const customPlanId = customPlanTemplate[0]?.id ?? "custom-plan";
    const customPlan = nextState.config.plans.find(
      (plan) => plan.id === customPlanId,
    );

    const persistedState: PersistedState = {
      ...nextState,
      config: {
        ...nextState.config,
        plans: customPlan ? [customPlan] : [],
      },
    };

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(persistedState));
  };

  const value = useMemo<AppStoreValue>(
    () => ({
      config: state.config,
      history: state.history,
      hydrated,
      updateConfig: async (patch) => {
        const nextState = {
          ...state,
          config: normalizeConfig({ ...state.config, ...patch }),
        };
        await persist(nextState);
      },
      clearHistory: async () => {
        const nextState = {
          ...state,
          history: [],
        };
        await persist(nextState);
      },
      addTrainingRecord: async (record) => {
        const nextRecord: TrainingRecord = {
          ...record,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          createdAt: new Date().toISOString(),
        };

        const nextState = {
          ...state,
          history: [nextRecord, ...state.history].slice(0, MAX_HISTORY),
        };
        await persist(nextState);
      },
    }),
    [hydrated, state],
  );

  return (
    <AppStoreContext.Provider value={value}>
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore(): AppStoreValue;
export function useAppStore<T>(selector: (state: AppStoreValue) => T): T;
export function useAppStore<T>(selector?: (state: AppStoreValue) => T) {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore must be used within AppStoreProvider");
  }

  // 无选择器时返回完整 context（向后兼容）
  if (!selector) {
    return ctx;
  }

  // 使用选择器时，通过 ref 缓存避免不必要的重渲染
  const selectorRef = useRef(selector);
  selectorRef.current = selector;

  const selectedRef = useRef<T>(selector(ctx));
  const prevCtxRef = useRef<AppStoreValue>(ctx);

  // 浅比较：如果 context 引用没变，返回缓存值
  if (prevCtxRef.current === ctx) {
    return selectedRef.current;
  }

  // context 变化时重新计算
  const newSelected = selectorRef.current(ctx);
  selectedRef.current = newSelected;
  prevCtxRef.current = ctx;

  return newSelected;
}

/**
 * 便捷 hooks：针对常用状态提供独立的 hook，避免不必要的重渲染
 */

export function useConfig() {
  return useAppStore((state) => state.config);
}

export function useHistory() {
  return useAppStore((state) => state.history);
}

export function useHydrated() {
  return useAppStore((state) => state.hydrated);
}

export function useConfigActions() {
  return useAppStore((state) => ({
    updateConfig: state.updateConfig,
  }));
}

export function useHistoryActions() {
  return useAppStore((state) => ({
    addTrainingRecord: state.addTrainingRecord,
    clearHistory: state.clearHistory,
  }));
}
