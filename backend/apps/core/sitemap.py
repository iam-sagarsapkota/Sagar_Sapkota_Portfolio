from django.http import HttpResponse
from django.utils import timezone
from django.utils.html import escape
from django.views.decorators.cache import cache_page
from django.views.decorators.http import require_GET

from apps.blog.models import BlogPost
from apps.projects.models import Project

SITE = "https://sagarsapkota.work"


@require_GET
@cache_page(60 * 60)
def sitemap(request):
    urls = [(f"{SITE}/", None)]
    for p in Project.objects.filter(is_published=True).only("slug", "updated_at"):
        urls.append((f"{SITE}/projects/{p.slug}", p.updated_at))
    posts = BlogPost.objects.filter(is_published=True, published_at__lte=timezone.now()).only("slug", "updated_at")
    if posts:
        urls.append((f"{SITE}/blog", None))
    for b in posts:
        urls.append((f"{SITE}/blog/{b.slug}", b.updated_at))
    body = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, mod in urls:
        last = f"<lastmod>{mod.date().isoformat()}</lastmod>" if mod else ""
        body.append(f"<url><loc>{escape(loc)}</loc>{last}</url>")
    body.append("</urlset>")
    return HttpResponse("\n".join(body), content_type="application/xml")
