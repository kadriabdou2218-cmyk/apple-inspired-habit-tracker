# Apple-Inspired Habit Tracker

A personal daily habit and duty tracker with a weekly analytics dashboard, styled after Apple's Human Interface Guidelines. It's a single React component built with Tailwind CSS and lucide-react icons.

## Features

- **Today view**: a Monday–Sunday day picker, a Fitness-style progress ring, and a checklist of duties you can add, edit or delete (5 categories, 18 icons). Days that haven't happened yet are locked.
- **Week view**: an overall commitment score with a badge (Elite Consistency, Solid Progress, …), current streak, best day, perfect days, a daily completion bar chart, and per-habit consistency bars.
- **Persistence**: everything saves to `localStorage` automatically.
- **Controls**: *Start New Week* and *Load Demo Data*, each with an in-app confirmation. Demo data fills last week with a full 7 days.
- **Dark mode** using OLED black (`#000000`) with elevated cards (`#1C1C1E`).

## Files

| File | What it is |
| --- | --- |
| `HabitTracker.jsx` | The component (default export). Paste it into a Claude React artifact or any React project that has `react`, `lucide-react` and Tailwind. |
| `habit-tracker.html` | A standalone page that runs the component in the browser using CDN React, Babel and Tailwind. Open it directly. |
| `scripts/build-html.js` | Regenerates `habit-tracker.html` from `HabitTracker.jsx`. |

## Regenerate the standalone page

```bash
node scripts/build-html.js
```
