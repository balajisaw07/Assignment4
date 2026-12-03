# StudentManagementClient (Browser Client)

Separate Django project for serving the HTML interface. It does not define application models or connect to MySQL. All dashboard, department, and student data operations are sent by the browser to the backend using the Fetch API.

## Setup and run

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py check
python manage.py runserver 127.0.0.1:8001
```

Run the backend API at `http://127.0.0.1:8000/` in parallel. Configure `API_BASE_URL` in this project's `.env` if needed and configure the backend's `CLIENT_ORIGIN` to the client origin (`http://127.0.0.1:8001` by default).

Open [http://127.0.0.1:8001/](http://127.0.0.1:8001/) for the dashboard. Use navigation to manage departments and students. Forms load active departments dynamically, display backend field validation, and support create, full update, partial student update, and delete operations.

## Project boundaries

- Django views render pages only; they do not call the API or contain application data.
- `portal/static/portal/js/app.js` uses Fetch for all browser-to-API requests.
- `API_BASE_URL` is environment-configurable.
- `DATABASES` uses Django's dummy backend. No backend models or MySQL credentials are used here.

For combined setup, MySQL configuration, API routes, test guidance, Postman requests, and screenshots, see the root [README](../README.md).
