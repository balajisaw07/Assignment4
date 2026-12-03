# StudentManagementProject (Backend API)

Django REST Framework API for the Student & Department Management System. This project owns the Department and Student models, migrations, and MySQL connection. The separate client has no access to this database.

## Setup

From this directory, create and activate a Python 3.12 virtual environment, then install dependencies:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Set `DJANGO_SECRET_KEY`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, and `CLIENT_ORIGIN` in `.env`. Create the database/user first; see the root [README](../README.md) for MySQL SQL. The `.env` is local and ignored by Git.

```bash
python manage.py migrate
python manage.py check
python manage.py runserver 127.0.0.1:8000
```

API root: `http://127.0.0.1:8000/api/`. `CLIENT_ORIGIN` defaults to `http://127.0.0.1:8001` for local browser CORS.

## API endpoints

- `/api/departments/` and `/api/departments/{id}/`: CRUD, search, active filter, student count.
- `/api/departments/{id}/students/`: students linked to a department.
- `/api/students/` and `/api/students/{id}/`: CRUD, name/roll search, department and status filters.
- `/api/dashboard/summary/`: dynamic dashboard totals and department counts.

Serializers validate uniqueness, formats, age/date constraints, percentage range, and active department eligibility. Department deletion is rejected while students remain assigned.

## Verification

```bash
python manage.py check
python manage.py makemigrations --check --dry-run
```

The Postman collection with successful and failure scenarios is at [`../postman/StudentManagement.postman_collection.json`](../postman/StudentManagement.postman_collection.json).
