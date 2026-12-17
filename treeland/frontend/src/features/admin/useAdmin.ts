"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ProductList } from "@/features/catalog/types";
import type { Order } from "@/features/orders/useOrders";
import { apiFetch } from "@/lib/api-client";

export interface AdminProduct extends ProductList {
  category: string;
  description: string;
  care_guide: string;
}

export interface PaginatedAdminProducts {
  count: number;
  next: string | null;
  previous: string | null;
  results: AdminProduct[];
}

export interface AdminCreateProductInput {
  title: string;
  slug: string;
  description: string;
  care_guide?: string;
  category: string;
  pet_friendly: boolean;
  light_level: "low" | "medium" | "bright";
  is_active: boolean;
  sku: string;
  pot_color: string;
  pot_color_hex: string;
  size: "small" | "medium" | "large";
  price: string;
  compare_at_price?: string | null;
  stock_qty: number;
  image?: File | null;
}

export interface AdminCoupon {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: string;
  min_spend: string;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AdminCreateCouponInput {
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: string;
  min_spend: string;
  max_uses?: number | null;
  expires_at?: string | null;
  is_active: boolean;
}

function buildProductFormData(payload: AdminCreateProductInput): FormData {
  const formData = new FormData();
  formData.append("title", payload.title);
  formData.append("slug", payload.slug);
  formData.append("description", payload.description);
  formData.append("care_guide", payload.care_guide ?? "");
  formData.append("category", payload.category);
  formData.append("pet_friendly", String(payload.pet_friendly));
  formData.append("light_level", payload.light_level);
  formData.append("is_active", String(payload.is_active));
  formData.append("sku", payload.sku);
  formData.append("pot_color", payload.pot_color);
  formData.append("pot_color_hex", payload.pot_color_hex);
  formData.append("size", payload.size);
  formData.append("price", payload.price);
  if (payload.compare_at_price !== undefined) {
    formData.append("compare_at_price", payload.compare_at_price ?? "");
  }
  formData.append("stock_qty", String(payload.stock_qty));
  if (payload.image) {
    formData.append("image", payload.image);
  }
  return formData;
}

export function useAdminProducts({
  page = 1,
  pageSize = 12,
  search = "",
  enabled = true,
}: {
  page?: number;
  pageSize?: number;
  search?: string;
  enabled?: boolean;
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  if (search.trim()) {
    params.set("search", search.trim());
  }

  return useQuery({
    queryKey: ["admin", "products", { page, pageSize, search }],
    queryFn: () => apiFetch<PaginatedAdminProducts>(`/admin/products/?${params.toString()}`),
    enabled,
  });
}

export function useCreateAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminCreateProductInput) =>
      apiFetch<AdminProduct>("/admin/products/", {
        method: "POST",
        body: buildProductFormData(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
  });
}

export function useUpdateAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      originalSlug,
      payload,
    }: {
      originalSlug: string;
      payload: AdminCreateProductInput;
    }) =>
      apiFetch<AdminProduct>(`/admin/products/${originalSlug}/`, {
        method: "PATCH",
        body: buildProductFormData(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
  });
}

export function useToggleProductActive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, is_active }: { slug: string; is_active: boolean }) =>
      apiFetch<AdminProduct>(`/admin/products/${slug}/`, {
        method: "PATCH",
        body: JSON.stringify({ is_active }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
  });
}

export function useDeleteAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) =>
      apiFetch<void>(`/admin/products/${slug}/`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
  });
}

export function useAdminCoupons() {
  return useQuery({
    queryKey: ["admin", "coupons"],
    queryFn: () =>
      apiFetch<{ count: number; results: AdminCoupon[] }>("/admin/coupons/"),
  });
}

export function useCreateAdminCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminCreateCouponInput) =>
      apiFetch<AdminCoupon>("/admin/coupons/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "coupons"] });
    },
  });
}

export function useToggleCouponActive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      apiFetch<AdminCoupon>(`/admin/coupons/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ is_active }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "coupons"] });
    },
  });
}

export function useDeleteAdminCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(`/admin/coupons/${id}/`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "coupons"] });
    },
  });
}

export function useAdminOrders({
  page = 1,
  pageSize = 10,
  search = "",
}: {
  page?: number;
  pageSize?: number;
  search?: string;
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  if (search.trim()) {
    params.set("search", search.trim());
  }

  return useQuery({
    queryKey: ["admin", "orders", { page, pageSize, search }],
    queryFn: () =>
      apiFetch<{ count: number; results: Order[] }>(
        `/admin/orders/?${params.toString()}`
      ),
    staleTime: 0,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
  });
}

export function useUpdateAdminOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      status,
    }: {
      orderId: string;
      status: "shipped" | "delivered" | "cancelled";
    }) =>
      apiFetch<Order>(`/admin/orders/${orderId}/`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}
