"use client";

import { useState } from "react";

import CheckRounded from "@mui/icons-material/CheckRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import MonitorWeightOutlined from "@mui/icons-material/MonitorWeightOutlined";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import GlobalStyles from "@mui/material/GlobalStyles";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { ThemeProvider } from "@mui/material/styles";

import { BodyweightForm } from "@/components/app/BodyweightForm";
import { FormStatusButton } from "@/components/app/FormStatusButtons";
import NextLink from "@/components/app/NextLink";
import { Sheet } from "@/components/app/Sheet";
import nightTheme, { night } from "@/nightTheme";

export type TodayWeekDay = {
  /** "Monday" */
  name: string;
  workoutName: string | null;
  state: "none" | "done" | "missed" | "today" | "planned";
};

export type TodayScreenProps = {
  weekday: string;
  date: string;
  email: string;
  bodyweightKg: number | null;
  hero: {
    title: string;
    lines: string[];
    action:
      | { kind: "start"; planId: string; planWorkoutId: string }
      | { kind: "link"; href: string; label: string; isPrimary: boolean };
  };
  week: { label: string; planHref: string; days: TodayWeekDay[] } | null;
  exercises: { id: string; name: string; target: string; weight: string }[];
  links: { id: string; label: string; detail: string; href: string }[];
  startAction: (formData: FormData) => Promise<void>;
  logoutAction: () => Promise<void>;
};

