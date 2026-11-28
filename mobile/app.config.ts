import type { ConfigContext, ExpoConfig } from "expo/config";

// One codebase, two apps: APP_VARIANT=customer (default) → "Nota", APP_VARIANT=owner → "Nota Resto".
const OWNER = process.env.APP_VARIANT === "owner";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: OWNER ? "Nota Resto" : "Nota",
  owner: "vik_dev",
  slug: "nota", // one EAS project builds both variants (package/name/scheme differ)
  version: "1.0.1", // bump on native changes: runtimeVersion follows it, so OTA updates only reach matching APKs
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: OWNER ? "notaresto" : "nota",
  userInterfaceStyle: "light",
  // EAS Update: JS/screen changes ship over the air; runtime bumps with "version" (native changes need a new APK).
  runtimeVersion: { policy: "appVersion" },
  updates: { url: "https://u.expo.dev/563cb6dd-284a-4d72-941e-265f4b876839" },
  android: {
    package: OWNER ? "id.nota.resto" : "id.nota.app",
    adaptiveIcon: {
      backgroundColor: "#1F3FB8",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },
  ios: { bundleIdentifier: OWNER ? "id.nota.resto" : "id.nota.app" },
  plugins: [
    "expo-router",
    "expo-sqlite",
    // iosUrlScheme is required by the plugin; we only ship Android, so the web client's reversed id is a placeholder.
    ["@react-native-google-signin/google-signin", { iosUrlScheme: "com.googleusercontent.apps.542472138591-va4k095soaujkamon8ghvqc4l948okek" }],
    ["expo-splash-screen", { backgroundColor: "#1F3FB8", image: "./assets/images/splash-icon.png", imageWidth: 96 }],
  ],
  experiments: { typedRoutes: true, reactCompiler: true },
  extra: { app: OWNER ? "owner" : "customer", eas: { projectId: "563cb6dd-284a-4d72-941e-265f4b876839" } },
});
