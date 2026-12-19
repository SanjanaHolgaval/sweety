# Sweety – Blood Glucose Tracker

Sweety is a small web app where a diabetes patient records up to 4 blood glucose readings a day and views daily, month-to-date and monthly reports.

Built for the Kenpath Junior Full Stack Developer assignment with **Node.js + Express**, **PostgreSQL** and **React**.

## Features

- Sign up and log in (passwords hashed with bcrypt, sessions with JWT)
- Add, view, edit and delete readings (Morning (fasting), After breakfast, After lunch, After dinner)
- Clear validation messages in the UI for all five rules
- Daily, month-to-date and previous-month reports (highest, lowest, average, count)
- Friendly empty states when there are no readings
- Every user sees only their own data
- Bonus: pagination, a monthly line chart (Recharts), a Docker Compose file for PostgreSQL

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React (Vite), React Router, Tailwind CSS, Axios, Recharts, lucide-react |
| Backend | Node.js, Express 5, `pg`, bcryptjs, jsonwebtoken, Zod |
| Database | PostgreSQL |
| Tests | Jest, Supertest |

## Project structure

```
Sweety/
├── client/                 React app
│   └── src/ (pages, components, context, api, utils)
├── server/
│   ├── src/ (controllers, routes, middleware, validators, utils, db)
│   ├── tests/              unit and API tests
│   └── seed.js             demo user and sample readings
├── docker-compose.yml      PostgreSQL (bonus)
└── README.md
```

## Requirements

- Node.js 18 or higher (developed on v22)
- PostgreSQL 14 or higher (developed on a local install), or Docker
- Git

## Installation

```bash
git clone https://github.com/SanjanaHolgaval/sweety.git
cd sweety

cd server
npm install

cd ../client
npm install
```

## Database setup

You can use either option.

### Option A: local PostgreSQL

Open `psql` as the `postgres` user and run:

```sql
CREATE USER sweety WITH PASSWORD 'sweety_pass';
CREATE DATABASE sweety OWNER sweety;
CREATE DATABASE sweety_test OWNER sweety;
```

`sweety_test` is used only by the automated tests.

### Option B: Docker

```bash
docker compose up -d
docker exec -it sweety-db psql -U sweety -d sweety -c "CREATE DATABASE sweety_test;"
```

> Note: I developed with a local PostgreSQL install, so the Docker file has not been tested on my machine.

### Environment files

Copy the example files. On Windows (PowerShell or cmd) use `copy`; on macOS/Linux/Git Bash use `cp`.

```bash
cd server
cp .env.example .env

cd ../client
cp .env.example .env
```

Then open `server/.env` and set your own `JWT_SECRET`.

`server/.env.example`:

```
PORT=5000
DATABASE_URL=postgres://sweety:sweety_pass@localhost:5432/sweety
TEST_DATABASE_URL=postgres://sweety:sweety_pass@localhost:5432/sweety_test
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

`client/.env.example`:

```
VITE_API_URL=http://localhost:5000/api
```

### Create the tables and demo data

```bash
cd server
npm run db:init     # creates the users and readings tables
npm run seed        # creates the demo user with about 190 sample readings
```

The seed script is safe to run again: it replaces the demo user and their readings.

**Demo login:** `demo@sweety.app` / `Demo@1234`

## Running the app

Use two terminals.

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run dev

# Terminal 2: React app on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173 and log in with the demo account, or create your own.

## Running the tests

```bash
cd server
npm test
```

There are 47 tests in 5 files:

- Unit tests: the reading validator and the date helpers (including the January rollover and leap years)
- API tests: register, login and password hashing; all five validation rules; edit, delete and privacy between users; pagination; the three reports

The tests run against `sweety_test` and empty its tables before each file. They refuse to start if `TEST_DATABASE_URL` is missing, so they can never wipe the real database.

## API overview

All routes except register and login need the header `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, returns a token |
| GET | `/api/auth/me` | Current user |
| GET | `/api/readings?page=1&limit=20&date=YYYY-MM-DD` | List your readings (paginated) |
| POST | `/api/readings` | Add a reading |
| PUT | `/api/readings/:id` | Edit a reading |
| DELETE | `/api/readings/:id` | Delete a reading |
| GET | `/api/reports/daily?date=` | Daily report with the day's readings |
| GET | `/api/reports/month-to-date?date=` | 1st of the month to the selected date |
| GET | `/api/reports/monthly?date=` | The whole previous month |
| GET | `/api/reports/month-series?date=` | Data for the line chart |

