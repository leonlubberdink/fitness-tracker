"use client";

import type { ReactNode } from "react";

import CloseRounded from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

import { night } from "@/nightTheme";

/** A panel that slides up from the bottom, for anything not needed at first. */
export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          role: "dialog",
          "aria-label": title,
          sx: {
            width: "100%",
            maxWidth: 560,
            maxHeight: "88dvh",
            mx: "auto",
            px: 4,
            pt: 3,
            pb: "max(20px, env(safe-area-inset-bottom))",
            border: 0,
            borderTop: `1px solid ${night.line}`,
            borderRadius: "26px 26px 0 0",
            bgcolor: night.sheet,
          },
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
        <Typography
          component="h2"
          sx={{
            flex: 1,
            px: 1,
            fontSize: 21,
            fontWeight: 650,
            letterSpacing: "-0.025em",
          }}
        >
          {title}
        </Typography>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseRounded />
        </IconButton>
      </Box>
      {children}
    </Drawer>
  );
}
