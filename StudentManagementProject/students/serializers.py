from django.utils import timezone
from rest_framework import serializers

from .models import Student


class StudentSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(
        source="department.department_name", read_only=True
    )

    class Meta:
        model = Student
        fields = [
            "id",
            "roll_number",
            "first_name",
            "last_name",
            "email",
            "phone_number",
            "date_of_birth",
            "gender",
            "address",
            "admission_date",
            "course_name",
            "percentage",
            "student_status",
            "department",
            "department_name",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "department_name"]

    def validate(self, attrs):
        instance = self.instance
        dob = attrs.get("date_of_birth", getattr(instance, "date_of_birth", None))
        admission_date = attrs.get(
            "admission_date", getattr(instance, "admission_date", None)
        )
        if dob:
            today = timezone.localdate()
            age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
            if dob > today:
                raise serializers.ValidationError(
                    {"date_of_birth": "Date of birth cannot be in the future."}
                )
            if age < 16:
                raise serializers.ValidationError(
                    {"date_of_birth": "Student must be at least 16 years old."}
                )
        if admission_date and admission_date > timezone.localdate():
            raise serializers.ValidationError(
                {"admission_date": "Admission date cannot be in the future."}
            )

        department = attrs.get("department", getattr(instance, "department", None))
        if department is None:
            raise serializers.ValidationError({"department": "This field is required."})
        changing_department = instance is None or department.pk != instance.department_id
        if changing_department and not department.is_active:
            raise serializers.ValidationError(
                {"department": "Select an active department for new admissions or transfers."}
            )
        return attrs

    def validate_first_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("This field may not be blank.")
        return value

    def validate_roll_number(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("This field may not be blank.")
        return value

    def validate_last_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("This field may not be blank.")
        return value

    def validate_course_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("This field may not be blank.")
        return value

    def validate_address(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("This field may not be blank.")
        return value
