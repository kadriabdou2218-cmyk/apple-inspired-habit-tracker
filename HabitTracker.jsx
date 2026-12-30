import React, { useState, useEffect, useMemo } from "react";
import {
  Dumbbell, BookOpen, GraduationCap, Brain, Code2, Coffee, Droplets, Heart, Moon, Music,
  PenLine, Bike, Apple, Leaf, Sun, Briefcase, Footprints, Target, Plus, Pencil, Trash2,
  Check, X, BarChart3, ListChecks, Flame, Trophy, RotateCcw, Sparkles, Calendar,
  TrendingUp, Award, Database,
} from "lucide-react";

/* ───────────────────────── Constants ───────────────────────── */

const STORAGE_KEY = "habit-tracker-v1";
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const STREAK_THRESHOLD = 50; // a day counts toward the streak at ≥ 50% completion

const ICONS = {
  Dumbbell, BookOpen, GraduationCap, Brain, Code2, Coffee, Droplets, Heart, Moon, Music,
  PenLine, Bike, Apple, Leaf, Sun, Briefcase, Footprints, Target,
};

const CATEGORIES = {
  Health:       { color: "#FF375F" },
  Learning:     { color: "#0A84FF" },
  Productivity: { color: "#FF9F0A" },
  Mindfulness:  { color: "#30D158" },
  Personal:     { color: "#BF5AF2" },
};

const DEFAULT_HABITS = [
  { id: "h-gym", name: "Gym / Workout", icon: "Dumbbell", category: "Health" },
  { id: "h-study", name: "University Study", icon: "GraduationCap", category: "Learning" },
  { id: "h-read", name: "Reading", icon: "BookOpen", category: "Learning" },
  { id: "h-deep", name: "Deep Work", icon: "Brain", category: "Productivity" },
  { id: "h-med", name: "Meditation", icon: "Leaf", category: "Mindfulness" },
  { id: "h-water", name: "Drink 2L Water", icon: "Droplets", category: "Health" },
];

const DEMO_PATTERNS = {
  "h-gym":   [1, 1, 0, 1, 1, 0, 1],
  "h-study": [1, 1, 1, 1, 1, 1, 1],
  "h-read":  [1, 0, 1, 1, 0, 1, 1],
  "h-deep":  [1, 1, 1, 1, 1, 0, 0],
  "h-med":   [0, 1, 1, 1, 0, 0, 1],
  "h-water": [1, 1, 0, 1, 1, 1, 1],
};

const THEMES = {
  light: {
    bg: "#F5F5F7", card: "#FFFFFF", cardAlt: "#F2F2F7", border: "rgba(0,0,0,0.06)",
    text: "#1D1D1F", sub: "#6E6E73", faint: "#AEAEB2", glass: "rgba(245,245,247,0.72)",
    track: "#E5E5EA", shadow: "0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.04)",
    accent: "#007AFF", overlay: "rgba(0,0,0,0.25)",
  },
  dark: {
    bg: "#000000", card: "#1C1C1E", cardAlt: "#2C2C2E", border: "rgba(255,255,255,0.08)",
    text: "#F5F5F7", sub: "#98989D", faint: "#636366", glass: "rgba(0,0,0,0.72)",
    track: "#2C2C2E", shadow: "0 0 0 rgba(0,0,0,0)",
    accent: "#0A84FF", overlay: "rgba(0,0,0,0.6)",
  },
};

const FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Inter, system-ui, sans-serif';

/* ───────────────────────── Date helpers (local time) ───────────────────────── */

const pad = (n) => String(n).padStart(2, "0");
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const mondayOf = (date) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return toKey(d);
};
const addDays = (key, n) => {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return d;
};
const fmtShort = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

/* ───────────────────────── Persistence ───────────────────────── */

const freshState = () => ({
  habits: DEFAULT_HABITS,
  weekStart: mondayOf(new Date()),
  checks: {},
  dark: typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches,
});

const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const s = JSON.parse(raw);
    if (!Array.isArray(s.habits) || typeof s.weekStart !== "string") return freshState();
    return { ...freshState(), ...s, checks: s.checks || {} };
  } catch {
    return freshState();
  }
};

const haptic = () => {
  try { navigator.vibrate?.(8); } catch { /* not supported */ }
};

