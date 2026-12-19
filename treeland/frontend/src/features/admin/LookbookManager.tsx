"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImageIcon, MapPin, Plus } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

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
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api-client";

import { CmsItemActions } from "./CmsItemActions";
import { ImageUploadField } from "./ImageUploadField";
import { LookbookPinsDialog } from "./LookbookPinsDialog";
import {
  useAdminLookbooks,
  useCreateAdminLookbook,
  useDeleteAdminLookbook,
  useUpdateAdminLookbook,
} from "./useAdmin";

const lookbookSchema = z.object({
  title: z.string().min(2, "Title is required"),
  subtitle: z.string().optional(),
  display_order: z.number().min(0),
  is_active: z.boolean(),
});

type LookbookFormValues = z.infer<typeof lookbookSchema>;

const LOOKBOOK_PAGE_SIZE = 4;

export function LookbookManager() {
  const { data: lookbooksData, isPending } = useAdminLookbooks();
  const createLookbook = useCreateAdminLookbook();
  const updateLookbook = useUpdateAdminLookbook();
  const deleteLookbook = useDeleteAdminLookbook();

  const [open, setOpen] = useState(false);
  const [activeLookbookId, setActiveLookbookId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [beforeImageFile, setBeforeImageFile] = useState<File | null>(null);
  const [page, setPage] = useState(1);

  const form = useForm<LookbookFormValues>({
    resolver: zodResolver(lookbookSchema),
    defaultValues: {
      title: "",
      subtitle: "",
      display_order: 0,
      is_active: true,
    },
  });

  const lookbooks = lookbooksData?.results ?? [];
  const totalPages = Math.max(1, Math.ceil(lookbooks.length / LOOKBOOK_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleLookbooks = lookbooks.slice(
    (safePage - 1) * LOOKBOOK_PAGE_SIZE,
    safePage * LOOKBOOK_PAGE_SIZE
  );
  const activeLookbook = lookbooks.find((lb) => lb.id === activeLookbookId);

  const handleSubmit = (values: LookbookFormValues) => {
    if (!imageFile) {
      toast.error("Please select a lookbook image from your device");
      return;
    }

    createLookbook.mutate(
      {
        title: values.title,
        subtitle: values.subtitle || "",
        image: imageFile,
        before_image: beforeImageFile,
        display_order: values.display_order,
        is_active: values.is_active,
      },
      {
        onSuccess: () => {
          toast.success("Lookbook added");
          setOpen(false);
          setImageFile(null);
          setBeforeImageFile(null);
          form.reset();
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Failed to create lookbook")),
      }
    );
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="font-serif text-xl text-primary">
              Lookbooks &amp; Hotspot Pins
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Manage room scenes, before/after sliders, and clickable product pins.
            </p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger
              render={
                <Button size="sm">
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add Lookbook
                </Button>
              }
            />
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>New Lookbook</DialogTitle>
                <DialogDescription>
                  Add a styled room photo. Add a Before Image URL to turn it into a
                  Before/After comparison slider.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="lb-title">Title</Label>
                  <Input
                    id="lb-title"
                    placeholder="Living Room Jungle"
                    {...form.register("title")}
                  />
                  {form.formState.errors.title && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.title.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lb-subtitle">Subtitle</Label>
                  <Input
                    id="lb-subtitle"
                    placeholder="Tap any hotspot to shop the corner"
                    {...form.register("subtitle")}
                  />
                </div>

                <ImageUploadField
                  id="lb-image-file"
                  label="Main / After Image"
                  file={imageFile}
                  onChange={setImageFile}
                  required
                  helperText="Choose a room photo from your device."
                />

                <ImageUploadField
                  id="lb-before-file"
                  label="Before Image (optional)"
                  file={beforeImageFile}
                  onChange={setBeforeImageFile}
                  helperText="Leave empty for hotspot pins, or upload a Before photo for a Before/After slider."
                />

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <Controller
                      control={form.control}
                      name="is_active"
                      render={({ field }) => (
                        <Checkbox
                          id="lb-active"
                          checked={field.value}
                          onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                        />
                      )}
                    />
                    <Label htmlFor="lb-active">Active on homepage</Label>
                  </div>
                  <Button type="submit" disabled={createLookbook.isPending}>
                    {createLookbook.isPending ? "Saving..." : "Save Lookbook"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent className="space-y-3">
          {isPending ? (
            <Skeleton className="h-24 w-full" />
          ) : lookbooks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No lookbooks yet. Add one to enable the Lookbook or Before/After section.
            </p>
          ) : (
            visibleLookbooks.map((lb) => (
              <div
                key={lb.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{lb.title}</span>
                    <Badge variant={lb.is_active ? "secondary" : "outline"}>
                      {lb.is_active ? "Active" : "Hidden"}
                    </Badge>
                    {lb.before_image_url ? (
                      <Badge variant="outline" className="gap-1">
                        <ImageIcon className="h-3 w-3" />
                        Before/After
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1">
                        <MapPin className="h-3 w-3" />
                        {lb.pins.length} Pins
                      </Badge>
                    )}
                  </div>
                </div>

                <CmsItemActions
                  title={lb.title}
                  isActive={Boolean(lb.is_active)}
                  isUpdating={updateLookbook.isPending}
                  isDeleting={deleteLookbook.isPending}
                  onToggleActive={() =>
                    updateLookbook.mutate(
                      { id: lb.id, data: { is_active: !lb.is_active } },
                      { onSuccess: () => toast.success("Lookbook updated") }
                    )
                  }
                  onDelete={() =>
                    deleteLookbook.mutate(lb.id, {
                      onSuccess: () => toast.success("Lookbook deleted"),
                    })
                  }
                  extra={
                    !lb.before_image_url ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setActiveLookbookId(lb.id)}
                      >
                        <MapPin className="mr-1 h-3.5 w-3.5" />
                        Pins
                      </Button>
                    ) : null
                  }
                />
              </div>
            ))
          )}

          <PaginationBar
            page={safePage}
            totalCount={lookbooks.length}
            pageSize={LOOKBOOK_PAGE_SIZE}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      <LookbookPinsDialog
        lookbook={activeLookbook}
        onClose={() => setActiveLookbookId(null)}
      />
    </>
  );
}
