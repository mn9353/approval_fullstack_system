# API Documentation

Base URL: `http://localhost:3000`

Content type for POST APIs: `application/json`

## Health APIs

### GET `/`
Description: Server health check.

Success response:
```json
"API is running"
```

### GET `/requests`
Description: Requests route health check.

Success response:
```json
"Requests route working"
```

## User APIs

### GET `/users`
Description: Fetch all users.

Success response (sample):
```json
[
  {
    "id": 1,
    "name": "Rajesh Kumar",
    "email": "rajesh@company.com",
    "employee_code": "EMP001",
    "role_id": 1
  }
]
```

### POST `/users/login`
Description: Login with username + password.

Request body:
```json
{
  "username": "rajesh@company.com",
  "password": "123456"
}
```

Notes:
- `username` can be `email`, `employee_code`, or `name`.

Success response (sample):
```json
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": 1,
    "name": "Rajesh Kumar",
    "email": "rajesh@company.com",
    "employee_code": "EMP001",
    "role_id": 1,
    "role_name": "LEADERSHIP",
    "manager_id": null,
    "is_active": 1,
    "created_at": "2026-03-24T15:25:42.000Z",
    "updated_at": "2026-03-24T15:25:42.000Z",
    "department": null
  }
}
```

Error response (sample):
```json
{
  "success": false,
  "message": "Invalid username or password"
}
```

### POST `/users/create`
Description: Create a new user.

Request body:
```json
{
  "name": "John Doe",
  "email": "john@company.com",
  "password": "123456",
  "role_id": 4,
  "department": "DATA"
}
```

Notes:
- `employee_code` is generated automatically in backend (format: `EMP###`).
- `password` is hashed before saving.
- `manager_id` is assigned automatically based on role + department.

Success response (sample):
```json
{
  "success": true,
  "message": "User created successfully",
  "user": {
    "id": 28,
    "name": "John Doe",
    "email": "john@company.com",
    "employee_code": "EMP121",
    "role_id": 4,
    "role_name": "EMPLOYEE",
    "manager_id": 4,
    "is_active": 1,
    "created_at": "2026-03-25T10:00:00.000Z",
    "updated_at": "2026-03-25T10:00:00.000Z",
    "department": "DATA"
  }
}
```

Error response (sample):
```json
{
  "success": false,
  "message": "Email already exists"
}
```

## Request APIs

### POST `/requests/create`
Description: Create a new request.

Request body (LEAVE):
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

Request body (EXPENSE/GENERAL):
```json
{
  "user_id": 9,
  "title": "AWS Certification",
  "description": "Requesting reimbursement",
  "request_type": "EXPENSE"
}
```

Notes:
- Allowed `request_type`: `LEAVE`, `EXPENSE`, `GENERAL`.
- Status is always created as `PENDING`.

Success response (sample):
```json
{
  "success": true,
  "message": "Request created successfully",
  "request": {
    "id": 25,
    "title": "Leave Request",
    "description": "Family function",
    "request_type": "LEAVE",
    "status": "PENDING",
    "requested_by": 8,
    "approved_by": null,
    "manager_comment": null,
    "commented_at": null,
    "created_at": "2026-03-25T10:10:00.000Z",
    "updated_at": "2026-03-25T10:10:00.000Z",
    "leave_from": "2026-04-10",
    "leave_to": "2026-04-12"
  }
}
```

### POST `/requests/review-request`
Description: Approve/disapprove a request.

Request body:
```json
{
  "user_id": 2,
  "request_id": 6,
  "approved": 1,
  "manager_comment": "Approved. Please proceed."
}
```

Notes:
- `approved`: `1` = approve, `0` = disapprove.
- Request must be in `PENDING` status.
- Reviewer cannot review own request.
- Reviewer must be in reporting chain above requester.

Success response (sample):
```json
{
  "success": true,
  "message": "Request approved successfully",
  "request": {
    "id": 6,
    "status": "APPROVED",
    "approved_by": 2,
    "manager_comment": "Approved. Please proceed."
  }
}
```

### GET `/requests/my-requests/:userId`
Description: Get all requests created by this user.

Path params:
- `userId` (number)

Success response (sample):
```json
{
  "success": true,
  "user_id": 8,
  "total_requests": 2,
  "requests": [
    {
      "id": 1,
      "title": "Leave Request",
      "request_type": "LEAVE",
      "status": "PENDING",
      "approver_name": null
    }
  ]
}
```

### POST `/requests/my-requests`
Description: Same as above, but takes `user_id` in request body.

Request body:
```json
{
  "user_id": 8
}
```

Success response (sample):
```json
{
  "success": true,
  "user": {
    "id": 8,
    "name": "Rahul Verma",
    "role_id": 4,
    "is_active": 1
  },
  "total_requests": 2,
  "requests": []
}
```

### GET `/requests/team-requests/:userId?higherHierarchy=true|false`
Description: Get pending requests of reportees for a manager/leadership user.

Path params:
- `userId` (number)

Query params:
- `higherHierarchy` (optional, default `true`)
  - `true`: recursive hierarchy (all lower levels)
  - `false`: direct reportees only

Success response (sample):
```json
{
  "success": true,
  "user": {
    "id": 2,
    "name": "Anita Sharma",
    "role_id": 2
  },
  "higher_hierarchy": true,
  "reportee_ids": [4, 5, 8, 9, 10],
  "total_reportees": 5,
  "total_requests": 3,
  "requests": []
}
```

### POST `/requests/team-requests?higherHierarchy=true|false`
Description: Same as above, but takes `user_id` in request body.

Request body:
```json
{
  "user_id": 2
}
```

## Common Error Format

```json
{
  "success": false,
  "message": "Error message here"
}
```

