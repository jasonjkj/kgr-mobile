import { useFonts } from "expo-font";
import { Slot } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { IntlProvider } from "react-intl";
import { DEFAULT_LOCALE, getMessagesByLocale } from "../assets/lang";
import { AppStoreProvider, useConfig } from "../lib/app-store";

SplashScreen.preventAutoHideAsync();

function RootLayoutContent() {
  const config = useConfig();
  const locale = config.locale || DEFAULT_LOCALE;

  return (
    <IntlProvider
      locale={locale}
      defaultLocale={DEFAULT_LOCALE}
      messages={getMessagesByLocale(locale)}
      onError={(err) => {
        if (err.code === "MISSING_DATA") return;
        console.error(err);
      }}
    >
      <StatusBar style="dark" />
      <Slot />
    </IntlProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    "font-regular": require("../assets/fonts/NotoSansSC-Regular.ttf"),
    "font-light": require("../assets/fonts/NotoSansSC-Light.ttf"),
    "font-bold": require("../assets/fonts/NotoSansSC-Bold.ttf"),
  });

  if (fontsLoaded) {
    SplashScreen.hideAsync();
  }

  if (!fontsLoaded) return null;

  return (
    <AppStoreProvider>
      <RootLayoutContent />
    </AppStoreProvider>
  );
}
