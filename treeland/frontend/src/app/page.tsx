"use client";

import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";

interface HealthResponse {
  status: string;
}

export default function HomePage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["health"],
    queryFn: () => apiFetch<HealthResponse>("/health/"),
  });

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <Badge variant="secondary" className="mb-4">
        Stage 0 Foundation
      </Badge>
      <h1 className="font-serif text-5xl font-semibold tracking-tight text-primary sm:text-6xl">
        Treeland
      </h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        Botanical living, curated planters, and modern indoor greenery.
      </p>

      <div className="mt-8 flex items-center gap-3 rounded-lg border bg-card px-5 py-3 shadow-xs">
        <span className="text-sm font-medium">Backend API:</span>
        {isLoading && <Badge variant="outline">Checking...</Badge>}
        {data?.status === "ok" && (
          <Badge className="bg-secondary text-secondary-foreground">
            Connected ({data.status})
          </Badge>
        )}
        {isError && (
          <Badge variant="destructive">Offline (start Docker backend)</Badge>
        )}
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Ping
        </Button>
      </div>
    </main>
  );
}
