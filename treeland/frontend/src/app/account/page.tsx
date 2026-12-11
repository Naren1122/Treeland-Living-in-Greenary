"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { AddressBook } from "@/features/auth/AddressBook";
import { useLogout, useMe } from "@/features/auth/useAuth";
import { useAppStore } from "@/lib/store";

export default function AccountPage() {
  const router = useRouter();
  const accessToken = useAppStore((s) => s.accessToken);
  const { data: user, isLoading } = useMe();
  const logout = useLogout();

  useEffect(() => {
    if (!accessToken) {
      router.replace("/login");
    }
  }, [accessToken, router]);

  if (!accessToken || isLoading) {
    return <main className="p-8 text-center text-muted-foreground">Loading account...</main>;
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="font-serif text-4xl font-semibold text-primary">
            Hello, {user?.first_name || user?.email}
          </h1>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            logout();
            router.push("/login");
          }}
        >
          Sign Out
        </Button>
      </div>
      <AddressBook />
    </main>
  );
}