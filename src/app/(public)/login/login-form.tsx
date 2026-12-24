"use client";

import { useActionState } from "react";

import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { FormStatusButton } from "@/components/app/FormStatusButton";
import { loginAction } from "@/features/auth/actions";
import { initialLoginActionState } from "@/features/auth/state";

export function LoginForm() {
  const [state, formAction] = useActionState(
    loginAction,
    initialLoginActionState,
  );
  const emailError = state.fieldErrors.email?.[0];
  const passwordError = state.fieldErrors.password?.[0];

  return (
    <Box
      component="form"
      action={formAction}
      sx={{ display: "flex", flexDirection: "column", gap: 4 }}
    >
      <TextField
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        defaultValue={state.values.email}
        error={Boolean(emailError)}
        helperText={emailError}
        fullWidth
        required
      />
      <TextField
        label="Password"
        type="password"
        name="password"
        autoComplete="current-password"
        error={Boolean(passwordError)}
        helperText={passwordError}
        fullWidth
        required
      />
      {/* Field errors speak for themselves, right below their field. */}
      {state.error && !emailError && !passwordError ? (
        <Typography role="alert" color="error" sx={{ fontSize: 15 }}>
          {state.error}
        </Typography>
      ) : null}
      <FormStatusButton variant="contained" fullWidth>
        Sign in
      </FormStatusButton>
    </Box>
  );
}
