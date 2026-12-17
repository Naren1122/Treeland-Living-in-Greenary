"use client";

import { CheckCircle2, Package, RefreshCw, Search, Truck, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/layout/EmptyState";
import { PaginationBar } from "@/components/layout/PaginationBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import { useAdminOrders, useUpdateAdminOrderStatus } from "./useAdmin";

const ORDER_PAGE_SIZE = 10;

export function OrderManager() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data, isPending, isFetching, refetch } = useAdminOrders({
    page,
    pageSize: ORDER_PAGE_SIZE,
    search,
  });
  const updateStatus = useUpdateAdminOrderStatus();
  const orders = data?.results ?? [];

  const handleStatusChange = (
    orderId: string,
    status: "shipped" | "delivered" | "cancelled",
    label: string
  ) => {
    updateStatus.mutate(
      { orderId, status },
      {
        onSuccess: () => toast.success(`Order marked as ${label}`),
        onError: () => toast.error("Could not update order status"),
      }
    );
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="flex items-center gap-2 font-serif text-2xl">
          <Package className="h-5 w-5 text-primary" />
          Customer Orders ({data?.count ?? 0})
        </CardTitle>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search order # or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-8"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Refresh orders"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-md" />
            <Skeleton className="h-24 w-full rounded-md" />
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders found"
            description="Customer orders will appear here once placed."
          />
        ) : (
          orders.map((order) => (
            <Card key={order.id} className="shadow-none">
              <CardContent className="flex flex-col gap-3 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-primary">
                      {order.order_number}
                    </span>
                    <Badge
                      variant={
                        order.status === "cancelled"
                          ? "destructive"
                          : order.status === "delivered"
                            ? "default"
                            : "secondary"
                      }
                      className="capitalize"
                    >
                      {order.status}
                    </Badge>
                    <span className="font-medium">${order.total}</span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {order.shipping_full_name} ({order.email}) · {order.shipping_city},{" "}
                    {order.shipping_country}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {order.items
                      .map((item) => `${item.product_title} × ${item.quantity}`)
                      .join(", ")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  {order.status === "confirmed" && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={updateStatus.isPending}
                      onClick={() =>
                        handleStatusChange(order.id, "shipped", "Shipped")
                      }
                    >
                      <Truck className="mr-1.5 h-3.5 w-3.5" />
                      Mark Shipped
                    </Button>
                  )}
                  {(order.status === "confirmed" || order.status === "shipped") && (
                    <Button
                      size="sm"
                      disabled={updateStatus.isPending}
                      onClick={() =>
                        handleStatusChange(order.id, "delivered", "Delivered")
                      }
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      Mark Delivered
                    </Button>
                  )}
                  {order.status === "confirmed" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={updateStatus.isPending}
                      onClick={() =>
                        handleStatusChange(order.id, "cancelled", "Cancelled")
                      }
                    >
                      <XCircle className="mr-1.5 h-3.5 w-3.5 text-destructive" />
                      Cancel
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}

        <PaginationBar
          page={page}
          totalCount={data?.count ?? 0}
          pageSize={ORDER_PAGE_SIZE}
          onPageChange={setPage}
        />
      </CardContent>
    </Card>
  );
}
