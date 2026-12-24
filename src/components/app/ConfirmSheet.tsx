"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { Sheet } from "./Sheet";

/** Asks once before something that is hard to undo. */
export function ConfirmSheet({
  open,
  title,
  text,
  confirmLabel,
  isPending,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <Typography color="text.secondary" sx={{ px: 1, pb: 5 }}>
        {text}
      </Typography>
      <Box sx={{ display: "flex", gap: 2.5 }}>
        <Button variant="outlined" onClick={onClose} sx={{ flex: 1 }}>
          Keep it
        </Button>
        <Button
          variant="contained"
          loading={isPending}
          onClick={onConfirm}
          sx={{ flex: 1 }}
        >
          {confirmLabel}
        </Button>
      </Box>
    </Sheet>
  );
}
