from django.core.cache import cache
from rest_framework.throttling import ScopedRateThrottle


class AuthCooldownThrottle(ScopedRateThrottle):
    """Allow 10 auth requests/min; if exceeded, lock out for 10 minutes"""

    cooldown_seconds = 10 * 60  # 10 min  

    def allow_request(self, request, view):
        ident = self.get_ident(request) # gets the callers IP address
        ban_key = f"throttle_ban:auth:{ident}" # builds a unique redis key per IP

        if cache.get(ban_key):
            self._wait_seconds = cache.ttl(ban_key) or self.cooldown_seconds
            return False 

        allowed = super().allow_request(request,view)
        if not allowed:
            cache.set(ban_key, True, timeout=self.cooldown_seconds) 
            self._wait_seconds = self.cooldown_seconds 

        return allowed

    def wait(self):
        return getattr(self,"_wait_seconds",super().wait())          


            
