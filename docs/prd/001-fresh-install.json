{
  "version": 1,
  "project": "001 Fresh install: move off the unpublished node-ical 0.20.1",
  "overview": "A clean `npm ci` fails. packages/lms/package.json pins node-ical ^0.20.1 and package-lock.json resolves https://registry.npmjs.org/node-ical/-/node-ical-0.20.1.tgz, which now returns 404 (`npm view node-ical@0.20.1` errors; latest published is 0.27.7). Existing checkouts only work because their node_modules predate the removal. node-ical is imported in two places: packages/lms/src/timetable.ts (syncTimetable: local .ics or URL via ical.sync.parseICS / ical.async.fromURL, expands RRULE with rrule.between, applies EXDATE) and packages/lms/src/ical.ts (syncIcal: ical.async.fromURL for the LMS deadline feed). The fix is to depend on a published node-ical version so a fresh install works, with timetable import producing exactly the same events as on 0.20.1. A regression test locks in the 0.20.1 behaviour before the upgrade.",
  "goals": [
    "`rm -rf node_modules && npm ci` succeeds from a clean checkout with no 404.",
    "packages/lms depends on a published node-ical version (0.27.7 unless it changes behaviour that cannot be absorbed in timetable.ts / ical.ts).",
    "A new test parses a synthetic .ics fixture (single event, weekly recurring event with EXDATE, Pacific/Auckland timezone across a DST change) and asserts the exact events 0.20.1 produced.",
    "npm test, npm run typecheck and npm run build are all green."
  ],
  "nonGoals": [
    "Upgrading any dependency other than node-ical (playwright, typescript, tsx and so on stay where they are).",
    "Fixing npm deprecation or audit warnings.",
    "Changing timetable or iCal import behaviour, including fixing any DST quirk 0.20.1 had. If one is found, note it in the PR.",
    "Using any real timetable or LMS feed data in fixtures."
  ],
  "successMetrics": [
    "`rm -rf node_modules && npm ci` exits 0.",
    "The new timetable test passes on 0.20.1 (baseline) and on the new version with identical assertions.",
    "`grep node-ical-0.20.1 package-lock.json` returns nothing.",
    "All four AGENTS.md quality gates pass."
  ],
  "openQuestions": [],
  "stack": {
    "framework": "npm workspaces monorepo, TypeScript run with tsx; tests use node:test (`tsx --test tests/*.test.ts`). Node >=23.4 (local is 26).",
    "hosting": "Not applicable: local app, nothing is deployed.",
    "database": "SQLite via node:sqlite in @uni/db. Tests isolate it with isolatedDataDir() from tests/helpers.ts.",
    "auth": "Not applicable."
  },
  "routes": [],
  "uiNotes": [],
  "dataModel": [
    {
      "entity": "events (existing table, unchanged)",
      "fields": [
        "id: 'tt:<sha1(uid) first 12 hex>:<start ISO to the minute>' for timetable rows",
        "title: cleaned SUMMARY, e.g. 'Intro to Testing, LecA' becomes 'Intro to Testing (Lecture A)'",
        "kind: 'class'",
        "source: 'timetable'",
        "start_at / end_at: UTC ISO strings",
        "location: LOCATION or null",
        "notes: DESCRIPTION with newlines replaced by ' · ', or null"
      ]
    }
  ],
  "importFormat": {
    "description": "Synthetic iCalendar fixture at tests/fixtures/timetable-sample.ics. Made-up course names, rooms and staff only. Includes a VTIMEZONE for Pacific/Auckland (NZDT +13 until 5 Apr 2026, NZST +12 after). Suggested contents below; the agent may adjust details but must keep every case.",
    "example": {
      "singleEvent": "UID single-1@example.test; DTSTART;TZID=Pacific/Auckland:20260310T140000; DTEND 150000; SUMMARY 'Intro to Testing, LecA'; LOCATION 'Room 101'; DESCRIPTION 'Lecture\\nDr Example (C)'. Expected start_at 2026-03-10T01:00:00.000Z, end_at 02:00Z, title 'Intro to Testing (Lecture A)', notes 'Lecture · Dr Example (C)'.",
      "recurringWeekly": "UID weekly-1@example.test; DTSTART;TZID=Pacific/Auckland:20260302T090000; DTEND 100000; RRULE FREQ=WEEKLY;COUNT=8; EXDATE;TZID=Pacific/Auckland:20260316T090000; SUMMARY 'Fake Studies 101, TutB'. Correct NZ wall-clock result is 7 rows: 2026-03-01, 03-08, 03-22, 03-29 at 20:00Z (NZDT) and 2026-04-05, 04-12, 04-19 at 21:00Z (NZST). The test asserts whatever 0.20.1 actually returns.",
      "negativeCases": "A VEVENT dated 2025-01-10 (outside the import window, must produce no row) and a VTODO (must be ignored).",
      "fakeNow": "Tests freeze Date at 2026-03-05T00:00:00Z (node:test mock.timers with apis ['Date']) so the import window (now minus 7 days to now plus 16 weeks) is deterministic."
    }
  },
  "rules": [
    "Follow AGENTS.md: branch agent/<short-name>, never commit to or push main, ask before pushing or opening the PR.",
    "Fixtures are synthetic: no real course codes, staff names, rooms or feed URLs.",
    "The test's expected values must be confirmed against node-ical 0.20.1 before the upgrade. 0.20.1 cannot be installed fresh, so run the test with the existing 0.20.1 copy in the main checkout's node_modules (/Users/dylanlove/Projects/Uni-Study-app/node_modules/node-ical) and paste that run's output into the PR.",
    "If 0.20.1 output differs from correct NZ wall-clock times, the test asserts the 0.20.1 output and the PR notes the discrepancy. Do not fix it in this PRD.",
    "Code changes for the upgrade stay inside packages/lms/src/timetable.ts, packages/lms/src/ical.ts, packages/lms/package.json and package-lock.json. Any type or API shim belongs in those two source files.",
    "Regenerate the lockfile with npm (`npm install node-ical@<version> -w @uni/lms`), not by hand. The lockfile diff should be limited to node-ical and its own dependency tree.",
    "Never commit data/, .env files, credentials or lecture audio."
  ],
  "qualityGates": [
    "rm -rf node_modules && npm ci",
    "npm test",
    "npm run typecheck",
    "npm run build"
  ],
  "stories": [
    {
      "id": "US-001",
      "title": "Lock in current timetable import behaviour with a synthetic .ics regression test",
      "status": "open",
      "dependsOn": [],
      "description": "Add tests/fixtures/timetable-sample.ics (see importFormat) and tests/timetable.test.ts. The test calls isolatedDataDir(), sets the timetable_url setting to the fixture's absolute path with setSetting from @uni/db, freezes Date at 2026-03-05T00:00:00Z, runs syncTimetable() from @uni/lms and reads back rows from the events table where source = 'timetable'. Confirm the expected values against node-ical 0.20.1 (see rules) before committing. No production code changes in this story.",
      "acceptanceCriteria": [
        "tests/fixtures/timetable-sample.ics exists, contains only made-up data, and has a single event, a weekly RRULE event with one EXDATE, a VTIMEZONE for Pacific/Auckland, one out-of-window VEVENT and one VTODO.",
        "The test asserts syncTimetable() returns classes equal to the exact row count (8 if 0.20.1 matches the correct wall-clock expectation: 1 single plus 7 weekly).",
        "Single event example: one row with start_at '2026-03-10T01:00:00.000Z', end_at '2026-03-10T02:00:00.000Z', title 'Intro to Testing (Lecture A)', location 'Room 101', notes 'Lecture · Dr Example (C)', kind 'class'.",
        "Recurring event: the test asserts the full ordered list of start_at values, including that the EXDATE occurrence (2026-03-15T20:00Z) is absent and that occurrences after 5 Apr 2026 reflect the NZST offset exactly as 0.20.1 produced them.",
        "Each row id matches /^tt:[0-9a-f]{12}:\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/ and ids are unique.",
        "Negative cases: no row exists for the 2025 VEVENT, and the VTODO produces no row.",
        "Running the test against node-ical 0.20.1 passes, and that output is saved for the PR body.",
        "`npm test` passes with the existing tests unchanged."
      ]
    },
    {
      "id": "US-002",
      "title": "Move @uni/lms to a published node-ical version so npm ci works",
      "status": "open",
      "dependsOn": ["US-001"],
      "description": "Update packages/lms/package.json to ^0.27.7 (or the newest published version that keeps US-001 green) and regenerate package-lock.json with npm. Fix any type or API differences in packages/lms/src/timetable.ts and packages/lms/src/ical.ts (for example the CalendarComponent type, the rrule object shape or EXDATE value types) without changing their output.",
      "acceptanceCriteria": [
        "packages/lms/package.json lists a node-ical version that `npm view node-ical@<version> version` resolves.",
        "`grep -c 'node-ical-0.20.1' package-lock.json` prints 0.",
        "`rm -rf node_modules && npm ci` exits 0 with no 404 (negative check: before this story, the same command fails with E404 on node-ical-0.20.1.tgz).",
        "tests/timetable.test.ts from US-001 passes with no changes to its expected values.",
        "`git diff main -- package-lock.json` only touches node-ical and packages in its dependency tree.",
        "No files outside packages/lms/package.json, packages/lms/src/timetable.ts, packages/lms/src/ical.ts and package-lock.json are changed in this story.",
        "npm test, npm run typecheck and npm run build all pass, and their output is pasted into the PR body."
      ]
    }
  ]
}
