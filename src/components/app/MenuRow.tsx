"use client";

import type { ReactNode } from "react";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";

import { night } from "@/nightTheme";

import NextLink from "./NextLink";

type MenuRowProps = {
  icon?: ReactNode;
  label: string;
  detail?: string;
  onClick?: () => void;
  disabled?: boolean;
  /** Makes the row a link instead of a button. */
  href?: string;
  isCurrent?: boolean;
};

/** One choice in a sheet. */
export function MenuRow({
  icon,
  label,
  detail,
  onClick,
  disabled = false,
  href,
  isCurrent = false,
}: MenuRowProps) {
  return (
    <ButtonBase
      {...(href
        ? { component: NextLink, href }
        : { type: "button" as const, disabled })}
      aria-current={isCurrent ? "true" : undefined}
      onClick={onClick}
      sx={{
        display: "flex",
        justifyContent: "flex-start",
        gap: 3.5,
        width: "100%",
        minHeight: 56,
        px: 1,
        py: 2,
        borderBottom: `1px solid ${night.line}`,
        color: isCurrent ? night.accent : night.text,
        fontSize: 17,
        fontWeight: 550,
        textAlign: "left",
        "&.Mui-focusVisible": { outline: `2px solid ${night.accent}` },
        "&.Mui-disabled": { opacity: 0.5 },
      }}
    >
      {icon}
      <Box
        component="span"
        sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}
      >
        {label}
      </Box>
      {detail ? (
        <Box
          component="span"
          sx={{ color: night.muted, fontSize: 15, fontWeight: 400 }}
        >
          {detail}
        </Box>
      ) : null}
    </ButtonBase>
  );
}
