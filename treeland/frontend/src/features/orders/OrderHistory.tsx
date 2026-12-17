"use client";

import { Trash2, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/layout/EmptyState";
import { PaginationBar } from "@/components/layout/PaginationBar";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

import { useCancelOrder, useClearOrders, useDeleteOrder, useOrders } from "./useOrders";

const ORDERS_PAGE_SIZE = 4;

export function OrderHistory() {
  const [page, setPage] = useState(1);
  const { data, isPending } = useOrders({ page, pageSize: ORDERS_PAGE_SIZE });
  const cancelOrder = useCancelOrder();
  const deleteOrder = useDeleteOrder();
  const clearOrders = useClearOrders();
  const orders = data?.results ?? [];
  const hasDeletableOrders = orders.some(
    (order) => order.status === "delivered" || order.status === "cancelled"
  );

  return (
    <section className="space-y-6">
      <SectionHeading
        title={`Order History (${data?.count ?? 0})`}
        withSeparator
        meta={
          hasDeletableOrders ? (
            <Button
              variant="outline"
              size="sm"
              disabled={clearOrders.isPending}
              onClick={() =>
                clearOrders.mutate(undefined, {
                  onSuccess: () => toast.success("Order history cleared"),
                  onError: () => toast.error("Failed to clear order history"),
                })
              }
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5 text-destructive" />
              {clearOrders.isPending ? "Deleting..." : "Delete All"}
            </Button>
          ) : undefined
        }
      />

      {isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-lg" />
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Your completed orders and receipts will appear here."
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} className="shadow-none">
              <CardContent className="space-y-3 p-4 text-sm">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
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
                    <Badge variant="outline">Cash on Delivery</Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <span className="text-xs text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString()}
                    </span>
                    {order.status === "confirmed" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={cancelOrder.isPending}
                        onClick={() =>
                          cancelOrder.mutate(order.id, {
                            onSuccess: () => toast.success("Order cancelled"),
                            onError: () => toast.error("Could not cancel order"),
                          })
                        }
                      >
                        <XCircle className="mr-1.5 h-3.5 w-3.5 text-destructive" />
                        Cancel Order
                      </Button>
                    )}
                    {(order.status === "delivered" || order.status === "cancelled") && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Delete order ${order.order_number}`}
                        disabled={deleteOrder.isPending}
                        onClick={() =>
                          deleteOrder.mutate(order.id, {
                            onSuccess: () => toast.success("Order deleted"),
                            onError: () => toast.error("Failed to delete order"),
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between gap-2 text-muted-foreground"
                    >
                      <span className="truncate">
                        {item.product_title} ({item.pot_color} · {item.size}) × {item.quantity}
                      </span>
                      <span className="shrink-0">${item.line_total}</span>
                    </div>
                  ))}
                </div>

                <Separator />

                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-xs text-muted-foreground">
                    Ship to: {order.shipping_full_name}, {order.shipping_city},{" "}
                    {order.shipping_country}
                  </span>
                  <span className="font-semibold text-foreground">
                    Total: ${order.total}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <PaginationBar
        page={page}
        totalCount={data?.count ?? 0}
        pageSize={ORDERS_PAGE_SIZE}
        onPageChange={setPage}
      />
    </section>
  );
}
