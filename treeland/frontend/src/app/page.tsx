"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
    <PageContainer size="centered" className="text-center">
      <Badge variant="secondary" className="mb-4">
        Stage 0 Foundation
      </Badge>
      <h1 className="font-serif text-4xl font-semibold tracking-tight text-primary sm:text-5xl md:text-6xl">
        Treeland
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground sm:text-base">
        Botanical living, curated planters, and modern indoor greenery.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button nativeButton={false} render={<Link href="/collections/all" />}>
          Shop All Plants
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/collections/indoor-plants" />}
        >
          Indoor Plants
        </Button>
      </div>

      <Card className="mt-8 w-full max-w-md">
        <CardContent className="flex flex-col items-center justify-between gap-3 p-4 sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-2">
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
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Ping
          </Button>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
