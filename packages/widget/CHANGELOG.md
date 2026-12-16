# Widget changelog

## 0.4.5

- **Dependency update.** Bundles the Phoenix client 1.8.19 (was 1.8.17) and Preact 10.29.8; built with Vite 8.4.4. No change in behaviour.
- The core bundle is 65,602 bytes gzipped; the budget is now 65 KiB, as the newer build tools emit about 120 bytes more for the same source.

## 0.4.4

- **Launcher labels fade after three seconds.** The label of a dot under the pointer or with focus stays. Moving away and back shows them again.
- The core bundle is 65,479 bytes gzipped.

## 0.4.3

- **Works on pages with a modal open.** A native modal `<dialog>` no longer makes the launcher unusable: the widget moves into the topmost open dialog and back to the body when it closes. While a modal dialog or a popover is open, the widget is in the top layer, above the page's layers and clear of ancestors with `transform`, `overflow` or `contain`. Where a modal library sets `inert` or `aria-hidden` on the widget, the widget takes it off again.
- **Using the widget no longer closes a modal or loses focus.** Presses and focus inside the widget stop at its shadow root, so a modal that closes on an outside click or press stays open, and one that pulls focus back (Bootstrap, MUI, focus traps) no longer empties the comment field. Host listeners in the capture phase still see them.
- **Open popovers are in screenshots.** A popover's backdrop is not drawn. A popover inside an ancestor with both `transform` and `overflow:hidden` may be missing.
- **The widget never dims the page.** In the top layer the widget would get a backdrop of its own, and a page rule such as `::backdrop{background:rgba(0,0,0,.6)}` would paint it. The widget hides it, even against `!important` page rules.
- **Page drags still end over the widget.** A release (`pointerup`, `mouseup`) is stopped only when its press began in the widget.
- **The widget stays on top** when a dialog or popover is closed and opened again in the same task.
- **Labels by the launcher.** While the pointer is near the launcher, a label names Reports and Settings, and one beside the launcher says what a click does. They are hidden on touch screens.
- Not fixed: a `popover="auto"` popover still closes on any click outside it, the widget included.
- The core bundle is 65,430 bytes gzipped.

## 0.4.2

- **Hairlines and a denser conversation.** Borders in the panel, chat window, hover card, lists, forms and the settings flyout are the hairline (1px on 1x screens, half a pixel where the screen has two or more device pixels per CSS pixel); the launcher, menu dots, summary capsule, checkboxes and switches, pins and markers and the selection frame keep their heavier lines. Fields, selects and bordered buttons use it in the control colour. Messages lose their border: a reply from the reporter sits plain on the panel and a team reply keeps its soft fill. The close button is an icon without a border (same 44px target and name).
- **Tighter spacing.** The panel's side padding is 12px, text is 14px, the title 17px, buttons 13px, and buttons and selects are 36px high with 8px corners. Where any pointer is coarse they stay 44px high. Times beside names are short (the time alone for today, otherwise day, month and time), with the full date in a tooltip.
- The element highlight outline is 1px.
- The core bundle is 64,570 bytes gzipped.

## 0.4.1

- **Mark as done.** The thread's **Close** button is now **Mark as done** (Polish: "Oznacz jako załatwione"), so it is not mistaken for closing the widget. It is smaller and quieter and sits last. It still closes the conversation as Closed, not Fixed.
- The chat window's close button is labelled "Hide conversation" for screen readers.
- The core bundle is 64,342 bytes gzipped.

## 0.4.0

A conversation, not a status board, and a quieter look. Needs a Tuix server with conversations (`urgent`, `turn`, `actions`, `timeline`, `sent_to`, `can_set_urgent`, `waiting`); against an older server the widget keeps the previous header, buttons and counts, and shows no urgent mark or toggle.

