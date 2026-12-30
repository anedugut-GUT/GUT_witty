# CLAUDE.md — GUT_witty (trang web bất động sản)

The people using this repo are mostly not programmers. Talk to them in plain Vietnamese, run the commands for them, and show the result in a browser. `README.md` has the file map ("Muốn sửa gì thì mở đâu").

## Working rules

- Start every task from the latest main: `git fetch origin && git switch -c <type>/<short-english-name> origin/main`. Types: `feat`, `fix`, `ui`, `docs`, `chore`.
- Never push to `main`. It goes live to the customer by itself. Open a PR; one PR does one thing.
- Before opening a PR run `pnpm lint`, `pnpm check:english`, `pnpm test` and `pnpm build`, and look at the changed screen at 390 px wide in `pnpm dev`.
- PR text: `## Summary` (what and why) and `## Test Plan` (only what was really checked).
- Do not bring back a single big HTML file. If someone hands over a new HTML prototype, compare it with these files and move over only what changed.
- No keys, passwords or real customer data in the repo. Everything here ends up in the visitor's browser.

## English code

Everything in the code is English: names of variables, functions, fields, files, CSS classes and branches, and comments. Only words people read on screen are Vietnamese.

- Use whole, everyday words that a newcomer understands without asking: `findCustomer`, `floorPrice`, `isOverdue`. No abbreviations (`cust`, `amt`), no Vietnamese without accents (`khach`, `giaSan`), no one-letter names except a loop index or a tiny one-line callback.
- Yes/no names start with `is`, `has` or `needs`. Functions start with a verb.
- Use the words in this table. One thing has one name in both repos.
- If someone asks for a field in Vietnamese ("thêm ô ngày sinh"), name it in English (`birthDate`) and keep the label on screen Vietnamese.
- `pnpm check:english` must pass. It also runs on every PR.

| In the code | On screen |
|---|---|
| `customer`, `carer` | khách, sale đang chăm |
| `agent`, `staff`, `owner` | sale, nhân sự, chủ công ty |
| `home`, `ownerPrice`, `floorPrice` | căn nhà, giá chủ muốn, giá sàn |
| `line`: `MB`, `CT`, `HS` | mảng: mua bán, cho thuê, homestay |
| `care entry`, `hist`, `signal` | lần chăm, lịch sử chăm, dấu hiệu |
| `stage` of a customer, `step` of a home | bước của khách, bước của căn |
| `deposit`, `signed`, `mortgage` | cọc, ký, thế chấp |
| `handOver`, `previousAgents` | giao khách, các sale trước |
| `commission`, `commissionSplit` | hoa hồng, chia hoa hồng |
| `customer link`, `role` | link cho khách, người mua `buyer`, người thuê `renter`, chủ nhà `homeOwner` |
| `viewing`, `openTimes`, `meetingPlace` | lịch xem nhà, giờ chủ nhà mở, chỗ gặp |
| `opinion`, `offer`, `offerReply` | ý kiến sau khi xem, mức khách trả, giá chủ nhà trả lời |
| `ces` | khách thấy đi xem dễ hay khó, 1 đến 5 |

## How it fits together

