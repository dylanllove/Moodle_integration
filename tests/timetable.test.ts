import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { isolatedDataDir, REPO } from "./helpers.js";

/**
 * Locks in what a timetable import produces from a known .ics, so a node-ical
 * upgrade can't quietly move a class. The same assertions run with the process
 * in UTC and in NZ time: the import must not depend on the machine's timezone.
 *
 * node-ical 0.20.1 passed the UTC run but, in NZ time, put the weekly class 13
 * hours late and ignored its EXDATE. The expected values are the correct NZ
 * wall-clock times, which is what 0.20.1 gave under UTC.
 */

isolatedDataDir();
const { getDb, setSetting } = await import("@uni/db");
const { syncTimetable } = await import("@uni/lms");

interface Row {
  id: string;
  title: string;
  kind: string;
  start_at: string;
  end_at: string;
  location: string | null;
  notes: string | null;
}

async function importFixtureIn(tz: string) {
  const before = process.env.TZ;
  process.env.TZ = tz;
  setSetting("timetable_url", join(REPO, "tests", "fixtures", "timetable-sample.ics"));
  mock.timers.enable({ apis: ["Date"], now: new Date("2026-03-05T00:00:00Z") });
  try {
    const result = await syncTimetable();
    const rows = getDb()
      .prepare(
        "SELECT id, title, kind, start_at, end_at, location, notes FROM events WHERE source = 'timetable' ORDER BY start_at",
      )
      .all() as unknown as Row[];
    return { result, rows };
  } finally {
    mock.timers.reset();
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
}

function assertTimetable({ result, rows }: Awaited<ReturnType<typeof importFixtureIn>>) {
  // Single event: 2pm NZDT on 10 March.
  const single = rows.filter((r) => r.title === "Intro to Testing (Lecture A)");
  assert.equal(single.length, 1);
  assert.deepEqual(
    { ...single[0], id: undefined },
    {
      id: undefined,
      title: "Intro to Testing (Lecture A)",
      kind: "class",
      start_at: "2026-03-10T01:00:00.000Z",
      end_at: "2026-03-10T02:00:00.000Z",
      location: "Room 101",
      notes: "Lecture · Dr Example (C)",
    },
  );

  // Weekly tutorial at 9am NZ time: the EXDATE week (16 March) is skipped and
  // the UTC time shifts by an hour when NZ leaves daylight saving on 5 April.
  const weekly = rows.filter((r) => r.title === "Fake Studies 101 (Tutorial B)");
  assert.deepEqual(
    weekly.map((r) => r.start_at),
    [
      "2026-03-01T20:00:00.000Z",
      "2026-03-08T20:00:00.000Z",
      "2026-03-22T20:00:00.000Z",
      "2026-03-29T20:00:00.000Z",
      "2026-04-05T21:00:00.000Z",
      "2026-04-12T21:00:00.000Z",
      "2026-04-19T21:00:00.000Z",
    ],
  );
  assert.ok(!weekly.some((r) => r.start_at.startsWith("2026-03-15T20:00")));
  for (const r of weekly) {
    assert.equal(Date.parse(r.end_at) - Date.parse(r.start_at), 60 * 60_000);
    assert.equal(r.kind, "class");
    assert.equal(r.location, "Room 202");
    assert.equal(r.notes, null);
  }

  assert.equal(result.classes, 8);
  assert.equal(rows.length, 8);

  // Ids are stable and unique.
  for (const r of rows) assert.match(r.id, /^tt:[0-9a-f]{12}:\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length);

  // Out-of-window event and the VTODO produce nothing.
  assert.ok(!rows.some((r) => r.title.startsWith("Old Course")));
  assert.ok(!rows.some((r) => r.title.startsWith("Pretend Assignment")));
}

for (const tz of ["UTC", "Pacific/Auckland"]) {
  test(`timetable import from a synthetic .ics gives correct NZ class times (TZ=${tz})`, async () => {
    assertTimetable(await importFixtureIn(tz));
  });
}