- **Urgent instead of type and severity.** The composer has one **Urgent** checkbox. An urgent report carries a small "Urgent" mark in the list, the hover card, the chat window and the side panel. The reporter and people in a signed session get **Mark urgent** / **Clear urgent** in the thread (not on a closed conversation).
- **Whose turn it is.** The thread says "Your turn", "Waiting for Anna", "Waiting for the team" or "Unclaimed" instead of "Fixer: ...". **Take it** replaces **Assign to me**, and in a signed team session the reply form has a **Send to** picker with one **Send** button instead of Reply / Reply & pass.
- **Actions instead of statuses.** A report is Open, Fix ready, Fixed or Closed. Its buttons are the ones the server offers: **Fix ready** (**Mark fixed** locally), **Works**, **Still broken** (with a note), **Close** and **Reopen** (which can carry a note). Start, Ready for review and Done are gone. A closed conversation says "This conversation is closed. Reopen it to reply."
- **The thread is a conversation.** Replies appear in time order with small one-sentence lines between them (took it, passed it, marked urgent, fix ready, works, still broken, closed, reopened, closed automatically) and "-> Anna" beside a reply that sent the turn.
- **Lists.** **Show** is Your turn, Open or All. A row is the urgent mark, number, title, the newest message and a quiet word (Fix ready, Fixed, Closed), with a small peach dot when it is your turn. The two counts beside the launcher became one **Your turn** count.
- **Dots.** Smaller and flat: a filled peach dot for your turn, an outline for other open conversations, a smaller outline for closed ones (under **All** only). No pulse, glow, shadow, number or check icon.
- **A quieter look.** One accent: peach only for your turn and the one primary button. The launcher rests as a plain surface circle and turns peach on hover, focus and while something waits for you. One hairline around the panel, window, card and messages, Karla at a steady weight, nothing under 13px, no animations, softer shadows only on what floats. Targets are 44px (everything on touch), and the launcher, pins and menu dots have a focus ring that shows over any host page. The core bundle is 64,226 bytes gzipped; the budget is 64 KiB.
- **Verify card.** "Fix ready. Does it work now?" with **Check it** in peach.
- **Removed.** The **Involving** filter on the reports list (the API parameter stays), and the Type and Severity pickers.
- Polish strings for all of the above.

## 0.3.5

- **A nudge to check fixes.** When you are on a page where one of your own reports is waiting in **To verify**, a small card beside the launcher asks "Fixed — does it work now?" with the report's number and title. **Check it** opens the report with its screenshot, the developer's note and Done / Still broken; **Later** hides it for 24 hours (a new review round asks again). It shows one report at a time, never steals focus, and only after the summary has said there is something to verify. Needs a server that sends `verification_started_at` on list entries; against an older server the card still works but a new review round of a dismissed report stays hidden until the day is over. Polish: "Naprawione — czy już działa?", "Sprawdź", "Później".

## 0.3.4

- **Shopify storefronts: clear of Shopify's bottom bar.** Staff signed in to Shopify see a bar along the bottom of their storefront (theme preview, admin bar), which covered the launcher. On a Shopify storefront the widget now measures that bar and moves everything it anchors to the bottom edge (launcher, badges, panel, Settings) up by its height, follows the bar when it appears late, resizes or is hidden, and stays where it was when there is none. Placement comes from the CSS variable `--tuix-lift` on the page's root element, 0 by default, so other sites are unchanged.

## 0.3.3

- **Screenshots on pages with videos.** A page with several `<video>` elements often ended with "Screenshot unavailable": the capture loaded every video on the page a second time and waited for each in turn, without a limit, so it ran out of its 8 seconds (a home page with 22 short clips needed 13). The widget now draws the frame a video is showing straight from the page, for the videos in the captured view only; one outside it keeps its box, one that has not loaded shows its poster, and one whose pixels the page may not read (another origin without CORS) shows its poster or a dark box. No video is requested again.

## 0.3.2

- **Design link for the team.** A report on a component with a saved design (Figma) link shows a quiet **Design** row in its thread, in the side panel and the chat window: **Open in Figma** (a new tab) and the component name. Only team members get it: the server sends `design_link` on the thread of a signed session linked to a member of the project, and leaves the key out for everyone else, people from your app included. The widget only opens an `https://www.figma.com/` or `https://figma.com/` link and shows nothing for a missing key, so it works against servers before design links, and servers with them work with this widget's predecessors (they ignore the key). Display only; links are saved in Tuix. Polish: "Projekt", "Otwórz w Figmie".
- **Component names.** A report records the `data-tuix-component` names on the chosen element and its ancestors (nearest first, at most 8; valid names only: a letter or underscore, then letters, digits and `_ . : / -`, 100 characters at most) as `components` in its locators, so people and AI apps can connect the report to the component in code and design. Collected inside `data-tuix-mask` elements too. Not used to find the element again, so existing reports and fingerprints are unaffected. An older server stores the field and does not show it.
- The `Identity` type gains `group` and `group_name` (identify v3, for projects that keep groups apart). Types only: the runtime already sends every identity field to `/identify`, so no widget release is needed.

