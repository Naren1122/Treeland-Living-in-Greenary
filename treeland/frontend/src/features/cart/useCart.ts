"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { useAppStore } from "@/lib/store";
import type { components } from "@/types/api";

export type Cart = components["schemas"]["Cart"];
export type CartItem = components["schemas"]["CartItem"];
export type WishlistItem = components["schemas"]["WishlistItem"];

interface PaginatedWishlist {
  count: number;
  next: string | null;
  previous: string | null;
  results: WishlistItem[];
}

function syncCartCache(
  queryClient: ReturnType<typeof useQueryClient>,
  cart: Cart
) {
  queryClient.setQueryData(["cart"], cart);
  const state = useAppStore.getState();
  if (!state.accessToken && cart.cart_token) {
    state.setCartToken(cart.cart_token);
  }
}

export function useCart() {
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const accessToken = useAppStore((s) => s.accessToken);
  const cartToken = useAppStore((s) => s.cartToken);
  const setCartToken = useAppStore((s) => s.setCartToken);

  return useQuery({
    queryKey: ["cart", Boolean(accessToken), cartToken],
    queryFn: async () => {
      const cart = await apiFetch<Cart>("/cart/");
      if (!accessToken && cart.cart_token && cart.cart_token !== cartToken) {
        setCartToken(cart.cart_token);
      }
      return cart;
    },
    enabled: hasHydrated,
  });
}

export function useAddToCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { variant_id: string; quantity?: number }) =>
      apiFetch<Cart>("/cart/items/", {
        method: "POST",
        body: JSON.stringify({
          variant_id: payload.variant_id,
          quantity: payload.quantity ?? 1,
        }),
      }),
    onSuccess: (cart) => {
      syncCartCache(queryClient, cart);
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      apiFetch<Cart>(`/cart/items/${itemId}/`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      }),
    onSuccess: (cart) => {
      syncCartCache(queryClient, cart);
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) =>
      apiFetch<Cart>(`/cart/items/${itemId}/`, { method: "DELETE" }),
    onSuccess: (cart) => {
      syncCartCache(queryClient, cart);
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useApplyCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) =>
      apiFetch<Cart>("/cart/coupon/", {
        method: "POST",
        body: JSON.stringify({ code }),
      }),
    onSuccess: (cart) => {
      syncCartCache(queryClient, cart);
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useRemoveCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<Cart>("/cart/coupon/", { method: "DELETE" }),
    onSuccess: (cart) => {
      syncCartCache(queryClient, cart);
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useWishlist({
  page = 1,
  pageSize = 100,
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
    queryKey: ["wishlist", { page, pageSize }],
    queryFn: () => apiFetch<PaginatedWishlist>(`/wishlist/?${params.toString()}`),
    enabled: Boolean(accessToken),
  });
}

export function useToggleWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) =>
      apiFetch<{ wishlisted: boolean }>("/wishlist/toggle/", {
        method: "POST",
        body: JSON.stringify({ product_id: productId }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
  });
}
