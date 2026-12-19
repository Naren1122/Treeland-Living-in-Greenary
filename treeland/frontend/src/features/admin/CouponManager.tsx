"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Tag } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/layout/EmptyState";
import { PaginationBar } from "@/components/layout/PaginationBar";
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

import { CmsItemActions } from "./CmsItemActions";
import {
  type AdminCoupon,
  useAdminCoupons,
  useCreateAdminCoupon,
  useDeleteAdminCoupon,
  useToggleCouponActive,
  useUpdateAdminCoupon,
} from "./useAdmin";

const COUPON_PAGE_SIZE = 5;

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

function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export function CouponManager() {
  const { data, isPending } = useAdminCoupons();
  const createCoupon = useCreateAdminCoupon();
  const updateCoupon = useUpdateAdminCoupon();
  const toggleCoupon = useToggleCouponActive();
  const deleteCoupon = useDeleteAdminCoupon();

  const [open, setOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<AdminCoupon | null>(null);
  const [page, setPage] = useState(1);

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

  const openCreate = () => {
    setEditingCoupon(null);
    reset({
      code: "",
      discount_type: "percent",
      discount_value: "15.00",
      min_spend: "0.00",
      max_uses: "",
      expires_at: "",
      is_active: true,
    });
    setOpen(true);
  };

  const openEdit = (coupon: AdminCoupon) => {
    setEditingCoupon(coupon);
    reset({
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      min_spend: coupon.min_spend,
      max_uses: coupon.max_uses !== null ? String(coupon.max_uses) : "",
      expires_at: toLocalDateTimeInput(coupon.expires_at),
      is_active: coupon.is_active,
    });
    setOpen(true);
  };

  const onSubmit = (values: CouponFormValues) => {
    const payload = {
      code: values.code.trim().toUpperCase(),
      discount_type: values.discount_type,
      discount_value: values.discount_value,
      min_spend: values.min_spend,
      max_uses: values.max_uses?.trim() ? Number(values.max_uses) : null,
      expires_at: values.expires_at?.trim()
        ? new Date(values.expires_at).toISOString()
        : null,
      is_active: values.is_active,
    };

    if (editingCoupon) {
      updateCoupon.mutate(
        { id: editingCoupon.id, data: payload },
        {
          onSuccess: () => {
            toast.success("Coupon updated!");
            setOpen(false);
            setEditingCoupon(null);
          },
          onError: () => toast.error("Could not update coupon."),
        }
      );
      return;
    }

    createCoupon.mutate(payload, {
      onSuccess: () => {
        toast.success("Coupon created!");
        reset();
        setOpen(false);
      },
      onError: () => toast.error("Could not create coupon. Check code uniqueness."),
    });
  };

  const coupons = data?.results ?? [];
  const totalPages = Math.max(1, Math.ceil(coupons.length / COUPON_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleCoupons = coupons.slice(
    (safePage - 1) * COUPON_PAGE_SIZE,
    safePage * COUPON_PAGE_SIZE
  );
  const isSaving = createCoupon.isPending || updateCoupon.isPending;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="flex items-center gap-2 font-serif text-2xl">
          <Tag className="h-5 w-5 text-primary" />
          Promo Coupons ({coupons.length})
        </CardTitle>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={
              <Button size="sm" onClick={openCreate}>
                <Plus className="mr-1.5 h-4 w-4" />
                Add Coupon
              </Button>
            }
          />
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">
                {editingCoupon ? `Edit ${editingCoupon.code}` : "New Promo Coupon"}
              </DialogTitle>
              <DialogDescription>
                {editingCoupon
                  ? "Update discount value, spend limit, or expiry."
                  : "Create a percentage or fixed-dollar discount code."}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="coupon_code">Code</Label>
                  <Input
                    id="coupon_code"
                    placeholder="SPRING15"
                    className="uppercase"
                    {...register("code")}
                  />
                  {errors.code && (
                    <p className="text-xs text-destructive">{errors.code.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="discount_type">Type</Label>
                  <Controller
                    name="discount_type"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={(val) => field.onChange(val)}
                      >
                        <SelectTrigger id="discount_type" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percent">Percent (%)</SelectItem>
                          <SelectItem value="fixed">Fixed ($)</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="discount_value">Discount Value</Label>
                  <Input id="discount_value" {...register("discount_value")} />
                  {errors.discount_value && (
                    <p className="text-xs text-destructive">
                      {errors.discount_value.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="min_spend">Min Spend ($)</Label>
                  <Input id="min_spend" {...register("min_spend")} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="max_uses">Max Uses (Optional)</Label>
                  <Input
                    id="max_uses"
                    type="number"
                    min="1"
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

              <Button type="submit" className="w-full" disabled={isSaving}>
                {isSaving
                  ? "Saving..."
                  : editingCoupon
                    ? "Save Changes"
                    : "Create Coupon"}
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
          visibleCoupons.map((coupon) => (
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

                <CmsItemActions
                  title={coupon.code}
                  isActive={coupon.is_active}
                  isUpdating={toggleCoupon.isPending}
                  isDeleting={deleteCoupon.isPending}
                  onEdit={() => openEdit(coupon)}
                  onToggleActive={() =>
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
                  onDelete={() =>
                    deleteCoupon.mutate(coupon.id, {
                      onSuccess: () => toast.success("Coupon deleted"),
                    })
                  }
                />
              </CardContent>
            </Card>
          ))
        )}

        <PaginationBar
          page={safePage}
          totalCount={coupons.length}
          pageSize={COUPON_PAGE_SIZE}
          onPageChange={setPage}
        />
      </CardContent>
    </Card>
  );
}