## 0.3.1

- **Click outside to close.** A click on the page closes the sidebar, like Escape and the X, and leaves the focus where the click put it. A comment being written is set aside instead, with its element and text, as Settings does; the launcher brings it back. Comment mode ignores the page, since clicking it chooses the element, and a chat window beside its element stays open. A press inside the panel that ends outside it (a dragged text selection) keeps it open.
- **Reply & pass** and **Reply** for fixers. A signed fixer who is not the report's reporter sees two buttons under the reply box, in the chat window and the side panel: **Reply & pass** (the main one, and what submitting the form does) hands the turn to the reporter, **Reply** keeps it where it is. The turn line follows the choice at once and goes back if sending fails. Everyone else, the reporter included, keeps the single Reply and sends no choice. Polish: "Odpowiedz i przekaż" and "Odpowiedz", each with a hover and screen-reader description of what it does with the turn. Updates gain a **Back with you** kind (`turn_returned`; "Wróciło do Ciebie"), for a report whose turn came back to its owner after it stalled with someone else. Reports and threads may carry `turn_person` (who holds the turn); the widget reads it into its types and shows nothing from it. Deploy dependency: publish server support for `turn` on `POST /v1/issues/:id/comments` (`reporter` or `keep`) before this widget, because the buttons send it. An older server does not know the field and takes the comment as a plain reply, so the turn follows the reply as before; the widget's turn line then corrects itself on the next refresh.
- Won't fix is gone: it was merged into Closed. Fixers get **Close** (after Start and Ready for review) instead of Won't fix, with no note to write; why a report was closed goes in a reply. A `wont_fix` from an older server reads as Closed. Report actions now end with Close: Done, Still broken or Reopen, Start, Ready for review, Close.
- Group Settings into Page markers, Developer options (local only), and Notifications. Explain marker scope and rename the visibility switch to **Show markers when the feedback panel is closed**. Keep dots and panel-only visibility as defaults, with existing choices preserved. English and Polish copy updated.
- Move Pages beside Status and Involving in Reports. Replace Hide closed with explicit Unresolved, Open & in progress, Ready to verify, Finished, and All reports choices. Fresh browsers default to Unresolved so reports awaiting verification remain visible. Migrate saved filters without changing their scope; All reports now always includes finished work.
- Deploy dependency: publish server support for `GET /v1/issues?show=finished` before this widget. The server filters Done, Won’t fix, and Closed before pagination; tenant and environment restrictions remain unchanged.

## 0.3.0

- **Fill** marker style: a third marker style besides dot and border, the element's box filled with the state colour at 50% opacity. Like border markers, it lets clicks pass through to the host app.
- The hover card (0.2.5) is now clickable and opens the chat. It also shows the latest message with an unread dot and, below it, whose turn it is. Without a reply it shows the start of the description (four lines at most) in place of the title, and it works for fill markers like the other styles. Hovering still makes no requests.
- Anchored chat window: clicking a dot or the card opens a small chat window beside the element with the last messages, a reply box with mentions, the verify actions and **Open full thread**, which moves to the side panel. Touch and narrow screens keep the side panel.
- Whose turn: a line on the card, in the chat window, on the dashboard and in MCP output shows whether the team, the reporter or verification is next. Derived by the server from the state and the latest message. Against an older server the line is absent.

## 0.2.5

- Markers have hover cards. Pointing at a dot, or at an element an outline marks (outlines let the pointer through, so the element under it counts; the smallest marked one wins), shows a small card after 150ms with the report's number and state and the start of its description, six lines at most, plus "Element moved" when the element is gone. It shows whenever markers do: with the sidebar open, or closed with **Keep visible when closed**. The card sits below the marker, or above it near the bottom of the screen, and never runs past the viewport. It stays while the pointer moves onto it, yet lets clicks through to the page; leaving both, picking an element, or the marker scrolling away hides it, and it does not come back until the pointer points at the marker again. Escape dismisses it and only it: the sidebar stays open (a second Escape closes it as before). Keyboard focus on a dot shows it at once and describes the dot (`aria-describedby`). Touch screens have no hover, so a tap still opens the thread. Elements inside frames get no card for their outlines. The dots' native tooltip, which showed only the title, is gone. Deploy dependency: the server sends the description's start as `excerpt` on list rows (280 characters at most); against an older server the card shows the title.

