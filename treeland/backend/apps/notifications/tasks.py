from celery import shared_task
from django.conf import settings

from .services import dispatch_back_in_stock_alerts


@shared_task
def send_back_in_stock_alerts_task(variant_id: str)-> int:
    """celery task that dispatches back-in-stock emails for a restocks variant"""
    return dispatch_back_in_stock_alerts(variant_id)

def trigger_back_in_stock_notifications(variant_id) -> int | None:
        """Queue Celery task when a broker is configured; otherwise run synchronously."""
        broker_url = getattr(settings, "CELERY_BROKER_URL",None)
        if broker_url:
            send_back_in_stock_alerts_task.delay(str(variant_id))
            return None
        return dispatch_back_in_stock_alerts(variant_id)    
        

   
