"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";

import type { CategoryTree, PaginatedProducts, ProductDetail, ProductFilters, Review } from "./types";

function buildQueryString(filters: ProductFilters): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "" && value !== false) {
      params.set(key, String(value));
    }
  });
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function useCategoryTree() {
  return useQuery({
    queryKey: ["catalog", "categories", "tree"],
    queryFn: () => apiFetch<CategoryTree[]>("/categories/tree/"),
    staleTime: 10 * 60 * 1000,
  });
}

export function useProducts(filters: ProductFilters = {}) {
  const qs = buildQueryString(filters);
  return useQuery({
    queryKey: ["catalog", "products", filters],
    queryFn: () => apiFetch<PaginatedProducts>(`/products/${qs}`),
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ["catalog", "product", slug],
    queryFn: () => apiFetch<ProductDetail>(`/products/${slug}/`),
    enabled: Boolean(slug),
  });
}

export function useCreateReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { rating: number; comment: string }) =>
      apiFetch<Review>(`/products/${slug}/reviews/`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["catalog", "product", slug] });
    },
  });
}

export function useUpdateReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      reviewId,
      rating,
      comment,
    }: {
      reviewId: string;
      rating: number;
      comment: string;
    }) =>
      apiFetch<Review>(`/products/${slug}/reviews/${reviewId}/`, {
        method: "PATCH",
        body: JSON.stringify({ rating, comment }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["catalog", "product", slug] });
    },
  });
}

export function useDeleteReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reviewId: string) =>
      apiFetch<void>(`/products/${slug}/reviews/${reviewId}/`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["catalog", "product", slug] });
    },
  });
}