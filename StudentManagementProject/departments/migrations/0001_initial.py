from django.core.validators import RegexValidator
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Department",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("department_name", models.CharField(max_length=100, unique=True)),
                ("department_code", models.CharField(max_length=10, unique=True)),
                ("description", models.TextField(blank=True)),
                ("hod_name", models.CharField(max_length=100)),
                ("email", models.EmailField(max_length=254, unique=True)),
                ("contact_number", models.CharField(max_length=10, validators=[RegexValidator(r"^\d{10}$", "Enter exactly 10 digits.")])),
                ("established_date", models.DateField()),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"ordering": ["department_name"]},
        ),
    ]
