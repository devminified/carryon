# UI principles (`web/`)

Applies to every screen. Colour tokens live in `web/src/app/globals.css`; use them, never raw Tailwind colours.

- **Page heading:** `shared/ui/page-header.tsx`. Actions go on its right; `back` links to the parent page.
- **Brand:** `shared/ui/app-header.tsx` carries Carryon and the Devminified logo (`shared/ui/devminified-logo.tsx`, one file per colour scheme) on every dashboard screen; sign-in screens show both, without a card.
- **Empty states:** `shared/ui/empty-state.tsx`, one sentence saying what to do or why it is empty, plus an `action` (a button, or `shared/ui/steps.tsx` for getting started).
- **People:** `shared/ui/avatar.tsx`.
- **Times:** `shared/ui/relative-time.tsx` ("3 hours ago", exact UTC time on hover).
- **Commands to run:** `shared/ui/copy-command.tsx`.
- **Controls:** `Button`, `Input`, `Textarea`, `Select` from `shared/ui/`. A native `<select>` uses `NativeSelect` (keeps zero-JS forms working). A link that acts as a button uses `Button asChild` or `buttonVariants`.
- **Tables:** `shared/ui/table.tsx` inside `TableCard`.
- **Sidebar:** `shared/ui/rail.tsx` expands to show labels from `md` up; the toggle is in the header and the state (cookie) in `shared/ui/sidebar-state.tsx`. A new entry needs an icon and a label.
- **Summary numbers:** `shared/ui/stat-tile.tsx`.
- **Surfaces:** `border-border bg-card rounded-lg border`. No shadows.
- **Navigation:** the current section is visibly marked and has `aria-current="page"`.
- **Small screens:** must work at 375px. The page never scrolls sideways; tables and tab bars scroll inside themselves, side panels stack below the content.
- **Accessibility:** text meets 4.5:1 (no opacity modifiers on text colours), every control has an accessible name, toggles set `aria-expanded`, focus is always visible. Target Lighthouse 90+.
- **Loading:** skeletons match the real layout (`loading.md`). Change both together.
