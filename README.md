# Approval System Assignment

This assignment contains two projects:

- `backend` - Node.js + Express + MySQL APIs
- `frontend/approval_frontend` - Angular UI

## Folder Structure

```text
Assignment/
  backend/
  frontend/
    approval_frontend/
```

## Prerequisites

- Node.js 18+ (recommended)
- npm 9+
- MySQL 8+

## 1) Database Setup

Open MySQL and run the script below (or paste from your SQL file).

```sql
CREATE DATABASE approval_system;
USE approval_system;

CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO roles (name, code) VALUES
('ADMIN', 'ADMIN'),
('LEADERSHIP', 'LEAD'),
('MANAGER', 'MGR'),
('USER', 'USER');

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    employee_code VARCHAR(50) UNIQUE NOT NULL,
    role_id INT NOT NULL,
    manager_id INT,
    department VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id),
    FOREIGN KEY (manager_id) REFERENCES users(id)
);

CREATE TABLE requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    request_type VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    requested_by INT NOT NULL,
    approved_by INT,
    manager_comment TEXT,
    commented_at TIMESTAMP,
    leave_from DATE,
    leave_to DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (requested_by) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
);

INSERT INTO users
(name, email, password_hash, employee_code, role_id, manager_id, department)
VALUES
('Admin User', 'admin@gmail.com',
'scrypt$56876bfac2edeae8da0c278e47a1152f$23799aebd27df58bb8f60b3a9a247c96f038f45e75c67712699eae6eb8d05e8fd922524001760765ca194be324f8df3c421d43f2b424c258897411ee6bc5fd3f',
'TEST001', 1, NULL, NULL),
('Leadership User', 'leadership@gmail.com',
'scrypt$56876bfac2edeae8da0c278e47a1152f$23799aebd27df58bb8f60b3a9a247c96f038f45e75c67712699eae6eb8d05e8fd922524001760765ca194be324f8df3c421d43f2b424c258897411ee6bc5fd3f',
'TEST002', 2, 1, NULL),
('Manager User', 'manager@gmail.com',
'scrypt$56876bfac2edeae8da0c278e47a1152f$23799aebd27df58bb8f60b3a9a247c96f038f45e75c67712699eae6eb8d05e8fd922524001760765ca194be324f8df3c421d43f2b424c258897411ee6bc5fd3f',
'TEST003', 3, 2, 'DATA'),
('Employee User', 'employee@gmail.com',
'scrypt$56876bfac2edeae8da0c278e47a1152f$23799aebd27df58bb8f60b3a9a247c96f038f45e75c67712699eae6eb8d05e8fd922524001760765ca194be324f8df3c421d43f2b424c258897411ee6bc5fd3f',
'TEST004', 4, 3, 'DATA');
```

## 2) Backend Setup (`Assignment/backend`)

1. Install packages:

```bash
cd backend
npm install
```

2. Create `.env` (or copy from `.env.example`) and set DB values:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password_here
DB_NAME=approval_system
DB_PORT=3306
```

3. Start backend:

```bash
npm start
```

Backend base URL: `http://localhost:3000`

## 3) Frontend Setup (`Assignment/frontend/approval_frontend`)

1. Install packages:

```bash
cd frontend/approval_frontend
npm install
```

2. Run frontend:

```bash
npm start
```

Frontend URL: `http://localhost:4200`

## Default Test Credentials

Password for all sample users: `123456`

- `admin@gmail.com`
- `leadership@gmail.com`
- `manager@gmail.com`
- `employee@gmail.com`

## Notes

- Root `.gitignore` applies to both projects.
- Frontend and backend can also keep local `.gitignore` files for project-specific rules.
