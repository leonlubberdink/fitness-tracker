"use client";

import Button, { type ButtonProps } from "@mui/material/Button";
import { useFormStatus } from "react-dom";

/** A submit button that shows when its form is being sent. */
export function FormStatusButton(props: ButtonProps) {
  const { pending } = useFormStatus();

  return <Button type="submit" {...props} loading={pending} />;
}