export function TodayScreen({
  weekday,
  date,
  email,
  bodyweightKg,
  hero,
  week,
  exercises,
  links,
  startAction,
  logoutAction,
}: TodayScreenProps) {
  const [sheet, setSheet] = useState<"account" | "bodyweight" | null>(null);
  // Saved together with the workout when it starts.
  const [bodyweight, setBodyweight] = useState(bodyweightKg?.toString() ?? "");
  const closeSheet = () => setSheet(null);

  return (
    <ThemeProvider theme={nightTheme}>
      <GlobalStyles
        styles={{
          ".app-header": { display: "none !important" },
          [nightTheme.breakpoints.down("md")]: {
            ".app-bar": { display: "none !important" },
          },
          body: {
            backgroundColor: `${night.background} !important`,
            backgroundImage: "none !important",
          },
        }}
      />
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 3,
          maxWidth: 560,
          mx: "auto",
          px: { xs: 2, md: 0 },
          pt: "env(safe-area-inset-top)",
          color: "text.primary",
          fontFamily: nightTheme.typography.fontFamily,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <Box
          component="header"
          sx={{ display: "flex", alignItems: "center", minHeight: 52 }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              component="h1"
              sx={{
                fontSize: 26,
                lineHeight: 1.15,
                fontWeight: 650,
                letterSpacing: "-0.03em",
              }}
            >
              {weekday}
            </Typography>
            <Typography color="text.secondary" sx={{ fontSize: 14 }}>
              {date}
            </Typography>
          </Box>
          <IconButton
            aria-label="Account"
            onClick={() => setSheet("account")}
            sx={{ borderRadius: "14px", bgcolor: night.control }}
          >
            <PersonOutlineRounded />
          </IconButton>
        </Box>

        <Box
          component="section"
          aria-label="Today's workout"
          sx={{
            position: "relative",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            gap: 4.5,
            p: 5,
            border: `1px solid ${night.heroLine}`,
            borderRadius: "22px",
            bgcolor: night.hero,
          }}
        >
          <WeightPlate />
          <Box sx={{ position: "relative" }}>
            <Typography
              component="h2"
              sx={{
                fontSize: getHeroTitleSize(hero.title),
                lineHeight: 1.05,
                fontWeight: 600,
                letterSpacing: "-0.045em",
                maxWidth: "calc(100% - 90px)",
                overflowWrap: "anywhere",
              }}
            >
              {hero.title}
            </Typography>
            <Box sx={{ mt: 3, maxWidth: 230 }}>
              {hero.lines.map((line) => (
                <Typography key={line} sx={{ fontSize: 16, lineHeight: 1.45 }}>
                  {line}
                </Typography>
              ))}
            </Box>
          </Box>

          {hero.action.kind === "start" ? (
            <>
              <Box
                component="form"
                action={startAction}
                sx={{ position: "relative" }}
              >
                <input type="hidden" name="planId" value={hero.action.planId} />
                <input
                  type="hidden"
                  name="planWorkoutId"
                  value={hero.action.planWorkoutId}
                />
                <input type="hidden" name="bodyweightKg" value={bodyweight} />
                <FormStatusButton type="submit" variant="contained" fullWidth>
                  Start workout
                </FormStatusButton>
              </Box>
              <ButtonBase
                type="button"
                onClick={() => setSheet("bodyweight")}
                sx={{
                  position: "relative",
                  justifyContent: "flex-start",
                  gap: 2,
                  height: 44,
                  mt: -2,
                  mb: -3,
                  fontSize: 15,
                }}
              >
                <MonitorWeightOutlined sx={{ fontSize: 20 }} />
                <span>
                  Bodyweight{" "}
                  <Box component="strong" sx={{ fontWeight: 650 }}>
                    {bodyweight ? `${bodyweight} kg` : "not set"}
                  </Box>
                </span>
                <Box
                  component="span"
                  sx={{ color: night.accent, fontWeight: 550 }}
                >
                  {bodyweight ? "Change" : "Add"}
                </Box>
              </ButtonBase>
            </>
          ) : (
            <Button
              component={NextLink}
              href={hero.action.href}
              variant={hero.action.isPrimary ? "contained" : "outlined"}
              fullWidth
              sx={{ position: "relative" }}
            >
              {hero.action.label}
            </Button>
          )}
        </Box>

        {week ? (
          <Box
            component="section"
            aria-label="This week"
            sx={{ ...cardSx, px: 3.5, pt: 1.5, pb: 3 }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 15,
              }}
            >
              <Box component="strong" sx={{ fontWeight: 650 }}>
                {week.label}
              </Box>
              <Link
                component={NextLink}
                href={week.planHref}
                underline="none"
                sx={{ py: 2.5, fontWeight: 550 }}
              >
                Open plan
              </Link>
            </Box>
            <Box
              component="ol"
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                m: 0,
                p: 0,
                listStyle: "none",
              }}
            >
              {week.days.map((day) => (
                <WeekDay key={day.name} {...day} />
              ))}
            </Box>
          </Box>
        ) : null}

        {exercises.length > 0 ? (
          <Box
            component="ul"
            aria-label="Exercises"
            sx={{ ...cardSx, m: 0, px: 4, py: 2, listStyle: "none" }}
          >
            {exercises.map((exercise) => (
              <Box
                component="li"
                key={exercise.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  minHeight: 36,
                  fontSize: 15,
                }}
              >
                <Box component="span" sx={{ flex: 1, fontWeight: 550 }}>
                  {exercise.name}
                </Box>
                <Box
                  component="span"
                  sx={{ width: 78, color: night.muted, flexShrink: 0 }}
                >
                  {exercise.target}
                </Box>
                <Box
                  component="span"
                  sx={{
                    width: 72,
                    flexShrink: 0,
                    textAlign: "right",
                    fontWeight: 600,
                  }}
                >
                  {exercise.weight}
                </Box>
              </Box>
            ))}
          </Box>
        ) : null}

        {links.length > 0 ? (
          <Box component="ul" sx={{ ...cardSx, m: 0, p: 0, listStyle: "none" }}>
            {links.map((link) => (
              <Box
                component="li"
                key={link.id}
                sx={{ "& + &": { borderTop: `1px solid ${night.line}` } }}
              >
                <ButtonBase
                  component={NextLink}
                  href={link.href}
                  sx={{
                    width: "100%",
                    minHeight: 56,
                    gap: 2,
                    px: 4,
                    justifyContent: "flex-start",
                    fontSize: 16,
                    textAlign: "left",
                  }}
                >
                  <Box component="span" sx={{ flex: 1, fontWeight: 550 }}>
                    {link.label}
                  </Box>
                  <Box
                    component="span"
                    sx={{ color: night.muted, fontSize: 14 }}
                  >
                    {link.detail}
                  </Box>
                  <ChevronRightRounded sx={{ color: night.muted }} />
                </ButtonBase>
              </Box>
            ))}
          </Box>
        ) : null}
      </Box>

      <Sheet
        open={sheet === "bodyweight"}
        title="Bodyweight"
        onClose={closeSheet}
      >
        <BodyweightForm
          initialValue={bodyweight}
          onSave={(value) => {
            setBodyweight(value);
            closeSheet();
          }}
        />
      </Sheet>

      <Sheet open={sheet === "account"} title="Account" onClose={closeSheet}>
        <Typography
          color="text.secondary"
          sx={{ px: 1, pb: 4, fontSize: 16, overflowWrap: "anywhere" }}
        >
          {email}
        </Typography>
        <form action={logoutAction}>
          <FormStatusButton type="submit" variant="outlined" fullWidth>
            Log out
          </FormStatusButton>
        </form>
      </Sheet>
    </ThemeProvider>
  );
}

