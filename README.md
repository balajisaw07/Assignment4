# Student & Department Management System

A full-stack student administration project with two separate Django applications:

- **StudentManagementProject** — Django REST Framework API, models, validation, migrations, and MySQL database.
- **StudentManagementClient** — Django page server with responsive HTML templates and CSS. Django views communicate with the backend API server-to-server; the browser client uses no JavaScript. It does not define student or department models and does not connect to MySQL.

The browser client gets all application data from the backend API. No database credentials are required by the client.

## Requirements

- Python 3.12 or later (Django 6)
- MySQL 8.0.16 or later
- Two terminal windows for running the backend and client

## 1. Configure MySQL

Create a database and an application account. Use a new private password in place of `CHOOSE_A_PRIVATE_PASSWORD`:

```sql
CREATE DATABASE student_management_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER 'student_management_app'@'localhost'
  IDENTIFIED BY 'CHOOSE_A_PRIVATE_PASSWORD';
GRANT ALL PRIVILEGES ON student_management_db.*
  TO 'student_management_app'@'localhost';

CREATE USER 'student_management_app'@'127.0.0.1'
  IDENTIFIED BY 'CHOOSE_A_PRIVATE_PASSWORD';
GRANT ALL PRIVILEGES ON student_management_db.*
  TO 'student_management_app'@'127.0.0.1';

FLUSH PRIVILEGES;
```

Do not commit passwords or share them publicly. If the database or account already exists, keep using the existing local configuration rather than recreating it.

## 2. Install and configure the backend

From the repository root:

```bash
cd StudentManagementProject
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
```

Edit `StudentManagementProject/.env` and set a unique `DJANGO_SECRET_KEY` and the MySQL credentials you created:

```dotenv
DJANGO_SECRET_KEY=replace-with-a-private-random-secret
DJANGO_DEBUG=True
DB_NAME=student_management_db
DB_USER=student_management_app
DB_PASSWORD=replace-with-your-private-password
DB_HOST=127.0.0.1
DB_PORT=3306
```

The backend loads this ignored local file automatically. Never commit `.env`.

Apply migrations and start the API:

```bash
python manage.py migrate
python manage.py check
python manage.py runserver 127.0.0.1:8000
```

The API is available at `http://127.0.0.1:8000/api/`.

## 3. Install and run the client

Open a second terminal at the repository root:

```bash
cd StudentManagementClient
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Run the page server:

```bash
python manage.py runserver 127.0.0.1:8001
```

Open **http://127.0.0.1:8001/**. Use the sidebar to access the dashboard, department management, and student management. The Django client calls the API at `http://127.0.0.1:8000/api` from the server; set `API_BASE_URL` in the environment if the API runs elsewhere. The backend also allows the `CLIENT_ORIGIN` configured in its `.env` for API access from that local origin.

## Features

- Department create, list, search, view, edit, and protected delete; department student counts and active/inactive states.
- Student registration, list, search, view, edit, delete, department/status filters, and transfer to an active department.
- Backend validation for required fields, unique values, email and phone formats, dates, age, status, percentage, and department eligibility.
- API-powered dashboard totals and department-wise student counts.
- Responsive client layouts, field-level API errors, empty states, and success/failure messages. All form submissions and searches use standard HTML requests; no browser JavaScript is used.
- Postman collection at [`StudentManagementProject/postman_collection.json`](StudentManagementProject/postman_collection.json).
- UI screenshots are included below and in [`screenshots/`](screenshots/).

## Screenshots

Captured from the running client with the current database records:

| Screen | Screenshot |
|---|---|
| Dashboard | [screenshots/dashboard.png](screenshots/dashboard.png) |
| Department list | [screenshots/departments.png](screenshots/departments.png) |
| Student list | [screenshots/students.png](screenshots/students.png) |
| Add department form | [screenshots/add-department.png](screenshots/add-department.png) |
| Register student form | [screenshots/register-student.png](screenshots/register-student.png) |

## Useful API routes

| Method | Route | Purpose |
|---|---|---|
| GET, POST | `/api/departments/` | List or create departments |
| GET, PUT, PATCH, DELETE | `/api/departments/{id}/` | Retrieve, change, or delete a department |
| GET | `/api/departments/?search=...&is_active=true` | Search/filter departments |
| GET | `/api/departments/{id}/students/` | List students in a department |
| GET, POST | `/api/students/` | List or create students |
| GET, PUT, PATCH, DELETE | `/api/students/{id}/` | Retrieve, change, or delete a student |
| GET | `/api/students/?search=...&department={id}&status=Active` | Search/filter students |
| GET | `/api/dashboard/summary/` | Live dashboard counts |

## Testing

1. Keep MySQL and both Django servers running.
2. Visit the client and exercise department and student workflows.
3. Import the Postman collection into Postman to test API requests.
4. Run `python manage.py check` from either project’s activated virtual environment. Run `python manage.py makemigrations --check --dry-run` from the backend to verify migration consistency.

## Troubleshooting

- **MySQL access denied:** Check the backend `.env` user, password, host, port, and database name. Verify the account can connect to `student_management_db`.
- **Client says API is unreachable:** Start the backend on port `8000`; set `API_BASE_URL` in the client process if the backend is listening elsewhere.
- **Active department list is empty:** Create or activate a department before registering or transferring a student.
- **Port already in use:** Stop the existing server or select another port and update the API URL if the backend address changes.

## Repository layout

```text
StudentManagementProject/   # API backend and MySQL-owned data
StudentManagementClient/    # HTML client; no application database
README.md                   # This setup and usage guide
```
