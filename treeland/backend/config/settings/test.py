"""Test settings for Treeland."""

from .dev import *  # noqa: F403

DEBUG = False

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.dummy.DummyCache",
    }
}
