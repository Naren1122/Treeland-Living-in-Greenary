"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { addressSchema, type AddressValues } from "./schemas";
import { useAddresses, useCreateAddress, useDeleteAddress } from "./useAuth";

export function AddressBook() {
  const { data, isLoading } = useAddresses();
  const createAddress = useCreateAddress();
  const deleteAddress = useDeleteAddress();
  const {
    register,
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
          {isLoading && <p className="text-sm text-muted-foreground">Loading addresses...</p>}
          {!isLoading && data?.results.length === 0 && (
            <p className="text-sm text-muted-foreground">No saved addresses yet.</p>
          )}
          {data?.results.map((addr) => (
            <div
              key={addr.id}
              className="flex items-start justify-between rounded-md border p-3 text-sm"
            >
              <div>
                <div className="flex items-center gap-2 font-medium">
                  {addr.full_name}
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
                onClick={() =>
                  deleteAddress.mutate(addr.id, {
                    onSuccess: () => toast.success("Address deleted"),
                  })
                }
              >
                Delete
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-2xl">Add New Address</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="full_name">Full Name</Label>
                <Input id="full_name" {...register("full_name")} />
                {errors.full_name && <p className="text-xs text-destructive">Required</p>}
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" {...register("phone")} />
                {errors.phone && <p className="text-xs text-destructive">Required</p>}
              </div>
            </div>
            <div>
              <Label htmlFor="street_line_1">Street Line 1</Label>
              <Input id="street_line_1" {...register("street_line_1")} />
              {errors.street_line_1 && <p className="text-xs text-destructive">Required</p>}
            </div>
            <div>
              <Label htmlFor="street_line_2">Street Line 2 (Optional)</Label>
              <Input id="street_line_2" {...register("street_line_2")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="city">City</Label>
                <Input id="city" {...register("city")} />
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <Input id="state" {...register("state")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="postal_code">Postal Code</Label>
                <Input id="postal_code" {...register("postal_code")} />
              </div>
              <div>
                <Label htmlFor="country">Country</Label>
                <Input id="country" {...register("country")} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register("is_default")} />
              Set as default address
            </label>
            <Button type="submit" className="w-full" disabled={createAddress.isPending}>
              {createAddress.isPending ? "Saving..." : "Save Address"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}