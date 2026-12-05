# MiTimetable

A live view of the teaching timetable: what is on now, what is next and what has finished, across every class, lecturer and venue. Frontend-only MVP built with React + Vite, styled after Apple's design language (glass materials, SF-style type, segmented controls) with light and dark themes.

Data: **Dar es Salaam Institute of Technology, Teaching Timetable 2026-2027, Semester I (revised final, effective 30 Nov 2026)**.

## Features

- **Now**: ongoing lessons with progress and time left, upcoming lessons with countdowns, completed lessons, and stats. Filter by level and department. Times are East Africa Time (UTC+3).
- **Preview a time**: see campus at any weekday and time (also via URL, e.g. `?at=Monday-10:15`). Weekends show a prompt to preview a weekday.
- **Classes**: every class group decoded (level, programme, intake, stream), with Now/Next, a day view split into ongoing, upcoming and completed, and a week grid.
- **Lecturers**: search by name, weekly load, classes taught, and lessons by day, by week or grouped by class.
- **Venues**: what is in each room now, weekly usage, a week grid, and a free-room finder by day and hour.
- **Search**: lessons by lecturer, course name or code, venue or class (`⌘K` / `Ctrl+K`).
- Light, dark and automatic themes; installable (web manifest, app icons); responsive with an iOS-style tab bar on phones.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

The build uses a relative base path and hash routing, so `dist/` works on any static host (GitHub Pages, Netlify, Vercel, a sub-folder).

## Data

`src/data/timetable.json` is generated from `data/source/timetable-2026-27-sem1.txt` by `scripts/parse_timetable_text.py`:

```bash
npm run data
```

**Known limitation:** the source is a plain-text copy of the PDF, which loses the table layout. The parser rebuilds the grid heuristically, so some lessons have the wrong day or time, or a missing lecturer or venue. Treat this data as a preview and confirm against the official PDF. The planned fix is a parser that reads the PDF itself by cell position (pdfplumber), followed by an admin review step before publishing.

## Structure

```
src/
  lib/data.ts       data loading, indexes, group decoding
  lib/clock.tsx     EAT clock, preview mode, lesson status
  lib/theme.tsx     light / dark / automatic theme
  components/       icons, lesson card, week grid, UI controls
  pages/            Now, Classes, Lecturers, Venues, Search, About
public/             favicon, app icons, web manifest
```
