const path = require("node:path");
const fs = require("node:fs");
const vm = require("node:vm");
const { createApp, HttpError } = require("./http.cjs");
const { summarizeLoans } = require("./summary.cjs");
const LOAN_DAYS = 14;
const isoDate = (date) => date.toISOString().slice(0, 10);
const isIsoDate = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  isoDate(new Date(value + "T00:00:00Z")) === value;
// Read the course fixture as data without modifying the browser globals.
const catalog = vm
  .runInNewContext(
    fs.readFileSync(path.join(__dirname, "../public/data/books.js"), "utf8") +
      "; books;",
    Object.create(null),
    { timeout: 1000 },
  )
  .map(({ id, title, genre }) => ({ id, title, genre }));
function buildServer({
  database = path.join(__dirname, "../.data/demo.sqlite"),
} = {}) {
  return createApp({
    workspace: require("./workspace.cjs"),
    root: path.join(__dirname, "../public"),
    database,
    resources: {
      loans: {
        validate(body, ctx) {
          const book = catalog.find((book) => book.id === body.bookId);
          if (!book)
            throw new HttpError(400, "Choose a book from the catalog.");
          if (body.returned !== undefined && typeof body.returned !== "boolean")
            throw new HttpError(400, "Use true or false.");
          if (
            body.returned !== true &&
            ctx
              .rowsFor("loans", ctx.user.id)
              .some(
                (row) =>
                  row.id !== ctx.recordId &&
                  row.bookId === book.id &&
                  !row.returned,
              )
          )
            throw new HttpError(
              409,
              "You already have an active loan for this book.",
            );
          const today = isoDate(new Date());
          const due = new Date();
          due.setUTCDate(due.getUTCDate() + LOAN_DAYS);
          const returned = body.returned === true;
          return {
            bookId: book.id,
            title: book.title,
            genre: book.genre,
            returned,
            borrowedAt: isIsoDate(body.borrowedAt) ? body.borrowedAt : today,
            dueDate: isIsoDate(body.dueDate) ? body.dueDate : isoDate(due),
            returnedAt: returned
              ? isIsoDate(body.returnedAt)
                ? body.returnedAt
                : today
              : null,
          };
        },
      },
    },
    extraRoute: async (req, res, url, context) => {
      const { send } = context;
      if (url.pathname === "/api/reading-summary") {
        if (req.method !== "GET")
          throw new HttpError(405, "Method not allowed.");
        const user = context.requireUser();
        send(
          res,
          200,
          summarizeLoans(
            context.rowsFor("loans", user.id),
            isoDate(new Date()),
          ),
        );
        return true;
      }
      if (url.pathname !== "/api/catalog") return false;
      if (req.method !== "GET") throw new HttpError(405, "Method not allowed.");
      const query = (url.searchParams.get("q") || "").toLowerCase();
      send(
        res,
        200,
        catalog.filter((book) =>
          `${book.title} ${book.genre}`.toLowerCase().includes(query),
        ),
      );
      return true;
    },
  });
}
if (require.main === module) {
  const port = Number(process.env.PORT || 4000);
  // Loopback by default for local use; hosts such as Render set HOST=0.0.0.0.
  const host = process.env.HOST || "127.0.0.1";
  buildServer().listen(port, host, () =>
    console.log(`Local Library listening on ${host}:${port}`),
  );
}
module.exports = { buildServer, catalog };
