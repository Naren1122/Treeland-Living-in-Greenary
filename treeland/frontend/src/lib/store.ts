import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppState {
  _hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  accessToken: string | null;
  refreshToken: string | null;
  setTokens: (access: string, refresh: string) => void;
  logout: () => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  cartToken: string | null;
  setCartToken: (token: string | null) => void;
  currency: "USD" | "EUR" | "GBP";
  setCurrency: (currency: "USD" | "EUR" | "GBP") => void;
}


// saves data into browsers local Storage.
export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      _hasHydrated: false,
      setHasHydrated: (hydrated) => set({ _hasHydrated: hydrated }),
      accessToken: null,
      refreshToken: null,
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      logout: () => set({ accessToken: null, refreshToken: null }),
      cartDrawerOpen: false,
      setCartDrawerOpen: (open) => set({ cartDrawerOpen: open }),
      cartToken: null,
      setCartToken: (token) => set({ cartToken: token }),
      currency: "USD",
      setCurrency: (currency) => set({ currency }),
    }),
    {
      name: "treeland-store",
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        cartToken: state.cartToken,
        currency: state.currency,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);