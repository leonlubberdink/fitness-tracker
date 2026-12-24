"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { usePathname } from "next/navigation";

import { night } from "@/nightTheme";

import NextLink from "./NextLink";
import { getPrimaryNavValue, primaryAppNavItems } from "./appNavigation";

export function AppDesktopNavigation() {
  const pathname = usePathname();
  const activeValue = getPrimaryNavValue(pathname);

  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{ display: { xs: "none", md: "block" }, py: 1.5 }}
    >
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {primaryAppNavItems.map((item) => {
          const Icon = item.icon;
          const active = item.value === activeValue;

          return (
            <Box
              key={item.value}
              component={NextLink}
              href={item.href}
              aria-current={active ? "page" : undefined}
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1,
                minHeight: 44,
                px: 1.75,
                borderRadius: "10px",
                textDecoration: "none",
                color: active ? night.text : night.muted,
                bgcolor: active ? night.control : "transparent",
                "&:hover": { color: night.text },
                "&:focus-visible": {
                  outline: "2px solid",
                  outlineColor: night.accent,
                  outlineOffset: "2px",
                },
              }}
            >
              <Icon fontSize="small" />
              <Typography
                variant="button"
                component="span"
                sx={{ color: "inherit" }}
              >
                {item.label}
              </Typography>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
