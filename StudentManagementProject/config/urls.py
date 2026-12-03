from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework.decorators import api_view
from rest_framework.response import Response

from departments.views import DepartmentViewSet
from students.views import StudentViewSet

router = DefaultRouter()
router.register("departments", DepartmentViewSet, basename="department")
router.register("students", StudentViewSet, basename="student")


@api_view(["GET"])
def dashboard_summary(request):
    from django.db.models import Count
    from departments.models import Department
    from students.models import Student

    department_counts = Department.objects.annotate(
        student_count=Count("students")
    ).order_by("department_name")
    return Response(
        {
            "total_departments": Department.objects.count(),
            "total_students": Student.objects.count(),
            "active_students": Student.objects.filter(student_status="Active").count(),
            "inactive_students": Student.objects.filter(student_status="Inactive").count(),
            "department_counts": [
                {
                    "id": department.id,
                    "name": department.department_name,
                    "code": department.department_code,
                    "student_count": department.student_count,
                    "is_active": department.is_active,
                }
                for department in department_counts
            ],
        }
    )


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(router.urls)),
    path("api/dashboard/summary/", dashboard_summary, name="dashboard-summary"),
]
