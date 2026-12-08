import json
import logging

# Only these `extra=` keys are emitted; anything else (passwords, tokens,
# message bodies) is dropped by construction.
SAFE_EXTRA_KEYS = {"view", "event", "actor", "path", "status", "model", "object_id"}


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "ts": self.formatTime(record),
            "level": record.levelname,
            "logger": record.name,
            "msg": record.getMessage(),
        }
        for key in SAFE_EXTRA_KEYS & record.__dict__.keys():
            payload[key] = str(record.__dict__[key])
        if record.exc_info:
            payload["exc"] = self.formatException(record.exc_info)
        return json.dumps(payload)
