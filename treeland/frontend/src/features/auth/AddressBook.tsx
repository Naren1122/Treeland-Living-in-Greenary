"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { EmptyState } from "@/components/layout/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import { addressSchema, type AddressValues } from "./schemas";
import { useAddresses, useCreateAddress, useDeleteAddress } from "./useAuth";

export function AddressBook() {
  const { data, isLoading } = useAddresses();
  const createAddress = useCreateAddress();
  const deleteAddress = useDeleteAddress();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: { is_default: false },
  });

  const onSubmit = (values: AddressValues) => {
    createAddress.mutate(values, {
      onSuccess: () => {
        toast.success("Address saved");
        reset();
      },
      onError: () => toast.error("Failed to save address"),
    });
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-2xl">Saved Addresses</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-md" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
          )}
          {!isLoading && data?.results.length === 0 && (
            <EmptyState
              title="No saved addresses yet"
              description="Add a shipping address using the form to speed up checkout."
            />
          )}
          {data?.results.map((addr) => (
            <Card key={addr.id} className="shadow-none">
              <CardContent className="flex flex-col gap-3 p-4 text-sm sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    <span>{addr.full_name}</span>
                    {addr.is_default && <Badge variant="secondary">Default</Badge>}
                  </div>
                  <p className="text-muted-foreground">
                    {addr.street_line_1}
                    {addr.street_line_2 ? `, ${addr.street_line_2}` : ""}
                  </p>
                  <p className="text-muted-foreground">
                    {addr.city}, {addr.state} {addr.postal_code}, {addr.country}
                  </p>
                  <p className="text-muted-foreground">{addr.phone}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="self-start sm:shrink-0"
                  onClick={() =>
                    deleteAddress.mutate(addr.id, {
                      onSuccess: () => toast.success("Address deleted"),
                    })
                  }
                >
                  Delete
                </Button>
              </CardContent>
            </Card>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-2xl">Add New Address</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="full_name">Full Name</Label>
                <Input id="full_name" {...register("full_name")} />
                {errors.full_name && <p className="text-xs text-destructive">Required</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" {...register("phone")} />
                {errors.phone && <p className="text-xs text-destructive">Required</p>}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="street_line_1">Street Line 1</Label>
              <Input id="street_line_1" {...register("street_line_1")} />
              {errors.street_line_1 && <p className="text-xs text-destructive">Required</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="street_line_2">Street Line 2 (Optional)</Label>
              <Input id="street_line_2" {...register("street_line_2")} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="city">City</Label>
                <Input id="city" {...register("city")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="state">State</Label>
                <Input id="state" {...register("state")} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="postal_code">Postal Code</Label>
                <Input id="postal_code" {...register("postal_code")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="country">Country</Label>
                <Input id="country" {...register("country")} />
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Controller
                name="is_default"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="is_default"
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                  />
                )}
              />
              <Label htmlFor="is_default" className="cursor-pointer font-normal">
                Set as default address
              </Label>
            </div>
            <Button type="submit" className="w-full" disabled={createAddress.isPending}>
              {createAddress.isPending ? "Saving..." : "Save Address"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