## 0.2.4

- Keys pressed in the widget no longer reach the host page. The widget lives in a shadow root, so a page's keyboard listeners see a key typed into the widget's reply box as typed on its `<tuix-widget>` element, and a shortcut handler that skips keys typed into inputs (by checking `event.target.closest('input,textarea')`) took them as shortcuts and could cancel them. That is the likely reason someone on one host app could not type spaces in a report's comment; on tuix's own dashboard, which runs the widget in local development, j and k typed in the widget moved the issue list's selection instead. A host that cancels Space or Enter the same way also stopped the widget's buttons and pins from activating from the keyboard. Every key pressed in the widget (typed into the composer, replies, notes, the editor template or Settings, pressed on its buttons and pins, or in the Shopify reviewer sign-in) now stops at the widget (keydown, keypress and keyup). Escape still reaches the page, so the settings flyout and host dialogs close on it as before.
- **Hide closed** in Settings, on by default, as on the dashboard: Done, Won't fix and Closed reports stay out of Reports, on This page and on All pages, so **Show: All** lists open, in progress and in review reports (the list asks the server for `show=unresolved`). Turning it off shows them again at once. The choice is remembered in this browser with the other report preferences (`tuix:preferences:<project>`). A thread already open stays open, a report link (`?tuix=`) to a closed report still opens it, and markers, the summary capsule and Updates on your reports are unchanged; markers never show closed reports. Polish: "Ukryj zamknięte".

## 0.2.3

- **How often to email me** in Settings, under **Updates on your reports**, beside the email switch: Immediately, Every 15 minutes (the default), Every hour, Twice a day (09:00 and 16:00) or Daily (09:00). It shows for anyone whose app shares their email, also without the status opt-in, because replies and mentions are emailed anyway. Saving sends the browser's time zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`) with the choice, so summaries go out at the reader's own times; a failed save restores the previous choice with the usual error. Polish strings included. Against a server without email schedules (no `email_schedule` in `/preferences`) nothing new shows.

## 0.2.2

- Sticky elements inside a scrolled pane (a table's header in an app shell's scrolling main area, a sticky first column or footer) stay where the reporter saw them in the screenshot, and the band marks them there. In 0.2.1 they moved out of the image with the pane's content, and a header chosen as the target was outlined over the row beneath it.
- Positioned elements that are direct children of a scrolled pane keep their place in the screenshot: a sticky bar or an absolutely positioned element stays above the rows that scroll beneath it, as on the page, instead of being painted over by them, and a fixed element (or an absolute one anchored outside the pane) stays where it was on screen instead of scrolling away with the pane's content. A fixed element nested deeper in a scrolled pane can still be missing.
- Absolutely positioned elements placed against the page (overlays, dropdowns, tooltips) are no longer drawn too low by the first element's top margin, which the copy let collapse through the page root.
- A redraw that runs past the capture's deadline no longer discards the screenshot: the last PNG within the server's 5 MB limit is kept.
- Quirks-mode pages (no doctype) are captured one viewport tall, as the reporter sees them, instead of the whole document squeezed into one image.

## 0.2.1

- Sharper screenshots: capture at the device pixel ratio, up to 3,200 pixels on the longest side, instead of scaling every capture to 1,600 CSS pixels. A Retina screen keeps its detail (1672×925 at 2× becomes 3200×1770, not 1600×885) and a 1920-pixel screen keeps 1920. A PNG over 3.7 MB, too large for the hosted MCP server to hand AI agents as an image, is redrawn smaller within the same capture budget: first to the size its bytes call for, then to 1,600 pixels at most; out of time, a PNG within the server's 5 MB limit is kept. Deploy dependency: the server must accept screenshots up to 3,200 pixels per side (`Tuix.Storage`, shipped with this widget); an older server refuses a report whose screenshot is wider than 1,600.
- The selected element's highlight is drawn onto the screenshot instead of styling the element in the page copy, so page CSS (`outline: none !important`, a clipping ancestor) can no longer hide it. It is a 5px peach band with a thin dark halo, visible on light and dark pages, placed where the element is when the page is copied. Scrolled panes, such as an app shell's scrolling main area or a scrolled list, are captured as the reporter sees them instead of scrolled to the top, so the band marks the right row. No frame is drawn around the whole image: not for the page itself (a Still broken capture whose element is gone) nor for an element that fills nearly all of it. An element inside a frame still gets no highlight.
- Selects (report type and severity, the Environment setting) draw their own chevron in the theme's muted ink, with room from the right border; the native one sat against it.
- **Open tuix.app** points at the dashboard's sign-in (`/login`) instead of its bare origin, which becomes the marketing page at launch. A middle click, a copied link or a browser that skips the click handler lands on sign-in; a normal click still opens the one-time handoff.
- Mention people in a reply: typing **@** in a report's reply box lists team members by name and people already in the conversation, under the textarea; arrows move, Enter or Tab picks, Escape closes only the list. Picking inserts "@Name"; the reply sends the people still named in it, and they hear about it. Replies show mentions as soft "@Name" chips (rendered as text, never HTML), and **Updates on your reports** labels a mention "Mentioned you". Only threads the server marks `can_mention` (signed sessions on open reports) offer suggestions; lookups wait 300 ms, ask each query once per thread and hide quietly on any failure. Deploy dependency: release this widget only after the server with mentions runs everywhere; against an older server the reply box stays plain.