const uid = () => "h-" + Math.random().toString(36).slice(2, 9);

const badgeFor = (pct) => {
  if (pct >= 90) return { label: "Elite Consistency", color: "#30D158", icon: Trophy };
  if (pct >= 75) return { label: "Solid Progress", color: "#0A84FF", icon: Award };
  if (pct >= 50) return { label: "Building Momentum", color: "#FF9F0A", icon: TrendingUp };
  if (pct >= 25) return { label: "Getting Started", color: "#FF6B35", icon: Sparkles };
  return { label: "Fresh Start", color: "#8E8E93", icon: Sparkles };
};

/* ───────────────────────── Small UI pieces ───────────────────────── */

function Card({ T, className = "", style, children }) {
  return (
    <div
      className={`rounded-3xl ${className}`}
      style={{ background: T.card, border: `1px solid ${T.border}`, boxShadow: T.shadow, ...style }}
    >
      {children}
    </div>
  );
}

function ProgressRing({ pct, size = 168, stroke = 18, T }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(pct, 100) / 100) * c;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FF2D55" />
            <stop offset="100%" stopColor="#FF9F0A" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={pct >= 100 ? "rgba(255,45,85,0.25)" : T.track} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#ringGrad)" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 700ms cubic-bezier(.22,1,.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-semibold tabular-nums" style={{ fontSize: size * 0.22, color: T.text, letterSpacing: "-0.03em" }}>
          {Math.round(pct)}%
        </span>
        <span className="text-xs font-medium" style={{ color: T.sub }}>complete</span>
      </div>
    </div>
  );
}

