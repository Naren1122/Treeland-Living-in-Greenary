"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Bell } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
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
import { Label } from "@/components/ui/label";
import { useMe } from "@/features/auth/useAuth";
import { getApiErrorMessage } from "@/lib/api-client";

import { useBackInStockSubscribe } from "./useNotifications";

const backInStockSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

type BackInStockFormValues = z.infer<typeof backInStockSchema>;

interface BackInStockModalProps {
  variantId: string;
  productTitle: string;
  variantLabel: string;
}

export function BackInStockModal({
  variantId,
  productTitle,
  variantLabel,
}: BackInStockModalProps) {
  const [open, setOpen] = useState(false);
  const { data: me } = useMe();
  const subscribe = useBackInStockSubscribe();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BackInStockFormValues>({
    resolver: zodResolver(backInStockSchema),
    values: { email: me?.email ?? "" },
  });

  const onSubmit = (values: BackInStockFormValues) => {
    subscribe.mutate(
      { variant_id: variantId, email: values.email },
      {
        onSuccess: () => {
          toast.success(`We'll email you as soon as ${productTitle} is back in stock.`);
          setOpen(false);
          reset();
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Could not save your alert. Please try again."));
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button type="button" variant="secondary" className="gap-2">
            <Bell className="h-4 w-4" />
            Notify Me
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Back-in-Stock Alert</DialogTitle>
          <DialogDescription>
            Enter your email to be notified when{" "}
            <span className="font-medium text-foreground">
              {productTitle} ({variantLabel})
            </span>{" "}
            is restocked.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="back-in-stock-email">Email Address</Label>
            <Input
              id="back-in-stock-email"
              type="email"
              placeholder="you@example.com"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="submit" disabled={subscribe.isPending}>
              {subscribe.isPending ? "Saving..." : "Notify Me When Available"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
