## v0.15.0 — Edit person; All Business Units; SME domains

Weekly release 3 of 8 (DL-30). Tasks T085, T071. Needs backend v0.15.0.

### People & Directory
- **Edit on each person** for Admin and SME (T071). It opens a panel with these fields:
  - **Role.** You can't change your own role: the field is locked and says "Ask another Admin or SME." (R7)
  - **Business Units:** for a User, "All Business Units" (including any added later) or the units ticked. For Admin and SME it says all units, fixed.
  - **Domains, for an SME:** "All domains", or one or more from the domain list. The list also offers domains already used on regulations or by other SMEs, and "Other". A hint says domains decide emails only; an SME still edits everything.
  - **A note that changes take effect** at the person's next sign-in or within an hour, while emails follow at once (R6).
- **Saving:** the panel checks the same rules as the server, and shows the server's words if it refuses. After a save the card updates without a reload, and the page says "Saved changes for <name>." to screen readers.
  - **Keyboard:** native dialog, Esc cancels, focus returns to the Edit button.
- **Cards show "All Business Units"** instead of a long list, and an SME's domains, or "All domains".
- **Add User** uses the same fields: All Business Units for a User, and Domains for an SME (All by default).
- New shared pieces: `PersonScopeFields.jsx`, `EditPersonDialog.jsx`, `utils/personScope.js` (with unit tests). `usersApi.updatePerson`.

### Everywhere
- **Sign-in reads `allBusinessUnits`.** A User with All can update every unit's status on the Dashboard, and the sidebar shows "all Business Units".

### Already on this branch (from the v0.14.0 test notes)
- **"Related to (earlier versions)" in the Edit panel;** a version is indented under its original on the Roadmap and Dashboard (note 6).
- **The AI icon on "Add AI notes to the charts"** (note 10).

### Checks
- `npm run lint` and `npm run build` clean; `npm run test:unit`: 36 passed (adds `personScope.test.js`).
- Checked in a browser, light and dark: Edit person (User→SME with a domain, a User left with no unit, own role locked, Esc), Add User as an SME, and the directory cards.
