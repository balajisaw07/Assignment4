import django.core.validators
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True
    dependencies = [("departments", "0001_initial")]

    operations = [
        migrations.CreateModel(
            name="Student",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("roll_number", models.CharField(max_length=20, unique=True)),
                ("first_name", models.CharField(max_length=50)),
                ("last_name", models.CharField(max_length=50)),
                ("email", models.EmailField(max_length=254, unique=True)),
                ("phone_number", models.CharField(max_length=10, validators=[django.core.validators.RegexValidator(r"^\d{10}$", "Enter exactly 10 digits.")])),
                ("date_of_birth", models.DateField()),
                ("gender", models.CharField(choices=[("Male", "Male"), ("Female", "Female"), ("Other", "Other")], max_length=10)),
                ("address", models.TextField()),
                ("admission_date", models.DateField()),
                ("course_name", models.CharField(max_length=100)),
                ("percentage", models.DecimalField(decimal_places=2, max_digits=5, validators=[django.core.validators.MinValueValidator(0), django.core.validators.MaxValueValidator(100)])),
                ("student_status", models.CharField(choices=[("Active", "Active"), ("Inactive", "Inactive"), ("Graduated", "Graduated")], default="Active", max_length=10)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("department", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="students", to="departments.department")),
            ],
            options={"ordering": ["roll_number"]},
        ),
        migrations.AddConstraint(
            model_name="student",
            constraint=models.CheckConstraint(condition=models.Q(("percentage__gte", 0), ("percentage__lte", 100)), name="student_percentage_between_0_and_100"),
        ),
    ]
