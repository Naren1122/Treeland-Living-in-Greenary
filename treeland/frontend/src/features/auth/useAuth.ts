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

async function finalizeAuthSession(
  access: string,
  refresh: string,
  setTokens: (access: string, refresh: string) => void,
  queryClient: ReturnType<typeof useQueryClient>
) {
  setTokens(access, refresh);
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
      await finalizeAuthSession(data.access, data.refresh, setTokens, queryClient);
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
      apiFetch<{ detail: string; email: string }>("/auth/register/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

export function useVerifyRegistration() {
  const setTokens = useAppStore((s) => s.setTokens);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { email: string; code: string }) =>
      apiFetch<{ user: User; access: string; refresh: string }>(
        "/auth/register/verify/",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      ),
    onSuccess: async (data) => {
      await finalizeAuthSession(data.access, data.refresh, setTokens, queryClient);
    },
  });
}

export function useResendRegistrationCode() {
  return useMutation({
    mutationFn: (payload: { email: string }) =>
      apiFetch<{ detail: string }>("/auth/register/resend/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (payload: { email: string }) =>
      apiFetch<{ detail: string }>("/auth/password-reset/request/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: (payload: { email: string; code: string; new_password: string }) =>
      apiFetch<{ detail: string }>("/auth/password-reset/confirm/", {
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