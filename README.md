# Local Library — catalog browsing and borrowing history

An educational library interface extended with an account-backed borrowing service. Readers can borrow sample catalog books, return them and retain their own history.

**Live demo:** [local-library-s7fs.onrender.com](https://local-library-s7fs.onrender.com) — free-tier hosting, so the first load after inactivity can take up to a minute, and demo data resets when the instance restarts. Create your own account to borrow books.

![Main application interface](docs/screenshots/main.png)

![Saved result of the workflow](docs/screenshots/saved.png)

[Watch the short local demo](docs/demos/walkthrough.mp4) · [Repeat the demo](docs/DEMO.md)

## Main workflow

Find a book → borrow it → return it → refresh and inspect borrowing history.

## Architecture and decisions

HTML/CSS/JavaScript library pages → Node.js 24 HTTP API → SQLite accounts and loans. The catalog comes from the retained sample book fixtures.

- The backend validates book IDs against the sample catalog.
- An account cannot create two active loans for the same book. A returned book can be borrowed again.
- Loans carry a 14-day due date with borrowed/returned timestamps; `GET /api/reading-summary` reports active, overdue and due-soon loans plus favorite genres for the signed-in reader.
- The original statistics pages summarize educational fixtures; the new loans page stores real account-specific borrowing records.

Accounts use salted scrypt password hashes and expiring HttpOnly sessions. The shared account/API foundation is reused across these portfolio applications; the domain behavior above is specific to this project.

## Run locally

Use Node.js 24. From this repository in PowerShell:

```powershell
npm run start:api
```

Open http://localhost:4000. Choose **Sign in · Account**, then **Create an account**. Use a password of 12–128 characters. The first account receives owner access; later accounts receive member access. Saved local data lives in the ignored `.data/` directory.

## Verification

```powershell
npm run test:api
```

The backend suite exercises account security and the application’s domain workflow. See [GitHub Actions](.github/workflows/fullstack.yml) and [backend reference](docs/backend.md). Capture details and their limits are recorded in [the demo guide](docs/DEMO.md).

## Limits

The catalog is sample coursework data. This is not a library circulation system with physical inventory, fines or due-date notifications. The old npm start command serves static coursework pages only.

## Coursework and attribution

The original library pages, sample fixtures and educational exercises are retained. My additions provide the Node/SQLite account and borrowing workflows; the coursework material is not represented as entirely original. Existing source credits remain in place.

Built and maintained by [Mustafa Sarwari](https://github.com/mustafa-sarwari). Existing source credits and licenses are preserved.
