"use client";

import { useState } from "react";

import DownloadRounded from "@mui/icons-material/DownloadRounded";
import MoreHorizRounded from "@mui/icons-material/MoreHorizRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import type { Notice } from "@/components/app/notices";
import { Sheet } from "@/components/app/Sheet";

/** The button and sheet that download your history, on both Progress tabs. */
export function ExportButton({ notify }: { notify: (notice: Notice) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  async function download() {
    if (Boolean(start) !== Boolean(end) || start > end) {
      notify({
        severity: "error",
        text: "Choose both dates, the first one on or before the last.",
      });
      return;
    }

    setIsBusy(true);

    try {
      const params = new URLSearchParams(start ? { start, end } : undefined);
      const response = await fetch(`/api/workouts/export?${params}`, {
        cache: "no-store",
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error ?? "Not exported. Try again.");
      }

      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `workout-history-${start ? `${start}-${end}` : "all"}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setIsOpen(false);
    } catch (error) {
      notify({
        severity: "error",
        text:
          error instanceof Error ? error.message : "Not exported. Try again.",
      });
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <>
      <IconButton aria-label="Export history" onClick={() => setIsOpen(true)}>
        <MoreHorizRounded />
      </IconButton>
      <Sheet
        open={isOpen}
        title="Export history"
        onClose={() => setIsOpen(false)}
      >
        <Box
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            void download();
          }}
          sx={{ display: "flex", flexDirection: "column", gap: 4, pt: 2 }}
        >
          <Box sx={{ display: "flex", gap: 2.5 }}>
            <TextField
              label="From"
              type="date"
              value={start}
              onChange={(event) => setStart(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ flex: 1 }}
            />
            <TextField
              label="To"
              type="date"
              value={end}
              onChange={(event) => setEnd(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ flex: 1 }}
            />
          </Box>
          <Typography
            color="text.secondary"
            sx={{ mt: -2, px: 1, fontSize: 14 }}
          >
            Leave empty for everything.
          </Typography>
          <Button
            type="submit"
            variant="contained"
            startIcon={<DownloadRounded />}
            loading={isBusy}
          >
            Download as JSON
          </Button>
        </Box>
      </Sheet>
    </>
  );
}
