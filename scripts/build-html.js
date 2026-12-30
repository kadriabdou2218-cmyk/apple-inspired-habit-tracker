const fs=require('fs');
const src=fs.readFileSync(require('path').join(__dirname,'..','HabitTracker.jsx'),'utf8');
const body=src.replace(/^import[\s\S]*?from "lucide-react";\n/m,'').replace(/^import React.*\n/m,'').replace('export default function','function');
const icons=src.match(/import \{([\s\S]*?)\} from "lucide-react"/)[1].replace(/\s+/g,' ').trim();
const html=`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Habit Tracker</title>
<meta name="claude:search" content="A personal daily habit and duty tracker with an Apple-style look. Check off activities like workouts, study and reading for each day of the week, watch a circular progress ring fill, and review a weekly analytics report with a commitment score, daily bar chart, per-habit consistency bars, streaks and best day. Supports custom habits with icons and categories, dark mode, demo data and a new-week reset.">
<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.1.14/dist/index.global.js"></script>
<style>html,body{margin:0;background:#F5F5F7}@media(prefers-color-scheme:dark){html,body{background:#000}}#boot{font:15px -apple-system,BlinkMacSystemFont,system-ui,sans-serif;color:#86868b;text-align:center;padding:30vh 16px}</style>
</head>
<body>
<div id="root"><div id="boot">Loading your habits…</div></div>
<script src="https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js"></script>
<script>window.react = window.React;</script>
<script src="https://cdn.jsdelivr.net/npm/lucide-react@0.460.0/dist/umd/lucide-react.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@babel/standalone@7.26.4/babel.min.js"></script>
<script type="text/babel" data-presets="react">
const { useState, useEffect, useMemo } = React;
const { ${icons} } = LucideReact;
${body}
ReactDOM.createRoot(document.getElementById("root")).render(<HabitTracker />);
</script>
</body>
</html>
`;
fs.writeFileSync(require('path').join(__dirname,'..','habit-tracker.html'),html);
