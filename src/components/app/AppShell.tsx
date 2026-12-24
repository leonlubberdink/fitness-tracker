import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import type { ReactNode } from "react";

import { night } from "@/nightTheme";

import { ActiveWorkoutBanner } from "./ActiveWorkoutBanner";
import { AppBottomNavigation } from "./AppBottomNavigation";
import { AppDesktopNavigation } from "./AppDesktopNavigation";
import { UserTimeZoneSync } from "./UserTimeZoneSync";

type AppShellProps = {
  children: ReactNode;
  activeWorkoutHref: string | null;
  userTimeZone: string;
};

const containerSx = {
  px: { xs: 2, md: 3 },
  width: "100%",
  maxWidth: { xs: 600, md: 1280 },
  mx: "auto",
} as const;

/** The workout screen hides everything marked "app-chrome". */
export function AppShell({
  children,
  activeWorkoutHref,
  userTimeZone,
}: AppShellProps) {
  return (
    <Box sx={{ minHeight: "100dvh", color: "text.primary" }}>
      <UserTimeZoneSync initialTimeZone={userTimeZone} />

      <AppBar
        className="app-chrome"
        position="sticky"
        elevation={0}
        sx={{
          display: { xs: "none", md: "block" },
          border: 0,
          borderBottom: `1px solid ${night.line}`,
          bgcolor: night.background,
          backgroundImage: "none",
        }}
      >
        <Container maxWidth={false} sx={containerSx}>
          <AppDesktopNavigation />
        </Container>
      </AppBar>

      <Container className="app-chrome" maxWidth={false} sx={containerSx}>
        <ActiveWorkoutBanner activeWorkoutHref={activeWorkoutHref} />
      </Container>

      <Container
        maxWidth={false}
        component="main"
        sx={{
          ...containerSx,
          pt: { xs: 3, md: 4 },
          pb: { xs: "calc(112px + env(safe-area-inset-bottom))", md: 5 },
        }}
      >
        {children}
      </Container>

      <AppBottomNavigation />
    </Box>
  );
}
