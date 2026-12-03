import json
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from django.conf import settings
from django.http import Http404
from django.shortcuts import redirect, render


class APIError(Exception):
    def __init__(self, message, status_code=502, payload=None):
        super().__init__(message)
        self.status_code = status_code
        self.payload = payload


def api_request(path, method="GET", data=None):
    url = f"{settings.API_BASE_URL}/{path.lstrip('/')}"
    body = json.dumps(data).encode("utf-8") if data is not None else None
    request = Request(
        url,
        data=body,
        method=method,
        headers={
            "Accept": "application/json",
            **({"Content-Type": "application/json"} if body is not None else {}),
        },
    )
    try:
        with urlopen(request, timeout=8) as response:
            response_body = response.read()
            return json.loads(response_body) if response_body else None
    except HTTPError as error:
        response_body = error.read()
        try:
            payload = json.loads(response_body) if response_body else {}
        except json.JSONDecodeError:
            payload = {}
        raise APIError(
            api_error_message(payload) or f"API request failed ({error.code}).",
            error.code,
            payload,
        ) from error
    except (URLError, TimeoutError) as error:
        raise APIError(
            "The API is unavailable. Check that the backend is running and try again."
        ) from error
    except json.JSONDecodeError as error:
        raise APIError("The API returned an invalid response.") from error


def api_error_message(payload):
    if not isinstance(payload, dict):
        return "The API returned an error."
    detail = payload.get("detail")
    if isinstance(detail, str):
        return detail
    messages = []
    for field, errors in payload.items():
        if isinstance(errors, list):
            errors = " ".join(str(error) for error in errors)
        label = "" if field == "non_field_errors" else f"{field.replace('_', ' ')}: "
        messages.append(f"{label}{errors}")
    return " · ".join(messages)


def field_errors(payload):
    if not isinstance(payload, dict):
        return {}
    return {
        field: " ".join(str(item) for item in value)
        if isinstance(value, list)
        else str(value)
        for field, value in payload.items()
    }


def api_path(path, query=None):
    return f"{path}?{urlencode(query)}" if query else path


def api_failure(request, error):
    response = render(
        request,
        "portal/error.html",
        {"page": "", "error_message": str(error)},
        status=error.status_code if error.status_code >= 400 else 502,
    )
    return response


def dashboard(request):
    try:
        summary = api_request("/dashboard/summary/")
    except APIError as error:
        return api_failure(request, error)
    return render(
        request,
        "portal/dashboard.html",
        {"page": "dashboard", "summary": summary},
    )


def departments(request):
    query = request.GET.get("search", "").strip()
    active_filter = request.GET.get("is_active", "")
    params = {}
    if query:
        params["search"] = query
    if active_filter in {"true", "false"}:
        params["is_active"] = active_filter
    try:
        items = api_request(api_path("/departments/", params))
    except APIError as error:
        return api_failure(request, error)
    return render(
        request,
        "portal/departments.html",
        {
            "page": "departments",
            "departments": items,
            "search": query,
            "active_filter": active_filter,
            "error_message": request.GET.get("error", ""),
        },
    )


def department_form(request, record_id=None):
    editing = record_id is not None
    data = {}
    errors = {}
    global_error = ""
    if editing and request.method == "GET":
        try:
            data = api_request(f"/departments/{record_id}/")
        except APIError as error:
            if error.status_code == 404:
                raise Http404("Department not found.") from error
            return api_failure(request, error)

    if request.method == "POST":
        data = {
            "department_name": request.POST.get("department_name", "").strip(),
            "department_code": request.POST.get("department_code", "").strip(),
            "description": request.POST.get("description", "").strip(),
            "hod_name": request.POST.get("hod_name", "").strip(),
            "email": request.POST.get("email", "").strip(),
            "contact_number": request.POST.get("contact_number", "").strip(),
            "established_date": request.POST.get("established_date", ""),
            "is_active": request.POST.get("is_active") == "on",
        }
        try:
            api_request(
                f"/departments/{record_id}/" if editing else "/departments/",
                "PUT" if editing else "POST",
                data,
            )
            return redirect("departments")
        except APIError as error:
            if error.status_code == 404:
                raise Http404("Department not found.") from error
            errors = field_errors(error.payload)
            global_error = str(error)

    return render(
        request,
        "portal/department_form.html",
        {
            "page": "departments",
            "record_id": record_id,
            "form": data,
            "errors": errors,
            "global_error": global_error,
            "editing": editing,
        },
    )


def department_detail(request, record_id):
    try:
        department = api_request(f"/departments/{record_id}/")
    except APIError as error:
        if error.status_code == 404:
            raise Http404("Department not found.") from error
        return api_failure(request, error)
    return render(
        request,
        "portal/detail.html",
        {
            "page": "departments",
            "record_id": record_id,
            "record_type": "department",
            "department": department,
        },
    )


