import type { Metadata } from "next";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { redirectIfAuthenticated } from "@/features/auth/session";
import { night } from "@/night";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage() {
  await redirectIfAuthenticated();

  return (
    <Box
      component="main"
      sx={{
        position: "relative",
        minHeight: "100dvh",
        overflow: "hidden",
        px: 4,
        pt: "max(204px, 24dvh)",
        pb: 6,
      }}
    >
      <WeightPlate />
      <Box sx={{ position: "relative", maxWidth: 400, mx: "auto" }}>
        <Typography
          component="h1"
          sx={{
            mb: 6,
            fontSize: 34,
            fontWeight: 650,
            lineHeight: 1.2,
            letterSpacing: "-0.04em",
          }}
        >
          Sign in
        </Typography>
        <LoginForm />
      </Box>
    </Box>
  );
}

/** Decoration: a weight plate that rolls in from the corner. */
function WeightPlate() {
  return (
    <Box
      component="svg"
      aria-hidden
      viewBox="0 0 230 230"
      sx={{
        position: "absolute",
        top: -60,
        right: -30,
        width: 230,
        height: 230,
      }}
    >
      <circle cx="115" cy="115" r="113" fill={night.hero} />
      <circle cx="115" cy="115" r="84" fill={night.track} />
      <circle cx="115" cy="115" r="50" fill={night.accent} />
      <circle cx="115" cy="115" r="17" fill={night.hero} />
    </Box>
  );
}
