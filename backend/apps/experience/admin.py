from django.contrib import admin

from .models import Certification, Education, Experience

admin.site.register(Experience)

admin.site.register(Education)

admin.site.register(Certification)
