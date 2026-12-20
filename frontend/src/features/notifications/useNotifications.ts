"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { components } from "@/types/api";

export type BackInStockPayload = components["schemas"]["BackInStockSubscribe"];
export type BackInStockResponse = components["schemas"]["BackInStockAlertResponse"];
export type NewsletterPayload = components["schemas"]["NewsletterSubscribe"];
export type NewsletterResponse = components["schemas"]["NewsletterSubscribeResponse"];
export type NewsletterStatus = components["schemas"]["NewsletterStatus"];
export type RestockNotification = components["schemas"]["RestockNotification"];

export function useBackInStockSubscribe() {
  return useMutation({
    mutationFn: (payload: BackInStockPayload) =>
      apiFetch<BackInStockResponse>("/notifications/back-in-stock/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

export function useNewsletterSubscribe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: NewsletterPayload) =>
      apiFetch<NewsletterResponse>("/notifications/newsletter/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", "newsletter-status"] });
    },
  });
}

export function useNewsletterStatus(enabled: boolean) {
  return useQuery({
    queryKey: ["notifications", "newsletter-status"],
    queryFn: () => apiFetch<NewsletterStatus>("/notifications/newsletter/status/"),
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useMyRestockAlerts(enabled: boolean) {
  return useQuery({
    queryKey: ["notifications", "my-alerts"],
    queryFn: () => apiFetch<RestockNotification[]>("/notifications/my-alerts/"),
    enabled,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });
}

export function useMarkRestockAlertRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (alertId: string) =>
      apiFetch<void>(`/notifications/my-alerts/${alertId}/read/`, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", "my-alerts"] });
    },
  });
}
