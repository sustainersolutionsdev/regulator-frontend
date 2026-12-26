## v0.16.0 — One Dashboard view; AI summary of what's in view; Generic regulations

Weekly release 4 of 8 (DL-30). Tasks T086, T068. Needs backend v0.16.0.

### Dashboard: one view (DL-23)
- One row per regulation. The "By Business Unit" switch and its "Business unit" and "Explanation" sorts are gone.
- **With a Business Unit filter**, a "Unit details" column beside the name shows each chosen unit's status, latest note, who changed it and when, and its documents. The unit's pop-up opens from there too.
- With a Business Unit filter, the Status sort goes by the chosen units.
- Old links and saved views (`?view=bu`) open the single view with their filters kept.
- PDF and Excel follow the screen. With a unit filter, each chosen unit's details are in the row.

### AI summary of what's in view (DL-22)
- A button beside the filters on the Roadmap and the Dashboard, and above the charts on Insights.
- It covers exactly the regulations the page shows, and its title says so: "13 regulations on the Roadmap, 2026–2031, Printers". If the Roadmap also has a due-date filter, it covers what is inside both.
- The per-status AI column in the Compliance Overview is gone. Copy and Generate Slides work as before.

### Generic regulations (DL-15 (7))
- Business Units are optional on Add and Edit. With none, the form says "No Business Unit: a Generic regulation. Anyone in the company can update its status."
- The Edit panel warns before a change between Generic and units. The activity in the pop-up keeps the earlier statuses.
- "Generic" shows in the Status column, pop-ups, the Business Unit filter, Insights and downloads.

### Fixed
- **Insights:** the search box now narrows the page. Before, it changed only what the AI covered.
- **Documents of a unit no longer on a regulation** stay visible in the Dashboard pop-up, under "Documents for the whole regulation".
- **Add Regulation** holds the save if the Business Units didn't load, so nothing becomes Generic by accident.

### Wording
- Excel, PDF, slides and the summary say "regulation statuses" instead of "Business Unit statuses".

### Checks
- Lint and build clean; `npm run test:unit`: 50 passed (36 in v0.15.0; new: `generic`, `dashboardView`, `viewSummary`).
- Checked in a browser, light and dark, as Admin and User, with sample data and stand-in AI answers.
