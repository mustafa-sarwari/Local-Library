const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { summarizeLoans } = require("./summary.cjs");
const { buildServer, catalog } = require("./index.cjs");

test("summarizeLoans counts active, overdue, due-soon and genres", () => {
  const summary = summarizeLoans(
    [
      { genre: "Fantasy", returned: false, dueDate: "2026-12-01" },
      { genre: "Fantasy", returned: false, dueDate: "2026-12-16" },
      { genre: "History", returned: true, dueDate: "2026-11-01" },
      { genre: "History", returned: false, dueDate: "2027-01-10" },
    ],
    "2026-12-14",
  );
  assert.deepEqual(
    {
      totalBorrowed: summary.totalBorrowed,
      active: summary.active,
      returned: summary.returned,
      overdue: summary.overdue,
      dueSoon: summary.dueSoon,
    },
    { totalBorrowed: 4, active: 3, returned: 1, overdue: 1, dueSoon: 1 },
  );
  assert.deepEqual(summary.favoriteGenres, [
    { genre: "Fantasy", count: 2 },
    { genre: "History", count: 2 },
  ]);
});

test("loans get a 14-day due date and the summary endpoint is account-scoped", async () => {
  const server = buildServer({ database: ":memory:" });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port;
  let cookie = "";
  const call = (route, method = "GET", body) =>
    fetch(url + route, {
      method,
      headers: { "Content-Type": "application/json", Cookie: cookie },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  try {
    assert.equal((await call("/api/reading-summary")).status, 401);
    const signup = await call("/api/auth/register", "POST", {
      name: "Reader",
      email: "reader@example.org",
      password: "correct horse battery staple",
    });
    assert.equal(signup.status, 201);
    cookie = signup.headers.get("set-cookie").split(";")[0];

    const created = await (
      await call("/api/loans", "POST", { bookId: catalog[0].id })
    ).json();
    const expectedDue = new Date();
    expectedDue.setUTCDate(expectedDue.getUTCDate() + 14);
    assert.equal(created.dueDate, expectedDue.toISOString().slice(0, 10));
    assert.equal(created.genre, catalog[0].genre);
    assert.equal(created.returnedAt, null);

    const returned = await (
      await call("/api/loans/" + created.id, "PATCH", { returned: true })
    ).json();
    assert.equal(returned.dueDate, created.dueDate);
    assert.match(returned.returnedAt, /^\d{4}-\d{2}-\d{2}$/);

    const summary = await (await call("/api/reading-summary")).json();
    assert.equal(summary.totalBorrowed, 1);
    assert.equal(summary.active, 0);
    assert.equal(summary.returned, 1);
    assert.equal(summary.overdue, 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
