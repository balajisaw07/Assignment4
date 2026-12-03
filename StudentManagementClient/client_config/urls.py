from django.urls import path

from portal import views

urlpatterns = [
    path("", views.dashboard, name="dashboard"),
    path("departments/", views.departments, name="departments"),
    path("departments/new/", views.department_form, name="department-new"),
    path("departments/<int:record_id>/", views.department_detail, name="department-detail"),
    path("departments/<int:record_id>/edit/", views.department_form, name="department-edit"),
    path("departments/<int:record_id>/delete/", views.delete_department, name="department-delete"),
    path("students/", views.students, name="students"),
    path("students/new/", views.student_form, name="student-new"),
    path("students/<int:record_id>/", views.student_detail, name="student-detail"),
    path("students/<int:record_id>/edit/", views.student_form, name="student-edit"),
    path("students/<int:record_id>/delete/", views.delete_student, name="student-delete"),
]
