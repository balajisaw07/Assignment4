from django.utils import timezone
from rest_framework import serializers

from .models import Department


class DepartmentSerializer(serializers.ModelSerializer):
    student_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Department
        fields = [
            "id",
            "department_name",
            "department_code",
            "description",
            "hod_name",
            "email",
            "contact_number",
            "established_date",
            "is_active",
            "student_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "student_count"]

    def validate_department_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("This field may not be blank.")
        return value

    def validate_department_code(self, value):
        value = value.strip().upper()
        if not value:
            raise serializers.ValidationError("This field may not be blank.")
        return value

    def validate_hod_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("This field may not be blank.")
        return value

    def validate_established_date(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError("Established date cannot be in the future.")
        return value

    def validate(self, attrs):
        errors = {}
        for field in ("department_name", "department_code"):
            value = attrs.get(field, getattr(self.instance, field, None))
            if value is None:
                continue
            duplicate = Department.objects.filter(**{field: value})
            if self.instance is not None:
                duplicate = duplicate.exclude(pk=self.instance.pk)
            if duplicate.exists():
                errors[field] = "A department with this value already exists."
        if errors:
            raise serializers.ValidationError(errors)
        return attrs
