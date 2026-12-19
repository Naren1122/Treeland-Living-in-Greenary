"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, Pencil } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { PaginationBar } from "@/components/layout/PaginationBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Address } from "@/features/auth/types";
import { useUpdateAddress } from "@/features/auth/useAuth";
import { getApiErrorMessage } from "@/lib/api-client";

const addressEditSchema = z.object({
  full_name: z.string().min(2, "Full name is required"),
  phone: z.string().min(5, "Phone number is required"),
  street_line_1: z.string().min(3, "Street address is required"),
  street_line_2: z.string().optional(),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  postal_code: z.string().min(2, "Postal code is required"),
  country: z.string().min(2, "Country is required"),
});

type AddressEditValues = z.infer<typeof addressEditSchema>;

interface SavedAddressSelectorProps {
  addresses: Address[];
  selectedId: string | null;
  onSelect: (address: Address) => void;
}

const ADDRESS_PAGE_SIZE = 4;

export function SavedAddressSelector({
  addresses,
  selectedId,
  onSelect,
}: SavedAddressSelectorProps) {
  const updateAddress = useUpdateAddress();
  const [editing, setEditing] = useState<Address | null>(null);
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(addresses.length / ADDRESS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleAddresses = addresses.slice(
    (safePage - 1) * ADDRESS_PAGE_SIZE,
    safePage * ADDRESS_PAGE_SIZE
  );

  const form = useForm<AddressEditValues>({
    resolver: zodResolver(addressEditSchema),
    defaultValues: {
      full_name: "",
      phone: "",
      street_line_1: "",
      street_line_2: "",
      city: "",
      state: "",
      postal_code: "",
      country: "Nepal",
    },
  });

  if (addresses.length === 0) return null;

  const openEdit = (addr: Address) => {
    setEditing(addr);
    form.reset({
      full_name: addr.full_name,
      phone: addr.phone,
      street_line_1: addr.street_line_1,
      street_line_2: addr.street_line_2 ?? "",
      city: addr.city,
      state: addr.state,
      postal_code: addr.postal_code,
      country: addr.country,
    });
  };

  const handleSaveEdit = (values: AddressEditValues) => {
    if (!editing) return;
    updateAddress.mutate(
      {
        id: editing.id,
        data: {
          ...values,
          street_line_2: values.street_line_2 ?? "",
        },
      },
      {
        onSuccess: (updated) => {
          toast.success("Address updated");
          onSelect(updated);
          setEditing(null);
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Failed to update address")),
      }
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        <MapPin className="h-3.5 w-3.5 text-primary" />
        Saved Addresses
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {visibleAddresses.map((addr) => {
          const isSelected = selectedId === addr.id;
          return (
            <div
              key={addr.id}
              onClick={() => onSelect(addr)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(addr);
                }
              }}
              className={`group relative cursor-pointer rounded-xl border p-3 text-left text-xs transition-all ${
                isSelected
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border bg-muted/20 hover:border-primary/40 hover:bg-muted/40"
              }`}
            >
              <div className="mb-1 flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-semibold text-foreground">
                    {addr.full_name}
                  </span>
                  {addr.is_default && (
                    <Badge variant="secondary" className="text-[10px]">
                      Default
                    </Badge>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Edit ${addr.full_name} address`}
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(addr);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
                </Button>
              </div>
              <p className="truncate text-muted-foreground">
                {addr.street_line_1}
                {addr.street_line_2 ? `, ${addr.street_line_2}` : ""}
              </p>
              <p className="truncate text-muted-foreground">
                {addr.city}, {addr.state} {addr.postal_code} · {addr.country}
              </p>
              <p className="mt-0.5 text-muted-foreground">{addr.phone}</p>
            </div>
          );
        })}
      </div>

      <PaginationBar
        page={safePage}
        totalCount={addresses.length}
        pageSize={ADDRESS_PAGE_SIZE}
        onPageChange={setPage}
      />

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Saved Address</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSaveEdit)} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="edit-addr-name">Full Name</Label>
                <Input id="edit-addr-name" {...form.register("full_name")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-addr-phone">Phone</Label>
                <Input id="edit-addr-phone" {...form.register("phone")} />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-addr-s1">Street Address</Label>
              <Input id="edit-addr-s1" {...form.register("street_line_1")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-addr-s2">Apartment / Landmark</Label>
              <Input id="edit-addr-s2" {...form.register("street_line_2")} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="edit-addr-city">City</Label>
                <Input id="edit-addr-city" {...form.register("city")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-addr-state">State / Province</Label>
                <Input id="edit-addr-state" {...form.register("state")} />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="edit-addr-postal">Postal Code</Label>
                <Input id="edit-addr-postal" {...form.register("postal_code")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-addr-country">Country</Label>
                <Input id="edit-addr-country" {...form.register("country")} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateAddress.isPending}>
                {updateAddress.isPending ? "Saving..." : "Save Address"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