def delete_department(request, record_id):
    if request.method == "GET":
        try:
            department = api_request(f"/departments/{record_id}/")
        except APIError as error:
            if error.status_code == 404:
                raise Http404("Department not found.") from error
            return api_failure(request, error)
        return render(
            request,
            "portal/confirm_delete.html",
            {
                "page": "departments",
                "record_type": "department",
                "record": department,
                "record_name": department["department_name"],
                "back_url": f"/departments/{record_id}/",
                "delete_url": f"/departments/{record_id}/delete/",
            },
        )
    if request.method != "POST":
        raise Http404
    try:
        api_request(f"/departments/{record_id}/", "DELETE")
    except APIError as error:
        return redirect(f"/departments/?{urlencode({'error': str(error)})}")
    return redirect("departments")


def students(request):
    params = {}
    search = request.GET.get("search", "").strip()
    department_id = request.GET.get("department", "")
    status_filter = request.GET.get("status", "")
    if search:
        params["search"] = search
    if department_id.isdecimal():
        params["department"] = department_id
    if status_filter in {"Active", "Inactive", "Graduated"}:
        params["status"] = status_filter
    try:
        items = api_request(api_path("/students/", params))
        department_items = api_request("/departments/")
    except APIError as error:
        return api_failure(request, error)
    return render(
        request,
        "portal/students.html",
        {
            "page": "students",
            "students": items,
            "departments": department_items,
            "search": search,
            "department_filter": department_id,
            "status_filter": status_filter,
            "error_message": request.GET.get("error", ""),
        },
    )


def student_form(request, record_id=None):
    editing = record_id is not None
    data = {}
    errors = {}
    global_error = ""
    existing_student = None
    current_department_inactive = False
    try:
        active_departments = api_request("/departments/?is_active=true")
        if editing and request.method == "GET":
            existing_student = api_request(f"/students/{record_id}/")
            data = existing_student
        elif editing and request.method == "POST":
            existing_student = api_request(f"/students/{record_id}/")
    except APIError as error:
        if error.status_code == 404:
            raise Http404("Student not found.") from error
        return api_failure(request, error)

    departments_for_form = list(active_departments)
    current_department_id = (
        str(data.get("department", "")) if data else request.POST.get("department", "")
    )
    if existing_student and not any(
        str(department["id"]) == str(existing_student["department"])
        for department in departments_for_form
    ):
        departments_for_form.append(
            {
                "id": existing_student["department"],
                "department_name": f"{existing_student['department_name']} (inactive · current)",
            }
        )
        current_department_inactive = True

    if request.method == "POST":
        data = {
            "roll_number": request.POST.get("roll_number", "").strip(),
            "first_name": request.POST.get("first_name", "").strip(),
            "last_name": request.POST.get("last_name", "").strip(),
            "email": request.POST.get("email", "").strip(),
            "phone_number": request.POST.get("phone_number", "").strip(),
            "date_of_birth": request.POST.get("date_of_birth", ""),
            "gender": request.POST.get("gender", ""),
            "address": request.POST.get("address", "").strip(),
            "admission_date": request.POST.get("admission_date", ""),
            "course_name": request.POST.get("course_name", "").strip(),
            "percentage": request.POST.get("percentage", ""),
            "student_status": request.POST.get("student_status", "Active"),
            "department": current_department_id,
        }
        try:
            api_request(
                f"/students/{record_id}/" if editing else "/students/",
                "PUT" if editing else "POST",
                data,
            )
            return redirect("students")
        except APIError as error:
            errors = field_errors(error.payload)
            global_error = str(error)

    return render(
        request,
        "portal/student_form.html",
        {
            "page": "students",
            "record_id": record_id,
            "form": data,
            "errors": errors,
            "global_error": global_error,
            "editing": editing,
            "departments": departments_for_form,
            "selected_department": current_department_id,
            "has_active_departments": bool(active_departments),
            "current_department_inactive": current_department_inactive,
        },
    )


def student_detail(request, record_id):
    try:
        student = api_request(f"/students/{record_id}/")
    except APIError as error:
        if error.status_code == 404:
            raise Http404("Student not found.") from error
        return api_failure(request, error)
    return render(
        request,
        "portal/detail.html",
        {
            "page": "students",
            "record_id": record_id,
            "record_type": "student",
            "student": student,
        },
    )


def delete_student(request, record_id):
    if request.method == "GET":
        try:
            student = api_request(f"/students/{record_id}/")
        except APIError as error:
            if error.status_code == 404:
                raise Http404("Student not found.") from error
            return api_failure(request, error)
        full_name = f"{student['first_name']} {student['last_name']}"
        return render(
            request,
            "portal/confirm_delete.html",
            {
                "page": "students",
                "record_type": "student",
                "record": student,
                "record_name": full_name,
                "back_url": f"/students/{record_id}/",
                "delete_url": f"/students/{record_id}/delete/",
            },
        )
    if request.method != "POST":
        raise Http404
    try:
        api_request(f"/students/{record_id}/", "DELETE")
    except APIError as error:
        return redirect(f"/students/?{urlencode({'error': str(error)})}")
    return redirect("students")