const cardSx = {
  border: `1px solid ${night.line}`,
  borderRadius: "20px",
  bgcolor: night.panel,
} as const;

function getHeroTitleSize(title: string) {
  if (title.length <= 6) {
    return 62;
  }

  return title.length <= 14 ? 42 : 30;
}

/** The one decoration of the app: a weight plate, seen from the front. */
function WeightPlate() {
  return (
    <Box
      component="svg"
      aria-hidden
      viewBox="0 0 230 230"
      sx={{
        position: "absolute",
        top: -46,
        right: -72,
        width: 230,
        height: 230,
      }}
    >
      <circle cx="115" cy="115" r="113" fill="#22324f" />
      <circle cx="115" cy="115" r="84" fill="#2b3f63" />
      <circle cx="115" cy="115" r="50" fill={night.accent} />
      <circle cx="115" cy="115" r="17" fill={night.hero} />
    </Box>
  );
}

const DAY_STATE_LABELS = {
  none: "no workout",
  done: "done",
  missed: "not done",
  today: "today",
  planned: "planned",
} as const;

const DAY_MARK_STYLES = {
  none: {},
  done: { bgcolor: night.text, color: night.background },
  missed: { bgcolor: night.control, color: night.muted },
  today: { bgcolor: night.accent },
  planned: { border: `1.5px solid ${night.muted}` },
} as const;

function WeekDay({ name, workoutName, state }: TodayWeekDay) {
  return (
    <Box
      component="li"
      aria-label={[name, workoutName, DAY_STATE_LABELS[state]]
        .filter(Boolean)
        .join(", ")}
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 1.5,
        minWidth: 0,
        fontSize: 13,
        color: night.muted,
      }}
    >
      {name[0]}
      <Box
        component="span"
        sx={{
          display: "grid",
          placeItems: "center",
          width: 28,
          height: 28,
          borderRadius: "50%",
          ...DAY_MARK_STYLES[state],
        }}
      >
        {state === "none" ? (
          <Box
            component="span"
            sx={{
              width: 5,
              height: 5,
              borderRadius: "50%",
              bgcolor: night.track,
            }}
          />
        ) : null}
        {state === "done" ? <CheckRounded sx={{ fontSize: 18 }} /> : null}
        {state === "missed" ? <CloseRounded sx={{ fontSize: 16 }} /> : null}
      </Box>
      <Box
        component="span"
        sx={{
          maxWidth: "100%",
          height: 18,
          lineHeight: "18px",
          px: 0.5,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          color: night.text,
          fontWeight: 550,
        }}
      >
        {workoutName}
      </Box>
    </Box>
  );
}
