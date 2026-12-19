"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { useAppStore } from "@/lib/store";

import type { Address, AddressInput, User } from "./types";

export type { Address, AddressInput, User };

export function useMe() {
  const accessToken = useAppStore((s) => s.accessToken);
  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => apiFetch<User>("/auth/me/"),
    enabled: Boolean(accessToken),
  });
}

export function useLogin() {
  const setTokens = useAppStore((s) => s.setTokens);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { email: string; password: string }) =>
      apiFetch<{ access: string; refresh: string }>("/auth/login/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: async (data) => {
      setTokens(data.access, data.refresh);
      const guestToken = useAppStore.getState().cartToken;
      if (guestToken) {
        try {
          await apiFetch("/cart/merge/", { method: "POST" });
          useAppStore.getState().setCartToken(null);
        } catch {
          // Ignore cart merge errors on login
        }
      }
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (payload: {
      email: string;
      password: string;
      first_name?: string;
      last_name?: string;
    }) =>
      apiFetch<User>("/auth/register/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

export function useLogout() {
  const logout = useAppStore((s) => s.logout);
  const queryClient = useQueryClient();

  return () => {
    logout();
    queryClient.clear();
  };
}

export function useAddresses() {
  const accessToken = useAppStore((s) => s.accessToken);
  return useQuery({
    queryKey: ["accounts", "addresses"],
    queryFn: () =>
      apiFetch<{ count: number; results: Address[] }>("/accounts/addresses/"),
    enabled: Boolean(accessToken),
  });
}

export function useCreateAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AddressInput) =>
      apiFetch<Address>("/accounts/addresses/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts", "addresses"] });
    },
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(`/accounts/addresses/${id}/`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts", "addresses"] });
    },
  });
}

export function useUpdateAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<AddressInput> }) =>
      apiFetch<Address>(`/accounts/addresses/${id}/`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts", "addresses"] });
    },
  });
}