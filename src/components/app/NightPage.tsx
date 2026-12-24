"use client";

import type { ComponentProps, ReactNode } from "react";

import ArrowBackIosNewRounded from "@mui/icons-material/ArrowBackIosNewRounded";
import Box from "@mui/material/Box";
import GlobalStyles from "@mui/material/GlobalStyles";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { ThemeProvider } from "@mui/material/styles";

import nightTheme, { night } from "@/nightTheme";

import { AppPageTabs } from "./AppPageTabs";
import NextLink from "./NextLink";
import { NoticeBar } from "./notices";

type NightPageProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Shows a back button in front of the title. */
  back?: { href: string; label: string };
  /** The buttons at the end of the title row. */
  actions?: ReactNode;
  /** Shows the tabs this page shares its navigation item with. */
  hasTabs?: boolean;
  /** The main action, pinned to the bottom in place of the navigation. */
  footer?: ReactNode;
  notices: ComponentProps<typeof NoticeBar>;
  children: ReactNode;
};

/** The frame of every redesigned page: one column, a title row and notices. */
export function NightPage({
  title,
  subtitle,
  back,
  actions,
  hasTabs = false,
  footer,
  notices,
  children,
}: NightPageProps) {
  return (
    <ThemeProvider theme={nightTheme}>
      <GlobalStyles
        styles={{
          ".app-header, .app-tabs": { display: "none !important" },
          ...(footer
            ? { ".app-bottom-navigation": { display: "none !important" } }
            : null),
          [nightTheme.breakpoints.down("md")]: {
            ".app-bar": { display: "none !important" },
          },
          body: {
            backgroundColor: `${night.background} !important`,
            backgroundImage: "none !important",
          },
        }}
      />
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 3,
          maxWidth: 560,
          mx: "auto",
          px: { xs: 2, md: 0 },
          pt: "env(safe-area-inset-top)",
          color: "text.primary",
          fontFamily: nightTheme.typography.fontFamily,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <Box
          component="header"
          sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 52 }}
        >
          {back ? (
            <IconButton
              component={NextLink}
              href={back.href}
              aria-label={back.label}
              sx={{ ml: -2 }}
            >
              <ArrowBackIosNewRounded sx={{ fontSize: 20 }} />
            </IconButton>
          ) : null}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              component="h1"
              sx={{
                fontSize: 26,
                lineHeight: 1.15,
                fontWeight: 650,
                letterSpacing: "-0.03em",
                overflowWrap: "anywhere",
              }}
            >
              {title}
            </Typography>
            {subtitle ? (
              <Typography
                color="text.secondary"
                sx={{ mt: 0.5, fontSize: 14, lineHeight: 1.35 }}
              >
                {subtitle}
              </Typography>
            ) : null}
          </Box>
          {actions}
        </Box>
        {hasTabs ? <AppPageTabs /> : null}
        {children}
      </Box>
      {footer ? (
        <Box
          sx={{
            position: "fixed",
            insetInline: 0,
            bottom: 0,
            zIndex: "appBar",
            px: 4,
            pt: 3.5,
            pb: "max(20px, env(safe-area-inset-bottom))",
            borderTop: `1px solid ${night.line}`,
            bgcolor: night.background,
          }}
        >
          <Box sx={{ maxWidth: 560, mx: "auto" }}>{footer}</Box>
        </Box>
      ) : null}
      <NoticeBar {...notices} />
    </ThemeProvider>
  );
}

/** The surface that groups rows on a redesigned page. */
export const cardSx = {
  border: `1px solid ${night.line}`,
  borderRadius: "20px",
  bgcolor: night.panel,
} as const;
