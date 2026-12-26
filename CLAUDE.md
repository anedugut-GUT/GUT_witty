# CLAUDE.md — GUT_witty (trang web bất động sản)

The people using this repo are mostly not programmers. Talk to them in plain Vietnamese, run the commands for them, and show the result in a browser. `README.md` has the file map ("Muốn sửa gì thì mở đâu").

## Working rules

- Start every task from the latest main: `git fetch origin && git switch -c <type>/<short-english-name> origin/main`. Types: `feat`, `fix`, `ui`, `docs`, `chore`.
- Never push to `main`. It goes live to the customer by itself. Open a PR; one PR does one thing.
- Before opening a PR run `pnpm lint`, `pnpm test` and `pnpm build`, and look at the changed screen at 390 px wide in `pnpm dev`.
- PR text: `## Summary` (what and why) and `## Test Plan` (only what was really checked).
- Do not bring back a single big HTML file. If someone hands over a new HTML prototype, compare it with these files and move over only what changed.
- No keys, passwords or real customer data in the repo. Everything here ends up in the visitor's browser.

## How it fits together

- Vite, plain JavaScript modules, no framework. Three pages: `index.html` (role choice, saving) holds `owner.html` and `sale.html` in frames, so their styles and ids do not clash.
- There is one book. `src/shared/book/index.js` builds it in `index.html` and puts it on `window.CTY`. The frames read it through `src/shared/frame.js`. Never import `shared/book/` from `modules/owner` or `modules/sale`: that would create a second book.
- Screens are functions that return an HTML string. Clicks are handled in each module's `events.js` through `data-*` attributes. After changing data, call `render`.
- Anything a person typed must go through `esc()` before it is put in HTML.
- `src/modules/shell/sync.js` compares the book with the last saved version every second and sends the rows that changed. It turns records into rows by position. Adding a field to a customer, home or care entry means changing `dongK`/`dongC`/`dongL`, `nap`, and `TABS` in the backend repo's `src/book-v8.js`. The backend goes live first.
- Identifiers are mostly Vietnamese without accents, from the original prototype (`KH` customers, `CAN` homes, `NS` staff, `hist` care history, `chia` commission split). Write new names in English.
- Local runs use sample data and save nothing (`src/shared/config.js`).