function Modal({ T, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-6"
      style={{ background: T.overlay, backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", animation: "fadeIn 180ms ease" }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-md rounded-3xl p-6"
        style={{ background: T.card, border: `1px solid ${T.border}`, boxShadow: "0 24px 64px rgba(0,0,0,0.25)", animation: "popIn 260ms cubic-bezier(.22,1,.36,1)" }}
        role="dialog" aria-modal="true"
      >
        {children}
      </div>
    </div>
  );
}

function ConfirmModal({ T, title, message, confirmLabel, destructive, onConfirm, onClose }) {
  return (
    <Modal T={T} onClose={onClose}>
      <h3 className="text-lg font-semibold mb-2" style={{ color: T.text }}>{title}</h3>
      <p className="text-sm leading-relaxed mb-6" style={{ color: T.sub }}>{message}</p>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={onClose} className="h-11 rounded-xl font-medium transition active:scale-95" style={{ background: T.cardAlt, color: T.text }}>
          Cancel
        </button>
        <button
          onClick={() => { onConfirm(); onClose(); }}
          className="h-11 rounded-xl font-semibold text-white transition active:scale-95 hover:opacity-90"
          style={{ background: destructive ? "#FF3B30" : T.accent }}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

function HabitModal({ T, habit, onSave, onDelete, onClose }) {
  const [name, setName] = useState(habit?.name || "");
  const [icon, setIcon] = useState(habit?.icon || "Target");
  const [category, setCategory] = useState(habit?.category || "Personal");
  const [confirmDel, setConfirmDel] = useState(false);
  const color = CATEGORIES[category].color;

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ id: habit?.id || uid(), name: name.trim(), icon, category });
    onClose();
  };

  return (
    <Modal T={T} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-semibold" style={{ color: T.text }}>{habit ? "Edit Activity" : "New Activity"}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="w-8 h-8 rounded-full flex items-center justify-center transition active:scale-90" style={{ background: T.cardAlt, color: T.sub }}>
            <X size={16} />
          </button>
        </div>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: color + "22", color }}>
            {React.createElement(ICONS[icon] || Target, { size: 22 })}
          </div>
          <input
            autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Evening Run" maxLength={40}
            className="flex-1 h-12 px-4 rounded-2xl outline-none text-base focus:ring-2"
            style={{ background: T.cardAlt, color: T.text, "--tw-ring-color": color }}
          />
        </div>

        <p className="text-xs font-semibold mb-2" style={{ color: T.sub }}>Category</p>
        <div className="flex flex-wrap gap-2 mb-5">
          {Object.entries(CATEGORIES).map(([c, { color: cc }]) => (
            <button
              type="button" key={c} onClick={() => setCategory(c)}
              className="px-3 h-9 rounded-full text-sm font-medium transition active:scale-95"
              style={category === c ? { background: cc, color: "#fff" } : { background: T.cardAlt, color: T.text }}
            >
              {c}
            </button>
          ))}
        </div>

        <p className="text-xs font-semibold mb-2" style={{ color: T.sub }}>Icon</p>
        <div className="grid grid-cols-6 gap-2 mb-6">
          {Object.entries(ICONS).map(([k, Ic]) => (
            <button
              type="button" key={k} onClick={() => setIcon(k)} aria-label={k}
              className="aspect-square rounded-xl flex items-center justify-center transition active:scale-90"
              style={icon === k ? { background: color, color: "#fff" } : { background: T.cardAlt, color: T.sub }}
            >
              <Ic size={18} />
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          {habit && (
            confirmDel ? (
              <button type="button" onClick={() => { onDelete(habit.id); onClose(); }} className="h-11 px-4 rounded-xl text-sm font-semibold text-white transition active:scale-95" style={{ background: "#FF3B30" }}>
                Confirm delete
              </button>
            ) : (
              <button type="button" onClick={() => setConfirmDel(true)} aria-label="Delete activity" className="h-11 w-11 rounded-xl flex items-center justify-center transition active:scale-90" style={{ background: "rgba(255,59,48,0.12)", color: "#FF3B30" }}>
                <Trash2 size={18} />
              </button>
            )
          )}
          <button type="submit" disabled={!name.trim()} className="flex-1 h-11 rounded-xl font-semibold text-white transition active:scale-95 hover:opacity-90 disabled:opacity-40" style={{ background: T.accent }}>
            {habit ? "Save Changes" : "Add Activity"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ───────────────────────── Today view ───────────────────────── */

function TodayView({ T, habits, dayChecks, dayIndex, setDayIndex, weekStart, isCurrentWeek, todayIdx, dayStats, onToggle, onEdit, onAdd }) {
  const locked = isCurrentWeek && dayIndex > todayIdx;
  const done = habits.filter((h) => dayChecks[h.id]).length;
  const pct = habits.length ? (done / habits.length) * 100 : 0;
  const date = addDays(weekStart, dayIndex);
  const isToday = isCurrentWeek && dayIndex === todayIdx;

  const message = locked
    ? "This day hasn't happened yet."
    : habits.length === 0
    ? "Add your first activity to get started."
    : pct >= 100
    ? "Every duty closed. Outstanding."
    : pct >= 50
    ? `${habits.length - done} left — keep the momentum.`
    : done > 0
    ? "Good start. Keep going."
    : isToday ? "A fresh day. Let's get moving." : "Nothing logged for this day yet.";

  return (
    <div className="space-y-5">
      {/* Day selector */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {DAYS.map((d, i) => {
          const sel = i === dayIndex;
          const future = isCurrentWeek && i > todayIdx;
          const p = dayStats[i];
          return (
            <button
              key={d} onClick={() => setDayIndex(i)}
              className="relative flex flex-col items-center py-2.5 rounded-2xl transition-all duration-200 active:scale-95"
              style={{
                background: sel ? T.text : T.card,
                color: sel ? T.bg : future ? T.faint : T.text,
                border: `1px solid ${sel ? "transparent" : T.border}`,
              }}
            >
              <span className="text-[11px] font-medium opacity-70">{d.slice(0, 3)}</span>
              <span className="text-base font-semibold tabular-nums">{addDays(weekStart, i).getDate()}</span>
              <span className="mt-1 h-1 w-5 rounded-full overflow-hidden" style={{ background: sel ? "rgba(128,128,128,0.35)" : T.track }}>
                <span className="block h-full rounded-full" style={{ width: `${future ? 0 : p}%`, background: "#FF375F", transition: "width 400ms" }} />
              </span>
              {isCurrentWeek && i === todayIdx && !sel && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full" style={{ background: "#FF375F" }} />
              )}
            </button>
          );
        })}
      </div>

      {/* Ring summary */}
      <Card T={T} className="p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-10">
          <ProgressRing pct={locked ? 0 : pct} T={T} />
          <div className="text-center sm:text-left">
            <p className="text-sm font-medium" style={{ color: "#FF375F" }}>
              {isToday ? "Today" : DAYS[dayIndex]} · {fmtShort(date)}
            </p>
            <h2 className="text-3xl font-semibold mt-1 tabular-nums" style={{ color: T.text, letterSpacing: "-0.02em" }}>
              {done} of {habits.length} done
            </h2>
            <p className="mt-2 text-[15px]" style={{ color: T.sub }}>{message}</p>
          </div>
        </div>
      </Card>

      {/* Checklist */}
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xl font-semibold" style={{ color: T.text }}>Duties & Activities</h3>
        <button onClick={onAdd} className="flex items-center gap-1.5 h-9 px-3.5 rounded-full text-sm font-semibold transition active:scale-95 hover:opacity-90" style={{ background: T.accent, color: "#fff" }}>
          <Plus size={16} strokeWidth={2.5} /> Add
        </button>
      </div>

      <Card T={T} className="overflow-hidden">
        {habits.length === 0 && (
          <div className="p-10 text-center" style={{ color: T.sub }}>
            <ListChecks className="mx-auto mb-3" size={32} />
            No activities yet. Tap <b>Add</b> to create one.
          </div>
        )}
        {habits.map((h, idx) => {
          const checked = !!dayChecks[h.id];
          const color = CATEGORIES[h.category]?.color || T.accent;
          const Ic = ICONS[h.icon] || Target;
          return (
            <div key={h.id} className="group flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5" style={{ borderTop: idx ? `1px solid ${T.border}` : "none", opacity: locked ? 0.45 : 1 }}>
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: color + "1F", color }}>
                <Ic size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate transition-colors" style={{ color: checked ? T.sub : T.text, textDecoration: checked ? "line-through" : "none", textDecorationColor: T.faint }}>
                  {h.name}
                </p>
                <p className="text-xs" style={{ color }}>{h.category}</p>
              </div>
              <button
                onClick={() => onEdit(h)} aria-label={`Edit ${h.name}`}
                className="w-9 h-9 rounded-full flex items-center justify-center transition opacity-60 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 active:scale-90"
                style={{ color: T.sub, background: T.cardAlt }}
              >
                <Pencil size={15} />
              </button>
              <button
                disabled={locked}
                onClick={() => onToggle(h.id)}
                aria-label={checked ? `Unmark ${h.name}` : `Mark ${h.name} done`}
                aria-pressed={checked}
                className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 active:scale-[0.85] disabled:cursor-not-allowed"
                style={{
                  background: checked ? color : "transparent",
                  border: `2px solid ${checked ? color : T.faint}`,
                  color: "#fff",
                  transform: checked ? "scale(1)" : "scale(0.94)",
                  boxShadow: checked ? `0 4px 14px ${color}55` : "none",
                }}
              >
                {checked && <Check size={20} strokeWidth={3} style={{ animation: "popIn 260ms cubic-bezier(.22,1.6,.36,1)" }} />}
              </button>
            </div>
          );
        })}
      </Card>
    </div>
  );
}

/* ───────────────────────── Week view ───────────────────────── */

function WeekView({ T, habits, stats, weekStart, isCurrentWeek, todayIdx, onReset, onDemo }) {
  const { score, dayStats, elapsed, habitStats, streak, bestDay, perfectDays } = stats;
  const badge = badgeFor(score);
  const BadgeIcon = badge.icon;
  const avg = elapsed ? dayStats.slice(0, elapsed).reduce((a, b) => a + b, 0) / elapsed : 0;
  const sorted = [...habitStats].sort((a, b) => b.pct - a.pct);
  const weakest = sorted.length > 1 ? sorted[sorted.length - 1] : null;

  return (
    <div className="space-y-5">
      {/* Score hero */}
      <Card T={T} className="p-6 sm:p-8 overflow-hidden relative">
        <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full blur-3xl opacity-25 pointer-events-none" style={{ background: badge.color }} />
        <p className="text-sm font-medium" style={{ color: T.sub }}>
          Weekly Commitment · {fmtShort(fromKey(weekStart))} – {fmtShort(addDays(weekStart, 6))}
        </p>
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3 mt-2">
          <span className="font-semibold tabular-nums leading-none" style={{ fontSize: "clamp(56px, 12vw, 84px)", color: T.text, letterSpacing: "-0.04em" }}>
            {Math.round(score)}<span style={{ fontSize: "0.45em", color: T.sub }}>%</span>
          </span>
          <span className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-sm font-semibold mb-2" style={{ background: badge.color + "22", color: badge.color }}>
            <BadgeIcon size={16} /> {badge.label}
          </span>
        </div>
        <p className="mt-3 text-[15px]" style={{ color: T.sub }}>
          {stats.totalDone} of {stats.totalPossible} check-ins completed across {elapsed} {elapsed === 1 ? "day" : "days"}
          {isCurrentWeek && elapsed < 7 ? " so far" : ""}.
        </p>
      </Card>

      {/* Stat tiles */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Flame, color: "#FF9F0A", value: streak, unit: streak === 1 ? "day" : "days", label: "Current streak" },
          { icon: Trophy, color: "#FFD60A", value: bestDay ? DAYS[bestDay.i].slice(0, 3) : "—", unit: bestDay ? `${Math.round(bestDay.p)}%` : "", label: "Best day" },
          { icon: Sparkles, color: "#30D158", value: perfectDays, unit: perfectDays === 1 ? "day" : "days", label: "Perfect days" },
        ].map(({ icon: Ic, color, value, unit, label }) => (
          <Card T={T} key={label} className="p-4 sm:p-5">
            <Ic size={18} style={{ color }} />
            <p className="mt-3 text-2xl sm:text-3xl font-semibold tabular-nums leading-none" style={{ color: T.text, letterSpacing: "-0.02em" }}>
              {value} <span className="text-sm font-medium" style={{ color: T.sub }}>{unit}</span>
            </p>
            <p className="mt-1.5 text-xs font-medium" style={{ color: T.sub }}>{label}</p>
          </Card>
        ))}
      </div>
      <p className="text-xs px-1 -mt-2" style={{ color: T.faint }}>Streak counts consecutive days with at least {STREAK_THRESHOLD}% of activities done.</p>

      {/* Bar chart */}
      <Card T={T} className="p-6">
        <div className="flex items-baseline justify-between mb-1">
          <h3 className="font-semibold" style={{ color: T.text }}>Daily Completion</h3>
          <span className="text-sm tabular-nums" style={{ color: T.sub }}>Avg {Math.round(avg)}%</span>
        </div>
        <p className="text-xs mb-5" style={{ color: T.sub }}>Share of activities checked off each day</p>
        <div className="relative h-48">
          {[100, 50, 0].map((g) => (
            <div key={g} className="absolute left-0 right-8 flex items-center" style={{ bottom: `${g}%`, transform: "translateY(50%)" }}>
              <div className="flex-1" style={{ borderTop: `1px solid ${T.border}` }} />
            </div>
          ))}
          {[100, 50, 0].map((g) => (
            <span key={"l" + g} className="absolute right-0 text-[11px] tabular-nums" style={{ bottom: `${g}%`, transform: "translateY(50%)", color: T.faint }}>{g}%</span>
          ))}
          {elapsed > 0 && (
            <div className="absolute left-0 right-8 z-10 pointer-events-none" style={{ bottom: `${avg}%`, borderTop: `1.5px dashed ${T.sub}`, opacity: 0.6, transition: "bottom 600ms" }} />
          )}
          <div className="absolute left-0 right-8 top-0 bottom-0 grid grid-cols-7 gap-2 sm:gap-3 items-end">
            {dayStats.map((p, i) => {
              const future = i >= elapsed;
              const best = bestDay && bestDay.i === i;
              return (
                <div key={i} className="h-full flex flex-col justify-end items-center group relative">
                  <span className="absolute -top-1 text-[11px] font-semibold tabular-nums opacity-0 group-hover:opacity-100 transition" style={{ color: T.text, bottom: `calc(${Math.max(p, 2)}% + 6px)`, top: "auto" }}>
                    {future ? "—" : `${Math.round(p)}%`}
                  </span>
                  <div
                    className="w-full max-w-[34px] rounded-t-lg rounded-b-md"
                    style={{
                      height: future ? "4px" : `${Math.max(p, 2)}%`,
                      background: future ? T.track : best ? "linear-gradient(180deg,#FF9F0A,#FF375F)" : "linear-gradient(180deg,#FF6482,#FF375F)",
                      opacity: future ? 1 : best ? 1 : 0.8,
                      transition: "height 700ms cubic-bezier(.22,1,.36,1)",
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2 sm:gap-3 mt-2 mr-8">
          {DAYS.map((d, i) => (
            <span key={d} className="text-center text-xs font-medium" style={{ color: isCurrentWeek && i === todayIdx ? "#FF375F" : T.sub }}>
              {d[0]}<span className="hidden sm:inline">{d.slice(1, 3)}</span>
            </span>
          ))}
        </div>
      </Card>

      {/* Activity breakdown */}
      <Card T={T} className="p-6">
        <h3 className="font-semibold" style={{ color: T.text }}>Activity Breakdown</h3>
        <p className="text-xs mb-5" style={{ color: T.sub }}>Consistency per activity, strongest first</p>
        {sorted.length === 0 && <p className="text-sm" style={{ color: T.sub }}>No activities to analyze.</p>}
        <div className="space-y-4">
          {sorted.map((h, idx) => {
            const color = CATEGORIES[h.category]?.color || T.accent;
            const Ic = ICONS[h.icon] || Target;
            const tag = sorted.length > 1 && elapsed > 0
              ? idx === 0 && h.pct > 0 ? { t: "Strongest", c: "#30D158" }
              : idx === sorted.length - 1 && h.pct < sorted[idx - 1].pct ? { t: "Needs focus", c: "#FF9F0A" } : null
              : null;
            return (
              <div key={h.id} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: color + "1F", color }}>
                  <Ic size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <span className="text-sm font-medium truncate flex items-center gap-2" style={{ color: T.text }}>
                      {h.name}
                      {tag && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0" style={{ background: tag.c + "22", color: tag.c }}>{tag.t}</span>}
                    </span>
                    <span className="text-xs tabular-nums whitespace-nowrap" style={{ color: T.sub }}>
                      {h.done}/{elapsed} days · <b style={{ color: T.text }}>{Math.round(h.pct)}%</b>
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: T.track }}>
                    <div className="h-full rounded-full" style={{ width: `${h.pct}%`, background: color, transition: "width 700ms cubic-bezier(.22,1,.36,1)" }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {weakest && elapsed > 0 && weakest.pct < 100 && (
          <div className="mt-6 p-4 rounded-2xl flex gap-3 items-start" style={{ background: T.cardAlt }}>
            <Target size={18} className="shrink-0 mt-0.5" style={{ color: "#FF9F0A" }} />
            <p className="text-sm" style={{ color: T.sub }}>
              <b style={{ color: T.text }}>Focus next:</b> {weakest.name} landed on {weakest.done} of {elapsed} days.
              {sorted[0].pct > weakest.pct && <> Your strongest habit, {sorted[0].name}, shows you can do {Math.round(sorted[0].pct)}% — aim to close the gap.</>}
            </p>
          </div>
        )}
      </Card>

      {/* Controls */}
      <Card T={T} className="p-5">
        <h3 className="font-semibold mb-1" style={{ color: T.text }}>Week Controls</h3>
        <p className="text-xs mb-4" style={{ color: T.sub }}>Progress saves automatically on this device.</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <button onClick={onReset} className="h-12 rounded-2xl flex items-center justify-center gap-2 font-semibold transition active:scale-[0.97]" style={{ background: "rgba(255,59,48,0.12)", color: "#FF3B30" }}>
            <RotateCcw size={17} /> Start New Week
          </button>
          <button onClick={onDemo} className="h-12 rounded-2xl flex items-center justify-center gap-2 font-semibold transition active:scale-[0.97]" style={{ background: T.cardAlt, color: T.text }}>
            <Database size={17} /> Load Demo Data
          </button>
        </div>
      </Card>
    </div>
  );
}

/* ───────────────────────── App ───────────────────────── */

export default function HabitTracker() {
  const [state, setState] = useState(loadState);
  const { habits, weekStart, checks, dark } = state;
  const T = dark ? THEMES.dark : THEMES.light;

  const now = new Date();
  const currentMonday = mondayOf(now);
  const todayIdx = (now.getDay() + 6) % 7;
  const isCurrentWeek = weekStart === currentMonday;
  const isPastWeek = weekStart < currentMonday;

  const [tab, setTab] = useState("today");
  const [dayIndex, setDayIndex] = useState(isCurrentWeek ? todayIdx : 6);
  const [editing, setEditing] = useState(null); // null | "new" | habit
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const update = (patch) => setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));

  const stats = useMemo(() => {
    const elapsed = isCurrentWeek ? todayIdx + 1 : isPastWeek ? 7 : 0;
    const n = habits.length;
    const dayStats = DAYS.map((_, i) => {
      const c = checks[i] || {};
      return n ? (habits.filter((h) => c[h.id]).length / n) * 100 : 0;
    });
    const habitStats = habits.map((h) => {
      let done = 0;
      for (let i = 0; i < elapsed; i++) if (checks[i]?.[h.id]) done++;
      return { ...h, done, pct: elapsed ? (done / elapsed) * 100 : 0 };
    });
    const totalDone = habitStats.reduce((a, h) => a + h.done, 0);
    const totalPossible = n * elapsed;
    const score = totalPossible ? (totalDone / totalPossible) * 100 : 0;

    // Streak: walk back from the last elapsed day; an unfinished "today" doesn't break it.
    let streak = 0;
    let i = elapsed - 1;
    if (isCurrentWeek && i >= 0 && dayStats[i] < STREAK_THRESHOLD) i--;
    for (; i >= 0 && dayStats[i] >= STREAK_THRESHOLD && n > 0; i--) streak++;

    let bestDay = null;
    for (let d = 0; d < elapsed; d++) if (dayStats[d] > 0 && (!bestDay || dayStats[d] > bestDay.p)) bestDay = { i: d, p: dayStats[d] };
    const perfectDays = dayStats.slice(0, elapsed).filter((p) => n > 0 && p >= 100).length;

    return { elapsed, dayStats, habitStats, totalDone, totalPossible, score, streak, bestDay, perfectDays };
  }, [habits, checks, isCurrentWeek, isPastWeek, todayIdx]);

  const toggle = (id) => {
    if (isCurrentWeek && dayIndex > todayIdx) return;
    haptic();
    update((s) => {
      const day = { ...(s.checks[dayIndex] || {}) };
      if (day[id]) delete day[id]; else day[id] = true;
      return { checks: { ...s.checks, [dayIndex]: day } };
    });
  };

  const saveHabit = (h) =>
    update((s) => ({
      habits: s.habits.some((x) => x.id === h.id) ? s.habits.map((x) => (x.id === h.id ? h : x)) : [...s.habits, h],
    }));

  const deleteHabit = (id) =>
    update((s) => {
      const nextChecks = {};
      Object.entries(s.checks).forEach(([d, c]) => {
        const { [id]: _removed, ...rest } = c;
        nextChecks[d] = rest;
      });
      return { habits: s.habits.filter((h) => h.id !== id), checks: nextChecks };
    });

  const resetWeek = () => {
    update({ weekStart: currentMonday, checks: {} });
    setDayIndex(todayIdx);
    setToast("New week started");
  };

  const loadDemo = () => {
    // A full, completed week (last week) so every analytic has 7 days of data.
    const lastMonday = toKey(addDays(currentMonday, -7));
    const demoChecks = {};
    habits.forEach((h, hi) => {
      const pattern = DEMO_PATTERNS[h.id] || DAYS.map((_, d) => ((hi * 3 + d * 5) % 7 < 5 ? 1 : 0));
      pattern.forEach((v, d) => {
        if (v) demoChecks[d] = { ...(demoChecks[d] || {}), [h.id]: true };
      });
    });
    update({ weekStart: lastMonday, checks: demoChecks });
    setDayIndex(6);
    setTab("week");
    setToast("Demo week loaded");
  };

  return (
    <div className="min-h-screen w-full" style={{ background: T.bg, color: T.text, fontFamily: FONT, transition: "background 400ms, color 400ms", WebkitFontSmoothing: "antialiased" }}>
      <style>{`
        @keyframes popIn { from { transform: scale(.6); opacity: 0 } to { transform: scale(1); opacity: 1 } }
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { transform: translate(-50%, 16px); opacity: 0 } to { transform: translate(-50%, 0); opacity: 1 } }
        @keyframes viewIn { from { transform: translateY(8px); opacity: 0 } to { transform: none; opacity: 1 } }
        button:focus-visible, input:focus-visible { outline: 2px solid #0A84FF; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
      `}</style>

      {/* Glass header */}
      <header className="sticky top-0 z-40" style={{ background: T.glass, backdropFilter: "saturate(180%) blur(20px)", WebkitBackdropFilter: "saturate(180%) blur(20px)", borderBottom: `1px solid ${T.border}` }}>
        <div className="max-w-2xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase" style={{ color: T.sub, letterSpacing: "0.04em" }}>
              {now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
            </p>
            <h1 className="text-xl font-bold truncate" style={{ letterSpacing: "-0.02em" }}>Habits</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex p-1 rounded-xl" style={{ background: dark ? "#1C1C1E" : "rgba(118,118,128,0.12)" }} role="tablist">
              {[
                { id: "today", label: "Today", icon: ListChecks },
                { id: "week", label: "Week", icon: BarChart3 },
              ].map(({ id, label, icon: Ic }) => (
                <button
                  key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                  className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm font-semibold transition-all duration-200 active:scale-95"
                  style={tab === id ? { background: dark ? "#3A3A3C" : "#fff", color: T.text, boxShadow: "0 1px 3px rgba(0,0,0,0.12)" } : { color: T.sub }}
                >
                  <Ic size={15} /> <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => update({ dark: !dark })} aria-label="Toggle dark mode"
              className="w-10 h-10 rounded-full flex items-center justify-center transition active:scale-90 hover:opacity-80"
              style={{ background: dark ? "#1C1C1E" : "rgba(118,118,128,0.12)", color: T.text }}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-6 pb-16">
        {isPastWeek && (
          <div className="mb-5 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-3" style={{ background: dark ? "rgba(10,132,255,0.14)" : "rgba(0,122,255,0.08)" }}>
            <Calendar size={18} style={{ color: T.accent }} className="shrink-0" />
            <p className="text-sm flex-1" style={{ color: T.text }}>
              Viewing the week of <b>{fmtShort(fromKey(weekStart))}</b>. That week is over — review it, then start a fresh one.
            </p>
            <button onClick={() => setConfirm("reset")} className="h-9 px-4 rounded-full text-sm font-semibold text-white transition active:scale-95" style={{ background: T.accent }}>
              Start this week
            </button>
          </div>
        )}

        <div key={tab} style={{ animation: "viewIn 320ms cubic-bezier(.22,1,.36,1)" }}>
          {tab === "today" ? (
            <TodayView
              T={T} habits={habits} dayChecks={checks[dayIndex] || {}} dayIndex={dayIndex} setDayIndex={setDayIndex}
              weekStart={weekStart} isCurrentWeek={isCurrentWeek} todayIdx={todayIdx} dayStats={stats.dayStats}
              onToggle={toggle} onEdit={(h) => setEditing(h)} onAdd={() => setEditing("new")}
            />
          ) : (
            <WeekView
              T={T} habits={habits} stats={stats} weekStart={weekStart} isCurrentWeek={isCurrentWeek} todayIdx={todayIdx}
              onReset={() => setConfirm("reset")} onDemo={() => setConfirm("demo")}
            />
          )}
        </div>
      </main>

      {editing && (
        <HabitModal T={T} habit={editing === "new" ? null : editing} onSave={saveHabit} onDelete={deleteHabit} onClose={() => setEditing(null)} />
      )}

      {confirm === "reset" && (
        <ConfirmModal
          T={T} destructive title="Start a new week?"
          message="This clears every check-in for the current week and begins a fresh one starting this Monday. Your activities are kept."
          confirmLabel="Start New Week" onConfirm={resetWeek} onClose={() => setConfirm(null)}
        />
      )}
      {confirm === "demo" && (
        <ConfirmModal
          T={T} title="Load demo data?"
          message="This replaces this week's check-ins with a full sample week so you can explore the analytics. Your activities are kept."
          confirmLabel="Load Demo" onConfirm={loadDemo} onClose={() => setConfirm(null)}
        />
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 flex items-center gap-2 px-4 h-11 rounded-full text-sm font-medium"
          style={{ transform: "translateX(-50%)", background: dark ? "rgba(44,44,46,0.9)" : "rgba(29,29,31,0.88)", color: "#fff", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", animation: "slideUp 260ms cubic-bezier(.22,1,.36,1)" }}>
          <Check size={16} /> {toast}
        </div>
      )}
    </div>
  );
}
