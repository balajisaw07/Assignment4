from django.db.models import CharField, Q, Value
from django.db.models.functions import Concat
from rest_framework import viewsets
from rest_framework.exceptions import ValidationError

from .models import Student
from .serializers import StudentSerializer


class StudentViewSet(viewsets.ModelViewSet):
    serializer_class = StudentSerializer

    def get_queryset(self):
        queryset = Student.objects.select_related("department").all()
        search = self.request.query_params.get("search", "").strip()
        department_id = self.request.query_params.get("department")
        status_value = self.request.query_params.get("status")
        if search:
            queryset = queryset.annotate(
                full_name=Concat(
                    "first_name", Value(" "), "last_name", output_field=CharField()
                )
            ).filter(
                Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(roll_number__icontains=search)
                | Q(full_name__icontains=search)
            )
        if department_id:
            if not department_id.isdecimal():
                raise ValidationError({"department": "Use a valid department ID."})
            queryset = queryset.filter(department_id=department_id)
        if status_value:
            if status_value.lower() not in {"active", "inactive", "graduated"}:
                raise ValidationError(
                    {"status": "Use Active, Inactive, or Graduated."}
                )
            queryset = queryset.filter(student_status__iexact=status_value)
        return queryset.order_by("roll_number")
