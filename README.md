# Finance Backend

A clean, role-based finance data management API built with **Node.js**, **Express**, and **SQLite** (via `better-sqlite3`).

## Stack

| Concern        | Choice                          | Reason                                              |
|----------------|---------------------------------|-----------------------------------------------------|
| Runtime        | Node.js                         | Fast I/O, widely familiar                           |
| Framework      | Express 4                       | Minimal, unopinionated, well-documented             |
| Database       | SQLite via `better-sqlite3`     | Zero-config, file-based, synchronous API is clean   |
| Auth           | JWT (jsonwebtoken + bcryptjs)   | Stateless, no session store needed                  |
| Validation     | express-validator               | Declarative, composable rules per route             |

---

## Project Structure

```
finance-backend/
├── server.js               # Entry point
├── src/
│   ├── app.js              # Express app setup, route mounting
│   ├── database.js         # SQLite connection + schema init + seed users
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── recordController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.js         # authenticate(), authorize(), generateToken()
│   │   └── errorHandler.js # validate(), errorHandler(), notFound()
│   └── routes/
│       ├── auth.js
│       ├── dashboard.js
│       ├── records.js
│       └── users.js
└── scripts/
    ├── seed.js             # Populate 100 sample financial records
    └── test.js             # Self-contained integration tests (no test framework)
```

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the server (auto-creates finance.db on first run)
npm start

# 3. (Optional) seed sample data
npm run seed

# 4. Run integration tests
npm test
```

Server runs at `http://localhost:3000`.

---

## Seeded Accounts

Three accounts are created automatically on first run:

| Email                   | Password     | Role     |
|-------------------------|--------------|----------|
| admin@finance.dev       | admin123     | admin    |
| analyst@finance.dev     | analyst123   | analyst  |
| viewer@finance.dev      | viewer123    | viewer   |

---

## Role Permissions

| Action                          | viewer | analyst | admin |
|---------------------------------|:------:|:-------:|:-----:|
| Login                           | ✓      | ✓       | ✓     |
| List / read records             | ✓      | ✓       | ✓     |
| Create / update records         | ✗      | ✓       | ✓     |
| Delete records (soft)           | ✗      | ✗       | ✓     |
| View dashboard & analytics      | ✗      | ✓       | ✓     |
| List all users                  | ✗      | ✗       | ✓     |
| Create users (via /auth/register)| ✗     | ✗       | ✓     |
| Update any user's role/status   | ✗      | ✗       | ✓     |
| Delete users                    | ✗      | ✗       | ✓     |

Any authenticated user can view and update their own profile (except role/status changes).

---

## API Reference

All protected routes require:
```
Authorization: Bearer <token>
```

### Auth

#### `POST /auth/login`
```json
{ "email": "admin@finance.dev", "password": "admin123" }
```
Response: `{ "token": "...", "user": { "id", "name", "email", "role" } }`

#### `POST /auth/register` *(admin only)*
```json
{ "name": "Jane", "email": "jane@co.com", "password": "secret", "role": "analyst" }
```

---

### Records

#### `GET /records`
Query params: `type`, `category`, `date_from` (YYYY-MM-DD), `date_to`, `page`, `limit`

#### `GET /records/:id`

#### `POST /records` *(analyst, admin)*
```json
{
  "amount": 1500.00,
  "type": "income",
  "category": "Salary",
  "date": "2024-06-01",
  "notes": "June salary"
}
```

#### `PATCH /records/:id` *(analyst, admin)*
Send only the fields to change.

#### `DELETE /records/:id` *(admin only)*
Soft-delete — sets `deleted_at`, record is excluded from all queries.

---

### Dashboard *(analyst, admin)*

#### `GET /dashboard/summary`
```json
{
  "total_income": 42000.00,
  "total_expenses": 18500.00,
  "net_balance": 23500.00,
  "record_count": 98
}
```

#### `GET /dashboard/by-category?type=expense`
Returns per-category totals and counts.

#### `GET /dashboard/trends?period=monthly&months=6`
`period`: `monthly` (default) or `weekly`  
`months`: look-back window, 1–24 (default 6)

#### `GET /dashboard/recent?limit=10`
Most recent records with creator name. `limit` max 50.

---

### Users *(admin only except self-update)*

#### `GET /users?role=analyst&status=active&page=1&limit=20`
#### `GET /users/:id`
#### `PATCH /users/:id`
#### `DELETE /users/:id`

---

## Design Decisions & Assumptions

### Soft Deletes
Financial records are soft-deleted (a `deleted_at` timestamp is set). Hard-deleting financial history is generally undesirable for auditing purposes. Users are hard-deleted since there's no audit requirement specified.

### Synchronous SQLite
`better-sqlite3` uses a synchronous API which, contrary to what you might expect, is performant for a single-process Node app because it avoids event-loop overhead. For a high-concurrency production service you'd switch to PostgreSQL with an async driver.

### Analyst can create/update but not delete
Analysts are treated as data entry operators — they can add and correct records, but deletion is an admin-level irreversible action. This is a deliberate separation of concerns.

### Viewer cannot access Dashboard
The dashboard exposes aggregated financial intelligence (trends, category breakdowns). This is analyst-level insight, not raw read access — so viewers are excluded.

### JWT expiry
Tokens expire in 8 hours, a reasonable working-day window. In production you'd add refresh tokens.

### No rate limiting
Not implemented to keep scope clean. In production, `express-rate-limit` would be added as a middleware before routes.

### Pagination defaults
Default page size is 20 records, max 100 per request. This is enforced at the validation layer.

---

## Error Response Shape

All errors follow a consistent shape:

```json
{ "error": "Human-readable message" }
```

Validation errors include field-level detail:

```json
{
  "error": "Validation failed",
  "details": [
    { "field": "amount", "message": "Amount must be > 0" }
  ]
}
```

---

## Running Tests

```bash
npm test
```

The test script (`scripts/test.js`) requires no additional packages — it uses Node's built-in `http` module. It spins up the app in-process, exercises every major route, and verifies access control, happy paths, and error cases (37 assertions total).

Sample output:
```
[ Auth ]
  ✓ Admin login returns 200
  ✓ Admin login returns token
  ✓ Analyst login returns 200
  ✓ Viewer login returns 200
  ✓ Bad credentials return 401
  ✓ Invalid email format returns 422

[ Records — create ]
  ✓ Admin can create record (201)
  ...

Results: 37 passed, 0 failed
All tests passed ✓
```
# Finance-Backend