- Vite, plain JavaScript modules, no framework. Three pages: `index.html` (role choice, saving) holds `owner.html` and `sale.html` in frames, so their styles and ids do not clash.
- There is one book. `src/shared/book/index.js` builds it in `index.html` and puts it on `window.book`. The frames read it through `src/shared/frame.js`. Never import `shared/book/` from `modules/owner` or `modules/sale`: that would create a second book.
- Screens are functions that return an HTML string. Clicks are handled in each module's `events.js` through `data-*` attributes. After changing data, call `render`.
- `customer.html` is the page a customer opens with `#link=<code>`; without a code it goes to `/start`. One page holds everything: pictures, the price, one card with the thing to do now (gold when it is the person's turn), and lines that open where they are. `customer-page.js` is the page of buyers and renters, `after-deposit.js` the time from the deposit on, `owner-page.js` that of home owners, `linked.js` the presses. The parts are in `pieces.js`, the look of all customer pages in `look.css`. The code never goes into an address that is requested. Fees, totals, free times and the deposit advice come from the server; do not work them out here.
- Anything a person typed must go through `escapeHtml()` before it is put in HTML, also inside an attribute such as `data-reply`. The customer screens do this once for the whole answer in `link.js`.
- `src/modules/shell/sync.js` compares the book with the last saved version every second and sends the rows that changed. The `*_FIELDS` lists at the top say what each cell of a row means.
- To add a field to a customer, home or care entry: first raise `cells` in the backend repo (its `CLAUDE.md` explains how) and merge that. Then add the name at the **end** of the matching `*_FIELDS` list, fill it in the `...Cells` function if it is not plain text, and read it back in the `show...` function. Never insert or reorder.
- Live, the website asks `/staff/book` on its own address. `worker/index.js` passes it to the server of the book, together with what proves who is asking. The server decides who may come in. The website never decides that.
- Signing in with Google is on when the server has a Client ID (`GOOGLE_CLIENT_ID` in the backend repo). The page asks for it (`src/modules/shell/sign-in.js`), so never put one here. `worker/sign-in.js` keeps the session of the server in a cookie no script can read. When a session runs out, people sign in on top of their page: never reload there, or what they typed is lost. Inside Zalo or Facebook Google refuses, `in-app-browser.js` says what to do.
- `window.person` is who signed in, or `null` while the lock is off. An agent works under `person.name`, never a fixed name.
- `src/shared/price.js` is the only place that reads, writes and compares prices, exact to the dong. `book.checkPrice` holds a price against the floor; below it the owner of the company says yes before a deposit is taken or the customer is told anything.
- When the server refuses a save, `src/modules/shell/refused-rows.js` finds the refused part and sets only that aside. Never replace the book on screen with the answer of a refused save.
- An agent who signed in gets only their own part of the book (`book.scope.isOwnOnly`). A count or a word about "the whole company" is wrong then. Customers who went to another agent after a deposit stand in `book.MOVED_CUSTOMERS`, without a name, for the commission and for held homes only; never show, open or send them. `src/modules/shell/own-part.js` keeps the two apart. A customer can leave while the agent is typing: `src/modules/sale/left-customers.js` closes what is open about them.
- That agent's book holds half hidden numbers (*******131), sent back exactly as they came. `src/modules/sale/call.js` asks for the whole number at the moment of a call and forgets it. Never put it in the book, on screen or in a log.
- `privacy.html` and `terms.html` are drafts. Yellow words (`<mark>`) wait for the company. Do not promise there what the server does not do yet.
- Photos of homes go to the server on their own (`src/modules/shell/home-photos.js`), after `shared/widgets/shrink-photo.js` made them small. A photo with `data` is not saved yet; never drop it. Where a home has no real photo, one from the internet stands in (`src/shared/book/stand-in-photos.js`). It is always marked "Ảnh minh họa", and one press on that line names its author; add only photos whose licence allows it.
- An agent leaves through `window.saveDeparture`. Customers and homes are handed over afterwards on the "Giao khách và căn nhà" screen.
- `changes.html` tells the company which numbers are real, which are assumed, and what was dropped. When the sample or a commission rate changes, change the page too: `tests/changes.test.js` compares them.
- Photos on a customer's link are asked for with a POST and shown from memory (`src/modules/customer/link-photos.js`). Never put the code of a link into an address.
- A customer who asked not to be called (`book.wantsNoContact`) is never on a list of calls, and has no call or message button.
- `start.html` is what someone new sees: hello, the homes on offer (`GET /homes` of the backend), one home, and the time to see it. The part after `#` in the address says which screen is open. The words, `src/modules/start/screens.js`; the steps, `main.js`. The person, the home and the time go to the agent as one line in the history. The time is a wish until the agent agrees on it.
- The first page (`index.html`) is the choice of roles and stays that. The company owner put the customer screens for later, so the "Khách" button is `hidden` for now; without `hidden` it opens `/start` at once, in the same phone as the other two roles. `/start` is the address to send to a customer. `/team` leads to the first page.
- "Nhà của tôi" (`/start#mine`) holds the homes somebody new saved or asked about, on their own phone only (`my-homes.js`). On the first page it also lends made-up people from the book to look as; the shell decides whether that is allowed (`listTryPeople` in `shell/main.js`), and it is not once staff has to sign in.
- A customer and their agent write to each other: `src/modules/customer/chat.js` on the customer's page, `src/modules/sale/sheets/chat.js` for the agent. Each message is a line of the care history (`src/shared/book/messages.js`). Only lines on the channel "Nhắn trong app" and the presses "nhắn cho sale" reach the customer; never put a private note there.
- Someone also leaves their number there. When the words they agree to change, change the day in `CONSENT_WORDS` of the backend (`src/new-customers.js`) too.
- A talk is saved only with a day for the next call (`src/modules/sale/next-call.js`), except once there is a deposit, a viewing ahead, or a customer who wants no calls. The calendar link never holds a phone number.
- Reminders of viewings are written for the agent and sent by hand (`src/modules/sale/reminders.js`). Nothing is sent by itself.
- Local runs use sample data and save nothing (`src/shared/config.js`).
