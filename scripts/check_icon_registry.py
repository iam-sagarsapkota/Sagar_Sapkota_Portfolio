#!/usr/bin/env python3
"""Fail if the frontend icon registries and backend allow-lists disagree."""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def ts_keys(path: str, const: str) -> set[str]:
    text = (ROOT / path).read_text()
    block = text.split(f"export const {const}", 1)[1].split("};", 1)[0]
    return set(re.findall(r'^\s+"?([a-z0-9]+)"?:', block, re.MULTILINE))


def py_keys(path: str) -> set[str]:
    return set(
        re.findall(
            r'"([a-z0-9]+)"', (ROOT / path).read_text().split("frozenset(", 1)[1]
        )
    )


pairs = [
    (
        "skill icons",
        ts_keys("frontend/src/lib/skillIcons.ts", "SKILL_ICONS"),
        py_keys("backend/apps/skills/icons.py"),
    ),
    (
        "social icons",
        ts_keys("frontend/src/lib/socialIcons.ts", "SOCIAL_ICONS"),
        py_keys("backend/apps/profiles/social.py"),
    ),
]
ok = True
for name, front, back in pairs:
    if front != back:
        ok = False
        print(
            f"{name}: only in frontend={sorted(front - back)} only in backend={sorted(back - front)}"
        )
    else:
        print(f"{name}: {len(front)} keys match")
sys.exit(0 if ok else 1)
