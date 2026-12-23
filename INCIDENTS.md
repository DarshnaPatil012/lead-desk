# Incident 1: Late-Night Leads Missing from Daily Summary

## Problem
Leads received late at night were missing from the next morning's daily email summary.

## Investigation
- Checked `server/lib/digest.js` to understand how the daily summary date range is calculated.
- Found that database timestamps are stored in UTC.
- The start boundary was created without an explicit timezone.
- This caused the server to interpret midnight using its local timezone, which could differ between development and production.

## Root Cause
The start of the digest window depended on the server's local timezone instead of India Standard Time (IST).

## Fix
Updated the start boundary in `server/lib/digest.js` to explicitly use the IST offset (`+05:30`).

## Regression Test
Added `test/digest.test.js` to verify that the digest window uses correct IST boundaries when the server timezone is UTC.

## Verification
- Regression test: PASS
- Complete test suite: 5 passed, 0 failed.