from django.shortcuts import render


def dashboard(request):
    return render(request, "portal/dashboard.html", {"page": "dashboard"})


def departments(request):
    return render(request, "portal/departments.html", {"page": "departments"})


def department_form(request, record_id=None):
    return render(
        request,
        "portal/department_form.html",
        {"page": "departments", "client_page": "department-form", "record_id": record_id},
    )


def department_detail(request, record_id):
    return render(
        request,
        "portal/detail.html",
        {
            "page": "departments",
            "client_page": "detail",
            "record_id": record_id,
            "record_type": "department",
        },
    )


def students(request):
    return render(request, "portal/students.html", {"page": "students"})


def student_form(request, record_id=None):
    return render(
        request,
        "portal/student_form.html",
        {"page": "students", "client_page": "student-form", "record_id": record_id},
    )


def student_detail(request, record_id):
    return render(
        request,
        "portal/detail.html",
        {
            "page": "students",
            "client_page": "detail",
            "record_id": record_id,
            "record_type": "student",
        },
    )
