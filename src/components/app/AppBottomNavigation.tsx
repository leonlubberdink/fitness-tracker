"use client";

import Box from "@mui/material/Box";
import { usePathname } from "next/navigation";

import { night } from "@/nightTheme";

import NextLink from "./NextLink";
import { getPrimaryNavValue, primaryAppNavItems } from "./appNavigation";

export function AppBottomNavigation() {
  const activeValue = getPrimaryNavValue(usePathname());

  return (
    <Box
      component="nav"
      aria-label="Main"
      className="app-chrome app-bottom-navigation"
      sx={{
        position: "fixed",
        insetInline: 0,
        bottom: 0,
        display: { xs: "flex", md: "none" },
        gap: 1.5,
        px: 3,
        pt: 1.75,
        pb: "max(9px, env(safe-area-inset-bottom))",
        borderTop: `1px solid ${night.line}`,
        bgcolor: night.background,
        zIndex: (currentTheme) => currentTheme.zIndex.appBar,
      }}
    >
      {primaryAppNavItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.value === activeValue;

        return (
          <Box
            key={item.value}
            component={NextLink}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            sx={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 0.75,
              height: 54,
              borderRadius: "14px",
              fontSize: 13,
              fontWeight: 550,
              color: isActive ? night.text : night.muted,
              bgcolor: isActive ? night.control : "transparent",
              "&:focus-visible": { outline: `2px solid ${night.accent}` },
            }}
          >
            <Icon
              sx={{ fontSize: 23, color: isActive ? night.accent : "inherit" }}
            />
            {item.label}
          </Box>
        );
      })}
    </Box>
  );
}
