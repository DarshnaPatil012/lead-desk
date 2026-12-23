# Incident 1: Late-Night Leads Missing from Daily Summary

## Problem
Leads received late at night were missing from the next morning's daily email summary.

## Investigation
- Inspected `server/lib/digest.js` to understand how the daily summary date range is calculated.
- Found that database timestamps are stored in UTC.
- The start boundary was created without an explicit timezone.
- This caused the server to interpret midnight using its local timezone.

## Root Cause
The start of the digest window depended on the server's local timezone instead of India Standard Time (IST).

## Fix
Updated the start boundary in `server/lib/digest.js` to explicitly use the IST offset (`+05:30`).

## Regression Test
Added `test/digest.test.js` to verify that the digest window uses correct IST boundaries when the server timezone is UTC.

## Verification
- Regression test: PASS
- Final complete test suite: 10 passed, 0 failed.

---

# Incident 2: Leads Today Counter Resetting on Live Site

## Problem
The dashboard's Leads Today counter displayed zero after the live server restarted or a new server instance started.

## Investigation
- Inspected `src/dashboard.jsx` and found that the dashboard fetches statistics from `/api/stats`.
- Inspected `server/app.js` and found that the counter was stored in a JavaScript variable.
- The counter was incremented when a lead was created but was not persisted.

## Root Cause
The application used an in-memory variable (`leadsToday`) to store the daily lead count. Server restarts and new instances reset this variable to zero.

## Fix
Removed the in-memory counter and updated `/api/stats` to calculate the number of leads directly from the SQLite database.

The query uses IST day boundaries and counts leads from the `created_at` column.

## Regression Test
Added `test/stats.test.js` to verify that the API returns the correct count from the database.

## Verification
- Regression test: PASS
- Final complete test suite: 10 passed, 0 failed.

---

# Incident 3: Slow Leads List with Hundreds of Records

## Problem
The leads list became slow when the database contained hundreds of leads.

## Investigation
- Inspected the `/api/leads` endpoint in `server/app.js`.
- Found that the application fetched leads first, then executed separate database queries for each lead to retrieve its owner name and notes count.

## Root Cause
The endpoint used an N+1 query pattern, resulting in many unnecessary database queries.

## Fix
Replaced the repeated queries with a single SQL query using `LEFT JOIN` operations and `COUNT` aggregation to retrieve leads, owner names, and notes counts together.

## Regression Test
Added `test/leads-performance.test.js`, which inserts 200 leads and verifies the returned data, including owner names and notes counts.

## Verification
- Regression test: PASS
- Final complete test suite: 10 passed, 0 failed.

---

# Incident 4: Sales Manager Can See Accounts Team Leads

## Problem
Sales managers could see leads belonging to the Accounts team.

## Investigation
Inspected the lead access-control logic in `server/lib/access.js`.

## Root Cause
The `leadScope()` function allowed both admins and managers to access all leads without checking the manager's team.

## Fix
Updated the access rules:
- Admins can see all leads.
- Managers can see leads belonging only to their own team.
- Members can see assigned or unassigned leads in their own team.

## Regression Test
Added `test/access.test.js` to verify that a Sales manager cannot see Accounts team leads.

## Verification
- Regression test: PASS
- Final complete test suite: 10 passed, 0 failed.

---

# Incident 5: Existing Notes Appeared Empty After Migration

## Problem
Existing notes appeared empty after the latest database migration.

## Investigation
Inspected the database migration that added the new `content` column to the notes table.

## Root Cause
The migration used `WHERE content IS NOT NULL`, which skipped existing notes because the newly added column initially contained NULL values.

## Fix
Changed the migration condition to:

```sql
UPDATE notes SET content = body WHERE content IS NULL;
```

This copies existing note content into the new column when it is empty.

## Regression Test
Added `test/migrations.test.js` to verify that existing note content is copied correctly during migration.

## Verification
- Regression test: PASS
- Final complete test suite: 10 passed, 0 failed.

---

# Incident 6: Duplicate Lead Submissions and Thank-You Emails

## Problem
Submitting the same enquiry more than once could create duplicate leads and send multiple thank-you emails.

## Investigation
- Inspected the lead creation endpoint in `server/app.js`.
- Found that each POST request inserted a new lead and triggered a thank-you email.
- There was no mechanism to identify and prevent repeated submissions.

## Root Cause
The application did not implement idempotency for lead submissions. Repeated requests with the same submission identifier could create duplicate database records and emails.

## Fix
- Added a `submission_id` column/index protection through migration `004_unique_submission_id.sql`.
- Created a unique partial index to prevent duplicate non-empty submission IDs.
- Updated the lead creation endpoint to use `INSERT OR IGNORE`.
- When a duplicate submission is detected, the endpoint returns the existing lead ID without creating another record.
- The thank-you email is sent only after a new lead is successfully inserted.

## Regression Test
Updated `test/leads.test.js` to submit the same `submission_id` twice and verify that:
- Only one lead is created.
- Only one thank-you email is sent.

## Verification
- Regression test: PASS
- Final complete test suite: 10 passed, 0 failed.

---

# Final Test Verification

Executed the complete test suite using:

```bash
npm test
```

**Final result:**
- Total tests: 10
- Passed: 10
- Failed: 0

All six reported incidents have corresponding fixes and regression tests.