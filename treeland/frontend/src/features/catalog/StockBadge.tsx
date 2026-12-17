import { Badge } from "@/components/ui/badge";

interface StockBadgeProps {
  stockQty: number;
  isPreorder: boolean;
}

export function StockBadge({ stockQty, isPreorder }: StockBadgeProps) {
  if (isPreorder && stockQty === 0) {
    return <Badge variant="secondary">Pre-order</Badge>;
  }
  if (stockQty === 0) {
    return <Badge variant="destructive">Out of stock</Badge>;
  }
  if (stockQty <= 5) {
    return (
      <Badge className="bg-accent text-accent-foreground">
        Only {stockQty} left
      </Badge>
    );
  }
  return <Badge variant="outline">{stockQty} in stock</Badge>;
}
