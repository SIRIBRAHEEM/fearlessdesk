# FearlessDesk

A Fearless Draft organiser for League of Legends coaches. Plan a best-of
series on one screen: the desk runs the standard 20 step draft order,
enforces Fearless rules across games, and keeps your composition checks and
coach notes next to the board.

Built for the Cloud9 x JetBrains: Sky's The Limit Hackathon 2026,
Category 2 (League of Legends: Macro Scouting and Draft Management).

## What it does

- Champion pool with search, lane filter and class filter. Names and icons
  load from Riot Data Dragon, the official free CDN, with a built-in pool as
  a fallback when the CDN cannot be reached.
- Best-of 3 and best-of 5 series board. Each game runs the full draft order:
  ban phase 1, pick phase 1, ban phase 2, pick phase 2.
- Fearless enforcement: any champion picked in an earlier game of the series
  is automatically locked out of later games, for picks and bans.
- 30 second turn timer with pause and reset, plus undo for misclicks.
- Composition summary per team: which of the five roles are covered and the
  AD / AP / mixed damage split of the picks.
- Coach notes per game, series score, winner marking, and a shareable series
  summary view.
- The series saves automatically in your browser. Export and import as JSON
  to move a plan between machines or share it with staff.

## Run it

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

Run the tests (draft order, Fearless enforcement, series flow, composition
summary):

```bash
npm test
```

## How it was built

FearlessDesk was built with IntelliJ IDEA Community Edition 2025.2.4, a
free JetBrains IDE. The project was opened, imported and indexed in the
IDE, and the Vitest suite was run from the IDE terminal with all 19 tests
passing. The same npm scripts run from any terminal.

Stack: React, Vite, Tailwind CSS, Vitest. Champion data comes from Riot
Data Dragon at runtime, so the pool always matches the live patch.

See METHODOLOGY.md for the approach write-up.

## Notes

FearlessDesk is a fan made coaching tool. It is not affiliated with Riot
Games or Cloud9. League of Legends is a trademark of Riot Games. Champion
icons and names are served by Riot Data Dragon under Riot's developer
policies.

## Licence

MIT. See LICENSE.
