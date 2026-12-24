"use client";

import { useCallback, useEffect, useState } from "react";

import Alert from "@mui/material/Alert";
import Snackbar from "@mui/material/Snackbar";
import { usePathname, useSearchParams } from "next/navigation";

import { night } from "@/nightTheme";

export type Notice = { severity: "error" | "success"; text: string };

type NoticeBarProps = {
  notice: Notice | null;
  isOpen: boolean;
  close: () => void;
};

/**
 * Short messages on top of the page, so they never push its content down.
 * Also shows the message an action adds to the address when it redirects here.
 */
export function useNotices() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const error = searchParams.get("error")?.trim();
  const success = searchParams.get("success")?.trim();
  const urlText = error || success || null;
  const [shownUrlText, setShownUrlText] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const notify = useCallback((nextNotice: Notice) => {
    setNotice(nextNotice);
    setIsOpen(true);
  }, []);
  const close = useCallback(() => setIsOpen(false), []);

  if (urlText !== shownUrlText) {
    setShownUrlText(urlText);

    if (urlText) {
      setNotice({ severity: error ? "error" : "success", text: urlText });
      setIsOpen(true);
    }
  }

  useEffect(() => {
    if (!urlText) {
      return;
    }

    // Drop the message from the address, so a reload does not repeat it.
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("error");
    nextParams.delete("success");
    const query = nextParams.toString();
    window.history.replaceState(
      null,
      "",
      query ? `${pathname}?${query}` : pathname,
    );
  }, [pathname, searchParams, urlText]);

  return { notify, bar: { notice, isOpen, close } };
}

export function NoticeBar({ notice, isOpen, close }: NoticeBarProps) {
  const isError = notice?.severity === "error";

  return (
    <Snackbar
      open={isOpen}
      autoHideDuration={isError ? 8000 : 3000}
      onClose={(_event, reason) => {
        if (reason !== "clickaway") {
          close();
        }
      }}
      anchorOrigin={{ vertical: "top", horizontal: "center" }}
      sx={{ top: "max(6px, env(safe-area-inset-top)) !important" }}
    >
      <Alert
        severity={notice?.severity ?? "success"}
        icon={false}
        onClose={close}
        sx={{
          width: "100%",
          alignItems: "center",
          borderRadius: "14px",
          border: `1px solid ${isError ? "#ffb4b4" : night.line}`,
          bgcolor: night.sheet,
          color: night.text,
          fontSize: 15,
        }}
      >
        {notice?.text}
      </Alert>
    </Snackbar>
  );
}
