"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { useAppStore } from "@/lib/store";
import type { components } from "@/types/api";

export type Order = components["schemas"]["Order"];
export type OrderItem = components["schemas"]["OrderItem"];
export type CheckoutInput = components["schemas"]["Checkout"] & {
  variant_id?: string;
  quantity?: number;
};
export type CouponPreviewInput = components["schemas"]["CouponPreview"];
export type CouponPreviewResponse = components["schemas"]["CouponPreviewResponse"];

export function usePreviewCoupon() {
  return useMutation({
    mutationFn: (payload: CouponPreviewInput) =>
      apiFetch<CouponPreviewResponse>("/promotions/preview/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

interface PaginatedOrders {
  count: number;
  next: string | null;
  previous: string | null;
  results: Order[];
}

function invalidateOrderQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["orders"] });
  queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
}

export function useCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CheckoutInput) =>
      apiFetch<Order>("/checkout/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      invalidateOrderQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useOrders({
  page = 1,
  pageSize = 3,
}: {
  page?: number;
  pageSize?: number;
} = {}) {
  const accessToken = useAppStore((s) => s.accessToken);
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });

  return useQuery({
    queryKey: ["orders", { page, pageSize }],
    queryFn: () => apiFetch<PaginatedOrders>(`/orders/?${params.toString()}`),
    enabled: Boolean(accessToken),
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) =>
      apiFetch<Order>(`/orders/${orderId}/cancel/`, { method: "POST" }),
    onSuccess: () => {
      invalidateOrderQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
  });
}

export function useDeleteOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) =>
      apiFetch<void>(`/orders/${orderId}/`, { method: "DELETE" }),
    onSuccess: () => invalidateOrderQueries(queryClient),
  });
}

export function useClearOrders() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<void>("/orders/clear/", { method: "DELETE" }),
    onSuccess: () => invalidateOrderQueries(queryClient),
  });
}
