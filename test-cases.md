# Test Cases — FieldOps Device Health &amp; Complaint Tracker

Manual test cases for the Sarathi Labs assignment (Option 1).
Environment: open `index.html` in a modern desktop or mobile browser.

| ID | Test Case | Steps | Expected Result | Priority |
|----|-----------|-------|-----------------|----------|
| TC-01 | Dashboard summary loads | Open `index.html`. | Summary shows Total = 6, Online = 4, Offline = 2, Open Complaints = count of unresolved complaints (0 on a fresh browser). | High |
| TC-02 | All machines render | Observe Section 1 on load. | 6 machine cards appear, each with name, ID, location, status badge, temperature, battery meter, and last sync. | High |
| TC-03 | Filter: Online | Click the **Online** machine filter. | Only machines with status Online are shown; the count note updates (e.g. "4 of 6 shown"); the chip becomes active. | High |
| TC-04 | Filter: Needs Attention | Click the **Needs Attention** filter. | Only machines flagged for attention are shown, each with an amber border and attention note. | Medium |
| TC-05 | Search by ID/name/location | Type `pune` (or `M001`) in the search box. | List filters live as you type; matching machine(s) shown; clearing the box restores all. | High |
| TC-06 | Search — no match | Type `xyz123` in the search box. | Grid empties and the message "No machines found for your search." appears. | Medium |
| TC-07 | Add a valid complaint | Select a machine, issue type, priority, type a description (≥5 chars), click **Add Complaint**. | Complaint appears at the top of the list, success message shows, summary "Open Complaints" increments, form resets to Status = Open. | High |
| TC-08 | Form validation — empty submit | Click **Add Complaint** with empty fields. | Submission is blocked; each required field shows a friendly inline error message; no complaint is added. | High |
| TC-09 | Prevent duplicate rapid submit | Submit a valid complaint, then immediately click **Add Complaint** again. | The button is briefly disabled (~0.9s); only one complaint is created. | Medium |
| TC-10 | Filter complaints by status | Add complaints with different statuses, then click **Open**, **In Progress**, **Resolved** filters. | Only complaints with the chosen status are shown; chip becomes active; "All" restores the full list. | High |
| TC-11 | Mark complaint as resolved | Click **Mark Resolved** on an open complaint. | Status changes to Resolved, card dims with a ✓ flag, the Resolve button is replaced, and Open Complaints count decreases. | High |
| TC-12 | Local Storage persistence | Add one or more complaints, then refresh the page (F5). | All complaints remain after reload, with the same status and details. | High |
| TC-13 | Empty complaint state | On a fresh browser (no complaints) view the complaint list. | "No complaints found. Log one using the form." is displayed. | Low |
| TC-14 | Responsive layout | Resize the window / open on mobile (~390px wide). | Layout collapses to a single column, summary cards go 2-up, form stacks above the list, nothing overflows horizontally. | Medium |
| TC-15 | XSS safety in description | Add a complaint with description `<img src=x onerror=alert(1)>`. | The text is displayed literally as characters; no script/alert executes. | High |

## Notes
- Tests TC-07 through TC-13 depend on Local Storage being enabled in the browser.
- To reset state between runs, clear the Local Storage key `fieldops.complaints.v1`.
