# Methodology

## The problem

Fearless Draft changed how professional League of Legends series are
prepared. In a best-of series, a champion picked in game one cannot be
picked again in game two, three, four or five. By game four of a best-of
five, forty champions are off the table, and coaches who track that in a
spreadsheet or a notes app make mistakes under time pressure: an illegal
pick, a wasted ban on a champion that is already gone, or a composition
with no AP damage because the plan drifted.

## The approach

FearlessDesk treats the whole series as one state machine instead of five
separate drafts.

1. The draft order is data, not code. The standard 20 step professional
   order (ban phase 1, pick phase 1, ban phase 2, pick phase 2) lives in
   one table. Every screen, test and summary reads from that table, so the
   board can never drift from the real order.
2. Fearless is enforced by construction. The set of locked champions is
   computed from the picks of all earlier games in the series. The champion
   grid checks that set before any click is accepted, so an illegal pick or
   ban cannot be entered at all. Banned champions stay available in later
   games, matching the official rule.
3. Composition feedback is immediate. Each pick carries a role, and the desk
   shows role coverage and the AD / AP / mixed split as the draft happens,
   while there is still time to fix a one-dimensional composition.
4. Everything is local and portable. The series saves in the browser, and
   JSON export and import let staff share a plan without accounts or a
   server.

## JetBrains tooling

The project was built with IntelliJ IDEA Community Edition 2025.2.4. The
IDE opened, imported and indexed the React and Vite project, and the
Vitest suite was run from the IDE terminal with all 19 tests passing. The
production build was produced with the same npm scripts the IDE runs.

## Data

Champion names, classes and icons come from Riot Data Dragon, Riot's
official free CDN, fetched at runtime so the pool follows the live patch.
Lane hints for common professional picks are mapped locally because Data
Dragon only ships class tags. A small built-in pool keeps the desk usable
if the CDN is unreachable.

## Testing

The draft logic is pure functions with no UI dependencies, covered by a
Vitest suite: phase order for all 20 steps, Fearless locking across games
(picks lock, bans do not), duplicate protection, series winner detection,
role coverage, damage balance, and JSON round trips.
