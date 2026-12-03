from datetime import date

from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models

from departments.models import Department


class Student(models.Model):
    class Gender(models.TextChoices):
        MALE = "Male", "Male"
        FEMALE = "Female", "Female"
        OTHER = "Other", "Other"

    class Status(models.TextChoices):
        ACTIVE = "Active", "Active"
        INACTIVE = "Inactive", "Inactive"
        GRADUATED = "Graduated", "Graduated"

    roll_number = models.CharField(max_length=20, unique=True)
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    email = models.EmailField(unique=True)
    phone_number = models.CharField(
        max_length=10,
        validators=[RegexValidator(r"^\d{10}$", "Enter exactly 10 digits.")],
    )
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=10, choices=Gender.choices)
    address = models.TextField()
    admission_date = models.DateField()
    course_name = models.CharField(max_length=100)
    percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    student_status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.ACTIVE
    )
    department = models.ForeignKey(
        Department, on_delete=models.PROTECT, related_name="students"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["roll_number"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(percentage__gte=0, percentage__lte=100),
                name="student_percentage_between_0_and_100",
            )
        ]

    def clean(self):
        super().clean()
        if self.date_of_birth:
            today = date.today()
            age = today.year - self.date_of_birth.year - (
                (today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)
            )
            if self.date_of_birth > today:
                from django.core.exceptions import ValidationError

                raise ValidationError({"date_of_birth": "Date of birth cannot be in the future."})
            if age < 16:
                from django.core.exceptions import ValidationError

                raise ValidationError({"date_of_birth": "Student must be at least 16 years old."})
        if self.admission_date and self.admission_date > date.today():
            from django.core.exceptions import ValidationError

            raise ValidationError({"admission_date": "Admission date cannot be in the future."})

    def __str__(self):
        return f"{self.roll_number} - {self.first_name} {self.last_name}"
