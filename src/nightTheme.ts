"use client";

import { createTheme } from "@mui/material/styles";

/** Colours of the redesign. Orange marks only what to press or what is active. */
export const night = {
  background: "#0b1120",
  panel: "#121c2e",
  sheet: "#17233a",
  hero: "#1a2740",
  heroLine: "#34486d",
  control: "#1c2940",
  line: "#26334c",
  track: "#2b3c5c",
  /** Bars and marks that are not the active one. */
  mark: "#5a6f96",
  text: "#f3f6ff",
  muted: "#a9b6cb",
  accent: "#ffb36b",
  accentSoft: "#33291f",
  onAccent: "#2b1600",
} as const;

const fontFamily =
  '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

/** Applied page by page while the redesign rolls out; the rest uses `theme`. */
const nightTheme = createTheme({
  spacing: 4,
  shape: { borderRadius: 14 },
  palette: {
    mode: "dark",
    primary: { main: night.accent, contrastText: night.onAccent },
    background: { default: night.background, paper: night.panel },
    divider: night.line,
    text: { primary: night.text, secondary: night.muted },
    error: { main: "#ffb4b4" },
  },
  typography: {
    fontFamily,
    button: { fontWeight: 650, textTransform: "none" },
  },
  components: {
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
      styleOverrides: { root: { fontFamily } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: 52,
          borderRadius: 16,
          fontSize: "1rem",
          letterSpacing: "-0.01em",
        },
        outlined: {
          color: night.text,
          borderColor: night.line,
          backgroundColor: night.control,
        },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { width: 44, height: 44, color: night.text } },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: 14, backgroundColor: night.background },
        notchedOutline: { borderColor: night.line },
      },
    },
  },
});

export default nightTheme;
