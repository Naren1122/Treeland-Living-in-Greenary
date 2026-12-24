import { Badge } from "@/components/ui/badge";
import type { Order } from "@/features/orders/useOrders";

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "destructive"> = {
  cancelled: "destructive",
  delivered: "default",
};

export function OrderStatusBadge({ status }: { status: Order["status"] }) {
  return (
    <Badge
      variant={STATUS_VARIANTS[status ?? ""] ?? "secondary"}
      className="capitalize"
    >
      {status}
    </Badge>
  );
}
