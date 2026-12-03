from django.db.models import Count, Q
from django.db.models.deletion import ProtectedError
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from students.models import Student
from .models import Department
from .serializers import DepartmentSerializer


class DepartmentViewSet(viewsets.ModelViewSet):
    serializer_class = DepartmentSerializer

    def get_queryset(self):
        queryset = Department.objects.annotate(student_count=Count("students"))
        active = self.request.query_params.get("is_active")
        if active is not None:
            if active.lower() not in {"true", "false"}:
                raise ValidationError({"is_active": "Use true or false."})
            queryset = queryset.filter(is_active=active.lower() == "true")
        search = self.request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(department_name__icontains=search)
                | Q(department_code__icontains=search)
            )
        return queryset.order_by("department_name")

    def destroy(self, request, *args, **kwargs):
        department = self.get_object()
        if Student.objects.filter(department=department).exists():
            raise ValidationError(
                {"detail": "This department cannot be deleted while students are assigned to it."}
            )
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError as error:
            raise ValidationError(
                {"detail": "This department cannot be deleted while students are assigned to it."}
            ) from error

    @action(detail=True, methods=["get"])
    def students(self, request, pk=None):
        department = self.get_object()
        from students.serializers import StudentSerializer

        return Response(
            StudentSerializer(
                department.students.select_related("department").all(), many=True
            ).data
        )
