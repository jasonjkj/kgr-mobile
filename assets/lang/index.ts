import { createIntl, createIntlCache, type PrimitiveType } from "react-intl";
import enUS from "./en-US";
import zhCN from "./zh-CN";

import { getDefaultLocale } from "../../lib/config";

export const DEFAULT_LOCALE = getDefaultLocale() as AppLocale;

export const messages = {
  "zh-CN": zhCN,
  "en-US": enUS,
} as const;

export type AppLocale = keyof typeof messages;
export type MessageId = keyof (typeof messages)["zh-CN"];

type MessageValues = Record<string, PrimitiveType>;

const cache = createIntlCache();

const resolveLocale = (locale?: string): AppLocale => {
  if (locale && locale in messages) {
    return locale as AppLocale;
  }
  return DEFAULT_LOCALE in messages ? DEFAULT_LOCALE : "zh-CN";
};

export const getMessagesByLocale = (locale?: string) => {
  const finalLocale = resolveLocale(locale);
  return messages[finalLocale];
};

export const formatMessage = (
  locale: string | undefined,
  id: MessageId,
  values?: MessageValues,
) => {
  const finalLocale = resolveLocale(locale);
  const intl = createIntl(
    {
      locale: finalLocale,
      defaultLocale: DEFAULT_LOCALE,
      messages: messages[finalLocale],
    },
    cache,
  );

  return intl.formatMessage({ id }, values);
};
