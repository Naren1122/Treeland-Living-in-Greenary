"use client";

import {
  CheckCircle2,
  Package,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/layout/EmptyState";
import { PaginationBar } from "@/components/layout/PaginationBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/features/orders/OrderStatusBadge";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

import {
  useAdminOrders,
  useDeleteAdminOrder,
  useDeleteAllAdminOrders,
  useUpdateAdminOrderStatus,
} from "./useAdmin";

const ORDER_PAGE_SIZE = 10;

const ORDER_ACTIONS = [
  {
    status: "shipped" as const,
    label: "Shipped",
    buttonText: "Mark Shipped",
    variant: "outline" as const,
    icon: Truck,
    iconClassName: "",
    allowedFrom: ["confirmed"],
  },
  {
    status: "delivered" as const,
    label: "Delivered",
    buttonText: "Mark Delivered",
    variant: "default" as const,
    icon: CheckCircle2,
    iconClassName: "",
    allowedFrom: ["confirmed", "shipped"],
  },
  {
    status: "cancelled" as const,
    label: "Cancelled",
    buttonText: "Cancel",
    variant: "ghost" as const,
    icon: XCircle,
    iconClassName: "text-destructive",
    allowedFrom: ["confirmed"],
  },
];

export function OrderManager() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const debouncedSearch = useDebouncedValue(search.trim(), 600);

  const { data, isPending, isFetching, refetch } = useAdminOrders({
    page,
    pageSize: ORDER_PAGE_SIZE,
    search: debouncedSearch,
  });
  const updateStatus = useUpdateAdminOrderStatus();
  const deleteOrder = useDeleteAdminOrder();
  const deleteAllOrders = useDeleteAllAdminOrders();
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
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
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

          {(data?.count ?? 0) > 0 && (
            <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
              <DialogTrigger
                render={
                  <Button variant="destructive" size="sm">
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Delete All
                  </Button>
                }
              />
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Delete All Customer Orders?</DialogTitle>
                  <DialogDescription>
                    This permanently removes all {data?.count ?? 0} orders from the
                    database. This action cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setConfirmClearOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={deleteAllOrders.isPending}
                    onClick={() =>
                      deleteAllOrders.mutate(undefined, {
                        onSuccess: () => {
                          toast.success("All orders deleted");
                          setConfirmClearOpen(false);
                          setPage(1);
                        },
                        onError: () => toast.error("Failed to delete all orders"),
                      })
                    }
                  >
                    {deleteAllOrders.isPending ? "Deleting..." : "Confirm Delete All"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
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
                    <OrderStatusBadge status={order.status} />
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
                  {ORDER_ACTIONS.filter((action) =>
                    action.allowedFrom.includes(order.status ?? "")
                  ).map((action) => {
                    const Icon = action.icon;
                    return (
                      <Button
                        key={action.status}
                        variant={action.variant}
                        size="sm"
                        disabled={updateStatus.isPending}
                        onClick={() =>
                          handleStatusChange(order.id, action.status, action.label)
                        }
                      >
                        <Icon className={`mr-1.5 h-3.5 w-3.5 ${action.iconClassName}`} />
                        {action.buttonText}
                      </Button>
                    );
                  })}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete order ${order.order_number}`}
                    disabled={deleteOrder.isPending}
                    onClick={() =>
                      deleteOrder.mutate(order.id, {
                        onSuccess: () => toast.success(`Order ${order.order_number} deleted`),
                        onError: () => toast.error("Could not delete order"),
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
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
