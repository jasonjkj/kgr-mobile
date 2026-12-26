export type TrainingGroupConfig = {
  tightenSeconds: number;
  relaxSeconds: number;
  restSeconds: number;
  repetitions: number;
};

export type TrainingPlanConfig = {
  id: string;
  name: string;
  groups: TrainingGroupConfig[];
};

export const DIFFICULTY_LEVELS = Array.from({ length: 10 }, (_, i) => `Lv${i + 1}`);


export const defaultPlans: TrainingPlanConfig[] = [
  {
    id: "1",
    name: "Lv1",
    groups: [
      { tightenSeconds: 3, relaxSeconds: 3, restSeconds: 6, repetitions: 10 },
    ],
  },
  {
    id: "2",
    name: "Lv2",
    groups: [
      { tightenSeconds: 3, relaxSeconds: 3, restSeconds: 6, repetitions: 12 },
      { tightenSeconds: 4, relaxSeconds: 4, restSeconds: 6, repetitions: 10 },
    ],
  },
  {
    id: "3",
    name: "Lv3",
    groups: [
      { tightenSeconds: 4, relaxSeconds: 4, restSeconds: 5, repetitions: 12 },
      { tightenSeconds: 5, relaxSeconds: 5, restSeconds: 5, repetitions: 10 },
    ],
  },
  {
    id: "4",
    name: "Lv4",
    groups: [
      { tightenSeconds: 5, relaxSeconds: 5, restSeconds: 5, repetitions: 15 },
      { tightenSeconds: 6, relaxSeconds: 5, restSeconds: 5, repetitions: 12 },
    ],
  },
  {
    id: "5",
    name: "Lv5",
    groups: [
      { tightenSeconds: 6, relaxSeconds: 5, restSeconds: 4, repetitions: 15 },
      { tightenSeconds: 7, relaxSeconds: 5, restSeconds: 4, repetitions: 12 },
      { tightenSeconds: 1, relaxSeconds: 1, restSeconds: 3, repetitions: 10 },
    ],
  },
  {
    id: "6",
    name: "Lv6",
    groups: [
      { tightenSeconds: 7, relaxSeconds: 4, restSeconds: 4, repetitions: 15 },
      { tightenSeconds: 8, relaxSeconds: 4, restSeconds: 4, repetitions: 12 },
      { tightenSeconds: 1, relaxSeconds: 1, restSeconds: 3, repetitions: 12 },
    ],
  },
  {
    id: "7",
    name: "Lv7",
    groups: [
      { tightenSeconds: 8, relaxSeconds: 4, restSeconds: 3, repetitions: 15 },
      { tightenSeconds: 9, relaxSeconds: 3, restSeconds: 3, repetitions: 12 },
      { tightenSeconds: 1, relaxSeconds: 1, restSeconds: 2, repetitions: 15 },
    ],
  },
  {
    id: "8",
    name: "Lv8",
    groups: [
      { tightenSeconds: 9, relaxSeconds: 3, restSeconds: 3, repetitions: 15 },
      { tightenSeconds: 10, relaxSeconds: 3, restSeconds: 3, repetitions: 12 },
      { tightenSeconds: 1, relaxSeconds: 1, restSeconds: 2, repetitions: 18 },
    ],
  },
  {
    id: "9",
    name: "Lv9",
    groups: [
      { tightenSeconds: 10, relaxSeconds: 3, restSeconds: 2, repetitions: 15 },
      { tightenSeconds: 10, relaxSeconds: 2, restSeconds: 2, repetitions: 12 },
      { tightenSeconds: 1, relaxSeconds: 1, restSeconds: 2, repetitions: 20 },
    ],
  },
  {
    id: "10",
    name: "Lv10",
    groups: [
      { tightenSeconds: 10, relaxSeconds: 2, restSeconds: 2, repetitions: 15 },
      { tightenSeconds: 12, relaxSeconds: 2, restSeconds: 2, repetitions: 12 },
      { tightenSeconds: 1, relaxSeconds: 1, restSeconds: 1, repetitions: 25 },
    ],
  },
];

export const innerPlan: TrainingPlanConfig[] = [
  {
    id: "sedentary-recovery",
    name: "久坐恢复",
    groups: [
      { tightenSeconds: 5, relaxSeconds: 6, restSeconds: 6, repetitions: 15 },
      { tightenSeconds: 3, relaxSeconds: 3, restSeconds: 5, repetitions: 20 },
      { tightenSeconds: 5, relaxSeconds: 5, restSeconds: 4, repetitions: 12 },
    ],
  },
  {
    id: "postpartum-strength",
    name: "产后巩固",
    groups: [
      { tightenSeconds: 5, relaxSeconds: 6, restSeconds: 6, repetitions: 12 },
      { tightenSeconds: 3, relaxSeconds: 3, restSeconds: 5, repetitions: 10 },
      { tightenSeconds: 3, relaxSeconds: 3, restSeconds: 4, repetitions: 15 },
    ],
  },
  {
    id: "relax-mode",
    name: "休闲模式",
    groups: [
      { tightenSeconds: 3, relaxSeconds: 4, restSeconds: 6, repetitions: 8 },
      { tightenSeconds: 5, relaxSeconds: 5, restSeconds: 5, repetitions: 6 },
      { tightenSeconds: 1, relaxSeconds: 1, restSeconds: 2, repetitions: 15 },
    ],
  },
];


export const customPlanTemplate: TrainingPlanConfig[] = [
  {
    id: "custom-plan",
    name: "自定义方案",
    groups: [
      { tightenSeconds: 6, relaxSeconds: 6, restSeconds: 6, repetitions: 10 },
      { tightenSeconds: 4, relaxSeconds: 5, restSeconds: 5, repetitions: 10 },
    ],
  },
];

