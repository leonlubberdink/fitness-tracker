"use client";

import { useState } from "react";

import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import NextLink from "@/components/app/NextLink";
import { cardSx, NightPage } from "@/components/app/NightPage";
import { useNotices } from "@/components/app/notices";
import { night } from "@/nightTheme";

import { ExportButton } from "./export-sheet";

export type HistoryItem = {
  id: string;
  month: string;
  weekday: string;
  day: string;
  name: string;
  detail: string;
  ending: string | null;
};

const FIRST_COUNT = 30;

export function HistoryScreen({ sessions }: { sessions: HistoryItem[] }) {
  const { notify, bar } = useNotices();
  const [isAllShown, setIsAllShown] = useState(false);
  const months = new Map<string, HistoryItem[]>();

  for (const session of isAllShown
    ? sessions
    : sessions.slice(0, FIRST_COUNT)) {
    months.set(session.month, [...(months.get(session.month) ?? []), session]);
  }

  return (
    <NightPage
      title="Progress"
      hasTabs
      notices={bar}
      actions={<ExportButton notify={notify} />}
    >
      {sessions.length === 0 ? (
        <Typography color="text.secondary" sx={{ ...cardSx, p: 4 }}>
          Your finished workouts appear here.
        </Typography>
      ) : null}

      {[...months].map(([month, monthSessions]) => (
        <Box component="section" key={month} aria-label={month}>
          <Typography
            component="h2"
            sx={{ px: 0.5, pb: 2, fontSize: 15, fontWeight: 650 }}
          >
            {month}
          </Typography>
          <Box
            component="ul"
            sx={{ ...cardSx, m: 0, px: 4, py: 0.5, listStyle: "none" }}
          >
            {monthSessions.map((session) => (
              <Box
                component="li"
                key={session.id}
                sx={{ "& + &": { borderTop: `1px solid ${night.line}` } }}
              >
                <SessionLink session={session} />
              </Box>
            ))}
          </Box>
        </Box>
      ))}

      {!isAllShown && sessions.length > FIRST_COUNT ? (
        <Button variant="outlined" onClick={() => setIsAllShown(true)}>
          Show older workouts
        </Button>
      ) : null}
    </NightPage>
  );
}

function SessionLink({ session }: { session: HistoryItem }) {
  return (
    <Box
      component={NextLink}
      href={`/history/${session.id}`}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 3.5,
        minHeight: 64,
        py: 2,
        color: night.text,
        "&:focus-visible": { outline: `2px solid ${night.accent}` },
      }}
    >
      <Box
        component="span"
        sx={{
          width: 32,
          color: night.muted,
          fontSize: 13,
          lineHeight: 1.3,
          textAlign: "center",
        }}
      >
        {session.weekday}{" "}
        <Box
          component="span"
          sx={{
            display: "block",
            color: night.text,
            fontSize: 18,
            fontWeight: 650,
          }}
        >
          {session.day}
        </Box>
      </Box>
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        <Box
          component="span"
          sx={{
            display: "block",
            fontSize: 17,
            fontWeight: 650,
            overflowWrap: "anywhere",
          }}
        >
          {session.name}
        </Box>
        <Box component="span" sx={{ color: night.muted, fontSize: 14 }}>
          {session.detail}
        </Box>
      </Box>
      {session.ending ? (
        <Box component="span" sx={{ color: night.muted, fontSize: 14 }}>
          {session.ending}
        </Box>
      ) : null}
      <ChevronRightRounded sx={{ mr: -1, color: night.muted }} />
    </Box>
  );
}
