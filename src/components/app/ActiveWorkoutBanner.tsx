"use client";

import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import Box from "@mui/material/Box";
import { usePathname } from "next/navigation";

import { night } from "@/nightTheme";

import NextLink from "./NextLink";

type ActiveWorkoutBannerProps = {
  activeWorkoutHref: string | null;
};

export function ActiveWorkoutBanner({
  activeWorkoutHref,
}: ActiveWorkoutBannerProps) {
  const pathname = usePathname();

  if (
    !activeWorkoutHref ||
    pathname === "/" ||
    pathname === activeWorkoutHref
  ) {
    return null;
  }

  return (
    <Box
      component={NextLink}
      href={activeWorkoutHref}
      sx={{
        display: "flex",
        alignItems: "center",
        maxWidth: 560,
        minHeight: 48,
        mt: "max(8px, env(safe-area-inset-top))",
        mx: { xs: 2, md: "auto" },
        px: 4,
        border: `1px solid ${night.accent}`,
        borderRadius: "14px",
        bgcolor: night.accentSoft,
        color: night.text,
        fontSize: 15,
        fontWeight: 600,
        "&:focus-visible": { outline: `2px solid ${night.accent}` },
      }}
    >
      <Box component="span" sx={{ flex: 1 }}>
        Workout in progress
      </Box>
      <Box component="span" sx={{ color: night.accent }}>
        Resume
      </Box>
      <ChevronRightRounded sx={{ mr: -1, color: night.accent }} />
    </Box>
  );
}
