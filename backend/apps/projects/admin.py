from django.contrib import admin

from .models import OngoingProject, Project, ProjectImage, Tag

admin.site.register(Tag)

admin.site.register(Project)

admin.site.register(ProjectImage)

admin.site.register(OngoingProject)
