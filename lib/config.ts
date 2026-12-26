import { getLocales } from "expo-localization";

export type SupportedLocale = "zh-CN" | "en-US";

// 预留：后续如果需要强制语言，可在这里返回指定值。
const resolveForcedLocale = (): SupportedLocale | null => {
  return null;
};

export const resolveSystemLocale = (): SupportedLocale => {
  const languageCode = getLocales()[0]?.languageCode?.toLowerCase();
  return languageCode === "zh" ? "zh-CN" : "en-US";
};

export const getDefaultLocale = (): SupportedLocale => {
  const forcedLocale = resolveForcedLocale();
  if (forcedLocale) return forcedLocale;
  return resolveSystemLocale();
};
