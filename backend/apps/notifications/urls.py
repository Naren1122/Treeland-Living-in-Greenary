from django.urls import path

from .views import (
    BackInStockSubscribeView,
    MarkRestockAlertReadView,
    MyRestockAlertsView,
    NewsletterStatusView,
    NewsletterSubscribeView,
)

urlpatterns = [
    path(
        "notifications/back-in-stock/",
        BackInStockSubscribeView.as_view(),
        name="back-in-stock-subscribe",
    ),
    path(
        "notifications/newsletter/",
        NewsletterSubscribeView.as_view(),
        name="newsletter-subscribe",
    ),
    path(
        "notifications/newsletter/status/",
        NewsletterStatusView.as_view(),
        name="newsletter-status",
    ),
    path(
        "notifications/my-alerts/",
        MyRestockAlertsView.as_view(),
        name="my-restock-alerts",
    ),
    path(
        "notifications/my-alerts/<uuid:pk>/read/",
        MarkRestockAlertReadView.as_view(),
        name="mark-restock-alert-read",
    ),
]
