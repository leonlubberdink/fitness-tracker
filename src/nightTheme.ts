"use client";

import { createTheme } from "@mui/material/styles";

import { night } from "./night";

const fontFamily =
  '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const nightTheme = createTheme({
  cssVariables: true,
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
