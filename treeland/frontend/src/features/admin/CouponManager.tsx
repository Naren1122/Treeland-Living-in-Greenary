"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Tag, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/layout/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import {
  useAdminCoupons,
  useCreateAdminCoupon,
  useDeleteAdminCoupon,
  useToggleCouponActive,
} from "./useAdmin";

const couponSchema = z.object({
  code: z.string().min(2, "Code is required"),
  discount_type: z.enum(["percent", "fixed"]),
  discount_value: z.string().min(1, "Discount value is required"),
  min_spend: z.string().min(1, "Minimum spend is required"),
  max_uses: z.string().optional(),
  expires_at: z.string().optional(),
  is_active: z.boolean(),
});

type CouponFormValues = z.infer<typeof couponSchema>;

export function CouponManager() {
  const { data, isPending } = useAdminCoupons();
  const createCoupon = useCreateAdminCoupon();
  const toggleCoupon = useToggleCouponActive();
  const deleteCoupon = useDeleteAdminCoupon();
  const [open, setOpen] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CouponFormValues>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      code: "",
      discount_type: "percent",
      discount_value: "15.00",
      min_spend: "0.00",
      max_uses: "",
      expires_at: "",
      is_active: true,
    },
  });

  const onSubmit = (values: CouponFormValues) => {
    createCoupon.mutate(
      {
        code: values.code.trim().toUpperCase(),
        discount_type: values.discount_type,
        discount_value: values.discount_value,
        min_spend: values.min_spend,
        max_uses: values.max_uses?.trim() ? Number(values.max_uses) : null,
        expires_at: values.expires_at?.trim()
          ? new Date(values.expires_at).toISOString()
          : null,
        is_active: values.is_active,
      },
      {
        onSuccess: () => {
          toast.success("Coupon created!");
          reset();
          setOpen(false);
        },
        onError: () => toast.error("Could not create coupon. Check code uniqueness."),
      }
    );
  };

  const coupons = data?.results ?? [];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="flex items-center gap-2 font-serif text-2xl">
          <Tag className="h-5 w-5 text-primary" />
          Promo Coupons
        </CardTitle>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={
              <Button size="sm">
                <Plus className="mr-1.5 h-4 w-4" />
                Add Coupon
              </Button>
            }
          />
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">Create Promo Coupon</DialogTitle>
              <DialogDescription>
                Customers can apply this code inside the Cart Drawer.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="coupon_code">Code</Label>
                  <Input
                    id="coupon_code"
                    placeholder="SAVE25"
                    {...register("code")}
                  />
                  {errors.code && (
                    <p className="text-xs text-destructive">{errors.code.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>Discount Type</Label>
                  <Controller
                    name="discount_type"
                    control={control}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percent">Percentage (%)</SelectItem>
                          <SelectItem value="fixed">Fixed Amount ($)</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="discount_value">Discount Value</Label>
                  <Input
                    id="discount_value"
                    placeholder="25.00"
                    {...register("discount_value")}
                  />
                  {errors.discount_value && (
                    <p className="text-xs text-destructive">
                      {errors.discount_value.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="min_spend">Min Spend ($)</Label>
                  <Input
                    id="min_spend"
                    placeholder="0.00"
                    {...register("min_spend")}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="max_uses">Max Uses (Optional)</Label>
                  <Input
                    id="max_uses"
                    type="number"
                    min={1}
                    placeholder="Unlimited"
                    {...register("max_uses")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="expires_at">Expires At (Optional)</Label>
                  <Input
                    id="expires_at"
                    type="datetime-local"
                    {...register("expires_at")}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Controller
                  name="is_active"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      id="coupon_is_active"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                  )}
                />
                <Label htmlFor="coupon_is_active" className="cursor-pointer font-normal">
                  Active immediately
                </Label>
              </div>

              <Button type="submit" className="w-full" disabled={createCoupon.isPending}>
                {createCoupon.isPending ? "Creating..." : "Create Coupon"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent className="space-y-3">
        {isPending ? (
          <Skeleton className="h-20 w-full rounded-md" />
        ) : coupons.length === 0 ? (
          <EmptyState
            title="No promo coupons yet"
            description="Click 'Add Coupon' to create a discount code for customers."
          />
        ) : (
          coupons.map((coupon) => (
            <Card key={coupon.id} className="shadow-none">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-semibold text-primary">
                      {coupon.code}
                    </span>
                    <Badge variant={coupon.is_active ? "secondary" : "outline"}>
                      {coupon.is_active ? "Active" : "Inactive"}
                    </Badge>
                    <Badge variant="outline">
                      {coupon.discount_type === "percent"
                        ? `${coupon.discount_value}% off`
                        : `$${coupon.discount_value} off`}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Min spend: ${coupon.min_spend} · Used: {coupon.used_count}
                    {coupon.max_uses !== null ? ` / ${coupon.max_uses}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={toggleCoupon.isPending}
                    onClick={() =>
                      toggleCoupon.mutate(
                        { id: coupon.id, is_active: !coupon.is_active },
                        {
                          onSuccess: () =>
                            toast.success(
                              coupon.is_active ? "Coupon disabled" : "Coupon enabled"
                            ),
                        }
                      )
                    }
                  >
                    {coupon.is_active ? "Disable" : "Enable"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${coupon.code}`}
                    disabled={deleteCoupon.isPending}
                    onClick={() =>
                      deleteCoupon.mutate(coupon.id, {
                        onSuccess: () => toast.success("Coupon deleted"),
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
      </CardContent>
    </Card>
  );
}
