import logging

from django.forms.models import model_to_dict

from .ip import request_ip_hash
from .models import AuditLog

logger = logging.getLogger("audit")
SKIP_FIELDS = {"password", "contact_recipient_email"}


def snapshot(instance) -> dict:
    data = model_to_dict(instance)
    out = {}
    for key, value in data.items():
        if key in SKIP_FIELDS:
            continue
        if hasattr(value, "name"):  # file fields
            value = value.name or ""
        elif isinstance(value, list):
            value = [getattr(v, "pk", v) for v in value]
        out[key] = value if isinstance(value, (str, int, float, bool, type(None), list)) else str(value)
    return out


def diff(before: dict, after: dict) -> dict:
    return {k: [before.get(k), after.get(k)] for k in after if before.get(k) != after.get(k)}


def log_action(request, action: str, instance=None, changes: dict | None = None, model: str = ""):
    user = getattr(request, "user", None)
    entry = AuditLog.objects.create(
        actor=user if user is not None and user.is_authenticated else None,
        action=action,
        model=model or (instance._meta.label if instance is not None else ""),
        object_id=str(getattr(instance, "pk", "") or ""),
        changes=changes or {},
        ip_hash=request_ip_hash(request) if request is not None else "",
    )
    logger.info("audit", extra={"event": action, "model": entry.model, "object_id": entry.object_id})
    return entry
