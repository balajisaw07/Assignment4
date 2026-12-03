# Student & Department Management System

A student administration system implemented as two independent Django projects:

- [`StudentManagementProject/`](./StudentManagementProject/) is the Django REST Framework API. It owns the Department and Student models, migrations, and MySQL connection.
- [`StudentManagementClient/`](./StudentManagementClient/) is the separate Django page server. It has HTML templates, external CSS, and browser Fetch API integration. It has no application models and uses Django's dummy database backend.

All application data is loaded from and saved through the backend API. The client never connects to MySQL. The browser uses Fetch for GET, POST, PUT, PATCH, and DELETE requests.

## Requirements

- Python 3.12+
- MySQL 8+
- Two terminals to run the backend and client

## 1. Configure the backend database

Create a database and restricted local application account, replacing the placeholder with your own private password:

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

If you already have the database or account configured, keep using it. Never commit `.env` files or passwords.

## 2. Install and run the backend

From the repository root:

```bash
cd StudentManagementProject
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
```

Set private values in `StudentManagementProject/.env`:

```dotenv
DJANGO_SECRET_KEY=replace-with-a-private-random-secret
DJANGO_DEBUG=True
DB_NAME=student_management_db
DB_USER=student_management_app
DB_PASSWORD=replace-with-your-private-password
DB_HOST=127.0.0.1
DB_PORT=3306
CLIENT_ORIGIN=http://127.0.0.1:8001
```

Then migrate and run the API:

```bash
python manage.py migrate
python manage.py check
python manage.py runserver 127.0.0.1:8000
```

The API base URL is `http://127.0.0.1:8000/api/`. No sample-data seeding command runs during setup; add records through the client or API.

## 3. Install and run the client

In a second terminal from the repository root:

```bash
cd StudentManagementClient
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
```

The default client configuration is:

```dotenv
DJANGO_SECRET_KEY=replace-with-a-private-random-secret
DJANGO_DEBUG=True
API_BASE_URL=http://127.0.0.1:8000/api
```

Run the page server:

```bash
python manage.py check
python manage.py runserver 127.0.0.1:8001
```

Open [http://127.0.0.1:8001/](http://127.0.0.1:8001/). Set `API_BASE_URL` in the client's `.env` if the backend address changes. Set the backend `CLIENT_ORIGIN` to the exact client origin to allow browser CORS requests.

## Features and API

- Department CRUD, name/code search, active/inactive filter, student counts, and protection from deleting departments with assigned students.
- Student registration, profile, edit, partial update, delete, name/roll search, department/status filters, and transfer to an active department.
- Backend field validation for required fields, unique names/codes/emails/roll numbers, email and ten-digit phone formats, date/age rules, percentages from 0 to 100, status choices, and active department eligibility.
- Live dashboard totals and department-wise counts loaded from the API.
- Responsive layouts, accessible labels and keyboard focus, loading/empty/error/success states, field-level API errors, and distinct Active/Inactive/Graduated badges.

| Method | Route | Purpose |
|---|---|---|
| GET, POST | `/api/departments/` | List or create departments |
| GET, PUT, PATCH, DELETE | `/api/departments/{id}/` | Retrieve, update, partially update, or delete |
| GET | `/api/departments/?search=...&is_active=true` | Search by name/code and filter active departments |
| GET | `/api/departments/{id}/students/` | List students assigned to a department |
| GET, POST | `/api/students/` | List or create students |
| GET, PUT, PATCH, DELETE | `/api/students/{id}/` | Retrieve, update, partially update, or delete |
| GET | `/api/students/?search=...&department={id}&status=Active` | Search and filter students |
| GET | `/api/dashboard/summary/` | Live dashboard counts |

## Testing and evidence

- Import [`postman/StudentManagement.postman_collection.json`](./postman/StudentManagement.postman_collection.json) into Postman and run requests in order. It covers successful CRUD, filters, duplicate and inactive-department failures, and protected deletion.
- Run `python manage.py check` in each project; in the backend run `python manage.py makemigrations --check --dry-run` to verify model/migration consistency.
- Browser-tested client workflows include dashboard and directory loading, field-level duplicate validation, department POST/PUT/DELETE, and student POST/PATCH/DELETE. The client origin's CORS header was verified against the live API.
- High-resolution (3200 px wide, 2× scale) database-backed screenshots are in [`screenshots/`](./screenshots/):

| Screen | Screenshot |
|---|---|
| Dashboard | [dashboard.png](./screenshots/dashboard.png) |
| Department list | [departments.png](./screenshots/departments.png) |
| Student list | [students.png](./screenshots/students.png) |
| Add department | [add-department.png](./screenshots/add-department.png) |
| Register student | [register-student.png](./screenshots/register-student.png) |

## Submission layout

```text
StudentManagementProject/     # Backend Django project, models, migrations, MySQL API
StudentManagementClient/      # Independent client Django project, templates, CSS, Fetch JS
postman/                      # API collection with positive and negative examples
screenshots/                  # Dashboard and management-screen evidence
README.md                     # Combined setup and submission guide
```

Each Django project also has its own `README.md`, dependency file, settings, URLs, and `manage.py`.
