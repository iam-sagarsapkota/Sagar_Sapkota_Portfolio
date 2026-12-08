"""One JSON error shape for every API error. Stack traces never reach clients."""

import logging

from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        logger.exception("Unhandled API error", extra={"view": str(context.get("view"))})
        from rest_framework.response import Response

        return Response(
            {"error": {"code": "server_error", "message": "Something went wrong."}},
            status=500,
        )

    data = response.data
    code = getattr(exc, "default_code", "error")
    if isinstance(data, dict) and set(data) == {"detail"}:
        body = {"error": {"code": code, "message": str(data["detail"])}}
    else:
        body = {"error": {"code": code, "message": "Invalid input.", "fields": data}}
    response.data = body
    return response
