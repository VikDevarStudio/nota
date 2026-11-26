/** Nota design tokens (mirrors nota/app/globals.css @theme and INFO/DESIGN.md). Light theme only. */
export const C = {
  white: "#ffffff",
  paper: "#f2f2f1",
  surface: "#ffffff",
  sheet: "#e7e8ea",
  ink: "#17181c",
  ink2: "#4b4e56",
  ink3: "#62656d",
  line: "#d7d8db",
  lineUi: "#85888f",
  tear: "#c4c6cb",
  cobalt: "#1f3fb8",
  cobaltDk: "#172f8f",
  cobaltLt: "#dde4fa",
  hl: "#ffe45c",
  hlTint: "#fff3bf",
  warnTx: "#6b5200",
  stamp: "#c9361a",
  errTx: "#a82a12",
  errTint: "#fce6e0",
  ok: "#1b7444",
  okTint: "#dcf1e4",
} as const;

export const R = { stamp: 4, badge: 8, panel: 12, ticket: 20, pill: 999 } as const;

/** Font families are loaded in the root layout (@expo-google-fonts); fall back to system until ready. */
export const F = {
  display: "FamiljenGrotesk_700Bold",
  displaySemi: "FamiljenGrotesk_600SemiBold",
  sans: "Onest_400Regular",
  sansMedium: "Onest_500Medium",
  sansSemi: "Onest_600SemiBold",
  mono: "SplineSansMono_500Medium",
} as const;

export const T = {
  hero: { fontFamily: F.display, fontSize: 32, lineHeight: 35, letterSpacing: -0.6, color: C.ink },
  title: { fontFamily: F.display, fontSize: 26, lineHeight: 30, letterSpacing: -0.4, color: C.ink },
  section: { fontFamily: F.display, fontSize: 20, lineHeight: 25, color: C.ink },
  sub: { fontFamily: F.displaySemi, fontSize: 17, lineHeight: 22, color: C.ink },
  lead: { fontFamily: F.sans, fontSize: 16, lineHeight: 24, color: C.ink },
  body: { fontFamily: F.sans, fontSize: 15, lineHeight: 22, color: C.ink },
  small: { fontFamily: F.sans, fontSize: 13, lineHeight: 19, color: C.ink2 },
  caption: { fontFamily: F.sans, fontSize: 12, lineHeight: 17, color: C.ink3 },
  num: { fontFamily: F.mono, fontSize: 15, color: C.ink },
} as const;

/** Elevation L1/L2 (thin outline + soft shadow), RN style objects. */
export const S = {
  l1: { borderWidth: 1, borderColor: "rgba(23,24,28,0.12)" },
  l2: { borderWidth: 1, borderColor: "rgba(23,24,28,0.04)", shadowColor: "#17181c", shadowOpacity: 0.09, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
} as const;