## 0.2.0

- Reading a report no longer shows the panel's **Add comment** button: a thread has its own reply form, and **Reports** returns to the list where the button lives. Screenshot previews open in a new tab so the host page keeps its place. The settings flyout breathes more (20px between groups, legends aligned with their controls, a hairline before Updates) and ends with a small `tuix <version>` line.
- Use the new report states everywhere: Open, In progress, In review, Done, Won't fix and Closed (Otwarte, W toku, Do sprawdzenia, Gotowe, Bez poprawki, Zamknięte). The widget reads `state` and falls back to the legacy `status` from older servers, and sends `X-Tuix-Widget: 2` on every API call. Deploy dependency: the server's widget CORS (`TuixWeb.Plugs.WidgetAuth`) must allow the `x-tuix-widget` request header first, or browsers reject every preflight. Pins: peach open, gold in progress, an aqua ring in review.
- Show who fixes a report: "Fixer: {name}" or "No fixer yet", with **Assign to me** for people allowed to fix. Status actions follow the states the server allows for you, on finished reports too: reporters get **Done** and **Close** (and **Still broken** with a note while a report is in review, now in every environment); fixers get **Start**, **Ready for review** and **Won't fix** (with a note). Fixer actions, Assign to me and Mark fixed show only when your session may take them (a signed identity or a linked account). On an unassigned report, Start assigns you first. A note form takes keyboard focus, and a finished action or Cancel returns focus to the report's status line. **Mark fixed** stays in local development and the thread says "Fix waiting for deploy" until the fix ships.
- Filter the reports panel with **Show** (Open, To verify, All) and **Involving** (Me, Everyone). A stored Show: Open keeps its name and now means open or in progress; a stored Reported by: Me becomes Involving: Me. Defaults are Open and Everyone. Page markers ignore these filters and always show unresolved reports from everyone.
- Settings flyout: Pages, Markers, Keep visible when closed and Environment (local), then **Updates on your reports** (five newest in a scroll, Mark all as read, the email switch) and a quiet **Open tuix.app** link, which opens a one-time handoff when you are linked and signed, and emails you a sign-in link only when the server says no handoff is available (other failures ask you to retry). A browser never says when it blocked the new tab, so the flyout also offers the handoff as a direct **Continue to tuix.app** link until it is about to expire. Show and Reported by moved to the reports panel. The flyout fits the viewport and scrolls. Clicking Settings loads the core without opening the side panel; hovering still makes no requests. The gold reply dot opens Settings. Hosts with `launcher: false` keep Updates at the top of Reports.
- A summary capsule beside the launcher: "To verify n" (aqua) and "Open n" (peach) from `/me/summary`. Each segment opens Reports on all pages, filtered to you. It replaces the page-scoped "Verify n" capsule and hides while the menu dots, a panel or the flyout show. `tuix.open(filter)` and a queued `tuix('open', filter)` accept `{ scope, show, involving }`.
- Keep an untouched browser idle. Once someone opens tuix for a project, the browser remembers it for 30 days (`tuix:active:<project>`): the loader then loads the SDK eagerly and the SDK fetches the summary once the page is idle (without `requestIdleCallback`, one second after the page loads), without loading the core. The summary refreshes when the panel closes and on live updates. Hosts with `launcher: false` have no capsule, so they are never marked and never load early. An eager load leaves the bootstrap launcher usable: a click during the download is queued and replayed once the SDK arrives, and only a load someone asked for offers "Click to retry" when it fails. The launcher menu adds document listeners only while its dots or the flyout show, so an idle page carries none.
- Opening Settings while composing hides the composer and keeps its selection and text in memory; the launcher or the Reports dot returns to it. While hidden it counts as closed: page markers show only with Keep visible when closed, the report list stops polling, and hiding neither refetches the summary nor moves focus back to the page. X, Escape or the launcher while the composer is visible still close it and discard everything, and so does choosing another view while it is hidden (a capsule segment or `tuix.open(filter)`, an update, a marker).
- Restyle the widget in Evening Light: peach, gold and aqua lights on a lavender-grey panel, with light and dark themes that follow the visitor's own setting.
- Turn the launcher into a small menu: hovering or focusing it raises two dots, Reports and Settings. The settings flyout no longer has a Reports button.
- Color pins by conversation state (open, answered, ready to verify) instead of report type and severity; the screenshot outline is always peach.
- Replace Public Sans with Karla, loaded only when the panel first opens.
- Ignore project accent colors (`theme.accent` and stored settings); every site shows the tuix palette.
- Serve the Phoenix-hosted runtime through a short-cached stable manifest; retain bundled delivery as an explicit fallback.
- Require signed identities by default and reject unsigned sessions when a project requires signatures.
- Add read-only organization/project credentials and an MCP adapter for paginated issue/status access.
- Keep markers below all Tuix panels and controls.
- Share screenshots with any authorized report viewer, while keeping private logs and upload ownership restricted.
- Remove the draft feature: nothing is written to sessionStorage and there is no "Restore draft" notice. The composer keeps its text in memory while open; a failed send keeps the text and retries with the same idempotency key so it cannot duplicate the report.
- Fix: closing the composer (X, Escape or the launcher) discards the chosen element, so the next launcher click starts element picking instead of reopening the old composer.
- Opening the settings flyout closes any open reports or thread panel (a composer is hidden and kept instead); opening Reports closes the flyout. Hovering alone still makes no API request.
- Open the sidebar directly in element-picking mode from the launcher; compose beside the page inside the sidebar, discard the selection on close, and show the submitted thread with Add another.
- Keep public `tuix.open()` report browsing and report deep-link behavior compatible.
- Move settings into a compact launcher-adjacent hover/focus flyout with delayed reveal, dismissal grace and an explicit keyboard/touch toggle.
- Remember project-scoped Pages, Show and local-only environment preferences separately from the compatible marker preferences; synchronize report filters and fail safely when browser storage is unavailable or corrupt.
- Scope current-page reports and open-issue markers to concrete origin + pathname rather than normalized routes, without arbitrary query capture.
- Keep hover settings idle until activation or persistent-marker opt-in; navigate report, page and screenshot links in the same tab.
- Explain screenshot availability with available, none, restricted and unavailable states and retry, without widening existing screenshot permissions.