## Validation rules

Checked in this order, so the most relevant message appears first:

| # | Rule | Message |
|---|---|---|
| 1 | Value is required | Please enter a glucose value. |
| 2 | Whole number from 40 to 600 | Value must be between 40 and 600 mg/dl. |
| 3 | Date not in the future | Date cannot be in the future. |
| 4 | One reading per slot per day | You already have an After lunch reading for this date. |
| 5 | Maximum 4 readings per day | You can add only 4 readings per day. |

The database also enforces these with a `CHECK` on the value and a `UNIQUE (user_id, reading_date, slot)` constraint, as a second safety net behind the API.

## Screenshots and demo
## Screenshots

![Login](docs/login.png)
![Create account](docs/create-acc.png)
![Readings](docs/readings.png)
![Reports](docs/reports.png)
![Monthly report](docs/month-report.png)
![Monthly chart](docs/chart.png)

### Empty states

![No readings](docs/empty.png)
![No report data](docs/empty-report.png)

### Validation errors

![Value required](docs/validation-required.png)
![Value out of range](docs/validation-range.png)
![Duplicate slot](docs/validation-slot.png)
![Sign-up errors](docs/validation-newuser.png)
![Date picker blocks future dates](docs/date-validation.png)

## Demo video

[Watch the demo video](https://drive.google.com/file/d/1XDp8vVkoM0Tqwox_fdW6Eres0vp7_w2d/view?usp=sharing)

## Notes

### Assumptions

- **Dates are plain `YYYY-MM-DD` text,** not timestamps. This avoids timezone bugs where a date shifts by one day. "Today" and "future" use the local date of the server and the browser.
- **"Monthly" means the whole previous month** of the selected date (selected 15 Dec 2026 gives 1 Nov to 30 Nov). If the selected month is January, it rolls back to December of the previous year.
- **Month-to-date includes every reading** from the 1st of the month up to and including the selected date, not just the selected day.
- **Average is rounded to 1 decimal** by PostgreSQL. With no readings, count is 0 and highest, lowest and average are `null`, and the UI shows an empty state.
- **Rule 5 (maximum 4 per day) can never be reached through the normal API.** There are exactly 4 slots and "one per slot" is checked first, so a day can never hold more than 4 readings. I kept the rule in the code and the database as a safety net, because the assignment lists it.
- **Rule order:** I check "one per slot" before "maximum 4", because the slot message is more specific and more helpful.
- **When editing a reading,** the reading itself is excluded from the duplicate-slot check, so changing only the value does not trigger a false error.
- **Status badges** (Low below 70, Normal 70 to 180, High above 180 mg/dl) are indicative only, are not medical advice, and are not part of the assignment. They are a UI aid, and the thresholds are in one function in `client/src/utils/helpers.js`.
- **I used `bcryptjs`** instead of `bcrypt` because it installs without a compiler on Windows. It produces standard bcrypt hashes.
- **Login errors are generic** ("Incorrect email or password.") so nobody can find out which emails are registered.
- **Passwords** must be at least 8 characters.

### Behaviour worth knowing

- The line chart shows one dot per slot when only one day is in range (for example when the selected date is the 1st), because a line needs two points.
- Logging in as a new user shows empty states everywhere, as expected.

### What I would improve with more time

- Store the JWT in an httpOnly cookie instead of `localStorage`, and add refresh tokens.
- Add rate limiting on login and register to slow down brute-force attempts.
- Add database migrations (for example with `node-pg-migrate`) instead of one `schema.sql` file.
- Add frontend tests with React Testing Library for the reading form.
- Add Redis caching for reports, cleared when a reading changes.
- Add a doctor role that can view reports of assigned patients.
- Let users set their own target glucose ranges, and let them choose their timezone.
- Run the whole app in Docker (API and client) and add CI to run the tests on each push.
- Review the moderate `npm audit` warnings. They come from dev tooling (Jest and nodemon), not from code that runs in production.