# Approval System Backend

Node.js + Express + MySQL backend for a role-based approval workflow.

## Tech Stack

- Node.js
- Express
- MySQL (`mysql2`)
- `dotenv` for environment variables

## Project Structure

```text
backend/
  controllers/
  services/
  repositories/
  routes/
  utils/
  lib/
  db.js
  server.js
```

- `routes`: endpoint mapping
- `controllers`: HTTP request/response handling
- `services`: business logic and validation
- `repositories`: SQL queries/data access

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example`:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password_here
DB_NAME=approval_system
DB_PORT=3306
```

3. Run server:

```bash
npm start
```

Server runs on `http://localhost:3000`.

## Authentication

Passwords are stored using `scrypt` hash format:

```text
scrypt$<salt>$<hash>
```

Login supports `email`, `employee_code`, or `name` as username.

## APIs

Base URL: `http://localhost:3000`

Detailed API contract (with request/response samples):
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)

### Health

- `GET /`
- `GET /requests`

### Users

#### 1) Get all users
- `GET /users`

#### 2) Login
- `POST /users/login`

Payload:

```json
{
  "username": "rajesh@company.com",
  "password": "123456"
}
```

#### 3) Create user
- `POST /users/create`

Payload:

```json
{
  "name": "John Doe",
  "email": "john@company.com",
  "password": "123456",
  "role_id": 4,
  "department": "DATA"
}
```

Behavior:
- `employee_code` is generated in backend (`EMP###`) and kept unique.
- `password` is hashed before insert.
- `manager_id` is auto-assigned based on role + department hierarchy.

### Requests

#### 1) Team pending requests
- `GET /requests/team-requests/:userId?higherHierarchy=true|false`
- `POST /requests/team-requests?higherHierarchy=true|false`

POST payload:

```json
{
  "user_id": 2
}
```

Notes:
- Returns only `PENDING` requests.
- `higherHierarchy=true` (default): recursive hierarchy.
- `higherHierarchy=false`: direct reportees only.

#### 2) My requests
- `GET /requests/my-requests/:userId`
- `POST /requests/my-requests`

POST payload:

```json
{
  "user_id": 8
}
```

#### 3) Create request
- `POST /requests/create`

Payload example (LEAVE):

```json
{
  "user_id": 8,
  "title": "Leave Request",
  "description": "Family function",
  "request_type": "LEAVE",
  "leave_from": "2026-04-10",
  "leave_to": "2026-04-12"
}
```

Payload example (EXPENSE/GENERAL):

```json
{
  "user_id": 9,
  "title": "AWS Certification",
  "description": "Requesting reimbursement",
  "request_type": "EXPENSE"
}
```

Rules:
- Allowed `request_type`: `LEAVE`, `EXPENSE`, `GENERAL`
- `LEAVE` requires valid `leave_from` and `leave_to`
- New request is always created with status `PENDING`

#### 4) Review request (approve/disapprove)
- `POST /requests/review-request`

Payload:

```json
{
  "user_id": 2,
  "request_id": 6,
  "approved": 1,
  "manager_comment": "Approved. Please proceed."
}
```

Rules:
- `approved`: `1` for approve, `0` for disapprove
- Reviewer cannot review their own request
- Reviewer must be in reporting chain above requester
- Request can only be reviewed if current status is `PENDING`

## Validation & Security Notes

- Parameterized queries (`?`) are used for SQL safety.
- Passwords are hashed (`scrypt`) before storage.
- Existing plain-text passwords (if any) are upgraded on successful login.
- `.env` is ignored by git; do not commit secrets.

## License

ISC
