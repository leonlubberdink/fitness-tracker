"use client";

import Box from "@mui/material/Box";
import { usePathname } from "next/navigation";

import { night } from "@/nightTheme";

import NextLink from "./NextLink";
import { getPageTabs } from "./appNavigation";

export function AppPageTabs() {
  const pathname = usePathname();
  const tabs = getPageTabs(pathname);

  if (tabs.length === 0) {
    return null;
  }

  return (
    <Box
      component="nav"
      aria-label="Section"
      sx={{
        display: "flex",
        gap: 1,
        maxWidth: 560,
        mt: 3,
        p: 1,
        borderRadius: "14px",
        bgcolor: night.panel,
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab.href === pathname;

        return (
          <Box
            key={tab.href}
            component={NextLink}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            sx={{
              flex: 1,
              display: "grid",
              placeItems: "center",
              height: 44,
              borderRadius: "11px",
              fontSize: 15,
              fontWeight: 600,
              color: isActive ? night.text : night.muted,
              bgcolor: isActive ? night.track : "transparent",
              "&:focus-visible": { outline: `2px solid ${night.accent}` },
            }}
          >
            {tab.label}
          </Box>
        );
      })}
    </Box>
  );
}
