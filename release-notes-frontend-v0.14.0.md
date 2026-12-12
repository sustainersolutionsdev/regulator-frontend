## v0.14.0 — Dashboard Edit and Remove; related regulations together; Roadmap sort and full names; Insights clean-up; dates that move on as you type

Weekly release 2 of 8 (DL-30). Task T084. Needs backend v0.14.0.

### Dashboard
- **Edit beside each regulation for Admin and SME,** in both views and in the pop-up. It opens the same Edit panel as the Roadmap, including Remove regulation (notes 9, 12a, 22a). Users see no Edit (DL-6).
- **After an edit or removal the row updates in place,** with "Changes saved." or "Regulation removed and archived."
- **One scroll bar** (Nov 29 P7): the table ends at the bottom of the window, so its sideways scroll bar is always on screen, and rows scroll inside the table. The sticky header and first column stay. The legend under the table is reached by scrolling the page.

### Documents
- **Remove on every document for Admin and SME:** in the Edit panel, which now lists every document with its unit's name, and in the regulation pop-up on the Roadmap and the Dashboard, including each unit's documents.
- Remove asks "Do you want to remove the document and archive it?". Escape answers no without closing the pop-up or panel. The file disappears straight away and is archived, never erased.
- New shared component: `DocumentRemoveControl.jsx`.

### Notes
- **Notes are add-only** (DL-25; note 11a): the Remove button on notes in the unit status pop-up is gone.

### Add Regulation
- **Cancel** beside the Save button, back to the Roadmap. If anything has been entered, it first asks "Discard this regulation?" with Discard and Keep editing (Business Owner, Dec 9).
- **Dates move on by themselves** (Business Owner, Dec 9): typing 12182026 gives 12/18/2026. Backspace steps back across a slash; "1/" works for a one-digit month; pasting 12/18/2026 or 2026-12-18 still works; the error message is unchanged.
- **The duplicate check has a close (X)** that does the same as "Go back and edit" (task 4a). Closing the box now returns focus to Add Regulation. Before, it was lost to the page.
- **Saving after the duplicate check links the new regulation to the earlier ones** (`relatedTo`, task 4b).

### Related regulations (task 4b; DL-27)
- **A new version sits directly below the earlier one:** on the Roadmap in due-date order and on the Dashboard in its default order, including By Business Unit. Chains stay together; other sorts are unchanged.
- **"Related to …"** shows under its name on the Roadmap and Dashboard, and in its pop-up.

### Roadmap
- **Sort by regulation** (note 22b): the Regulation header goes from by due date to A–Z, then Z–A, then back. It sorts by the name shown in the row. The order shows on the header and in the list's label, is kept in the page address (`?sort=az|za`), and is saved with the Roadmap view.
- **Full names** (Nov 29 P1, P2): names wrap and rows grow to fit. The name column is wider, so the year columns are narrower. Bars and the today line stay aligned; small screens still scroll sideways.

### Pop-ups and AI
- **Hover waits about 400 ms** before opening a regulation's pop-up (Nov 29 P4). Click, Enter and Space still open it at once. The Roadmap and Dashboard now share this logic (`useHoverPopover.js`).
- **One AI button everywhere** (Nov 29 P6): Insights' "View summary" links are now the same AI button as on the Roadmap and Dashboard.

### Insights
- **No Total column** in the Business Unit by status grid (note 25e).
- **"Regulation statuses"** instead of "Business Unit statuses" on the page (notes 25h, 27b).
- **Numbers inside the pies** (note 27c): each slice of 8% or more shows its count and percentage, white on the pie colours and navy on the grey Other slice (AA contrast in light and dark mode). The pie is slightly larger.
- **Hide charts / Show charts**, remembered in the browser (`regulator.insights.charts`). The count line and the Compliance Overview stay, and no AI notes are requested while the charts are hidden.

### Tests
- **New:** `npm run test:unit`, using Node's own test runner (Node 20.6 or later) with no new packages. It runs 27 tests for typed dates, related order, Roadmap sort and pie labels.
