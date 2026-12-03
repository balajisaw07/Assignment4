from django.conf import settings


def api_configuration(request):
    return {"API_BASE_URL": settings.API_BASE_URL}
