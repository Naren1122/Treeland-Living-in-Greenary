"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import type { Lookbook, LookbookPin } from "@/features/storefront/useStorefront";
import { getApiErrorMessage } from "@/lib/api-client";

import {
  useAdminProducts,
  useCreateAdminLookbookPin,
  useDeleteAdminLookbookPin,
  useUpdateAdminLookbookPin,
} from "./useAdmin";

interface LookbookPinsDialogProps {
  lookbook: Lookbook | undefined;
  onClose: () => void;
}

export function LookbookPinsDialog({ lookbook, onClose }: LookbookPinsDialogProps) {
  const { data: productsData } = useAdminProducts({
    pageSize: 100,
    enabled: Boolean(lookbook),
  });
  const createPin = useCreateAdminLookbookPin();
  const updatePin = useUpdateAdminLookbookPin();
  const deletePin = useDeleteAdminLookbookPin();

  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [pinProductId, setPinProductId] = useState("");
  const [pinX, setPinX] = useState("50.00");
  const [pinY, setPinY] = useState("50.00");
  const [pinLabel, setPinLabel] = useState("");

  const products = productsData?.results ?? [];

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setPinX(x.toFixed(2));
    setPinY(y.toFixed(2));
  };

  const resetPinForm = () => {
    setEditingPinId(null);
    setPinProductId("");
    setPinX("50.00");
    setPinY("50.00");
    setPinLabel("");
  };

  const startEditPin = (pin: LookbookPin) => {
    setEditingPinId(pin.id);
    setPinProductId(pin.product_id);
    setPinX(pin.x_percent);
    setPinY(pin.y_percent);
    setPinLabel(pin.label ?? "");
  };

  const handleSubmitPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookbook || !pinProductId) {
      toast.error("Please select a product for this pin");
      return;
    }

    if (editingPinId) {
      updatePin.mutate(
        {
          id: editingPinId,
          data: {
            product: pinProductId,
            x_percent: pinX,
            y_percent: pinY,
            label: pinLabel.trim(),
          },
        },
        {
          onSuccess: () => {
            toast.success("Hotspot pin updated");
            resetPinForm();
          },
          onError: (err) => toast.error(getApiErrorMessage(err, "Failed to update pin")),
        }
      );
      return;
    }

    createPin.mutate(
      {
        lookbook: lookbook.id,
        product: pinProductId,
        x_percent: pinX,
        y_percent: pinY,
        label: pinLabel.trim(),
      },
      {
        onSuccess: () => {
          toast.success("Hotspot pin added");
          resetPinForm();
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Failed to add pin")),
      }
    );
  };

  const isSaving = createPin.isPending || updatePin.isPending;

  return (
    <Dialog
      open={Boolean(lookbook)}
      onOpenChange={(open) => {
        if (!open) {
          resetPinForm();
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Manage Hotspot Pins — {lookbook?.title}</DialogTitle>
          <DialogDescription>
            Click anywhere on the image to position the hotspot dot, then pick a plant.
          </DialogDescription>
        </DialogHeader>

        {lookbook && (
          <div className="space-y-4">
            <div
              onClick={handleImageClick}
              className="relative aspect-[16/10] w-full cursor-crosshair overflow-hidden rounded-lg border bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lookbook.image_url}
                alt={lookbook.title}
                className="h-full w-full object-cover"
              />

              {lookbook.pins.map((pin) => (
                <span
                  key={pin.id}
                  title={pin.product_title}
                  style={{ left: `${pin.x_percent}%`, top: `${pin.y_percent}%` }}
                  className={`absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ${
                    editingPinId === pin.id ? "bg-amber-500" : "bg-primary"
                  }`}
                />
              ))}

              <span
                style={{ left: `${pinX}%`, top: `${pinY}%` }}
                className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-accent ring-4 ring-accent/30"
              />
            </div>

            <form onSubmit={handleSubmitPin} className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1 sm:col-span-2">
                <Label>Product</Label>
                <Select
                  value={pinProductId}
                  onValueChange={(val) => setPinProductId(val ?? "")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose plant..." />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="pin-label">Label (optional)</Label>
                <Input
                  id="pin-label"
                  placeholder="Corner"
                  value={pinLabel}
                  onChange={(e) => setPinLabel(e.target.value)}
                />
              </div>

              <div className="flex items-end gap-1.5">
                <Button type="submit" className="flex-1" disabled={isSaving}>
                  {isSaving
                    ? "Saving..."
                    : editingPinId
                      ? `Save (${pinX}%, ${pinY}%)`
                      : `Add (${pinX}%, ${pinY}%)`}
                </Button>
                {editingPinId && (
                  <Button type="button" variant="ghost" size="sm" onClick={resetPinForm}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>

            {lookbook.pins.length > 0 && (
              <div className="space-y-2 border-t pt-3">
                <p className="text-xs font-medium text-muted-foreground uppercase">
                  Existing Pins
                </p>
                {lookbook.pins.map((pin) => (
                  <div
                    key={pin.id}
                    className={`flex items-center justify-between rounded border px-3 py-2 text-sm ${
                      editingPinId === pin.id ? "border-primary bg-primary/5" : ""
                    }`}
                  >
                    <span>
                      <strong>{pin.product_title}</strong>
                      {pin.label ? ` · ${pin.label}` : ""} ({pin.x_percent}%,{" "}
                      {pin.y_percent}%)
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Edit ${pin.product_title} pin`}
                        onClick={() => startEditPin(pin)}
                      >
                        <Pencil className="h-4 w-4 text-muted-foreground" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Remove ${pin.product_title} pin`}
                        disabled={deletePin.isPending}
                        onClick={() =>
                          deletePin.mutate(pin.id, {
                            onSuccess: () => {
                              if (editingPinId === pin.id) resetPinForm();
                              toast.success("Pin removed");
                            },
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