## 0.1.2

- Centre report markers on their elements and offer outlines beside dots, in the same report colors.
- Keep markers on the page after closing the sidebar when the commenter chooses it; the choice persists per browser and survives reloads.
- Filter the project-wide report list between all reports and open ones only.
- Replace the launcher icon with the small product wordmark, which no longer reads as host-application chat.
- Browse project reports across pages, grouped by concrete URLs with links to individual reports.
- Load older reports while retaining project and environment visibility.

## 0.1.1

- Color reports, pins and screenshot frames by severity and feedback type.
- Replace pin numbers with a gentle pulse, respecting reduced motion.
- Post reports and replies in the background while preserving failed drafts.
- Show constrained screenshot previews with readable loading and failure states.

## 0.1.0

Prepared for private installation; this entry does not announce a public release.

- Capture element-anchored feedback with screenshots, privacy masks and optional diagnostics.
- Identify commenters through the host application, with optional server-signed identity.
- Browse page-scoped reports and complete conversations, including older replies.
- Review deployed fixes, keep local source annotations in the browser, and receive live updates.
- Support English and Polish interfaces and invited Shopify storefront reviewers.

The release workflow attaches the exact source commit, pinned asset directory and SHA-384 loader hashes to the prepared changelog artifact. A shipped release must be recorded separately after deployment verification; building this version does not send upgrade email or publish a package.
