"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { CategoryTree } from "@/features/catalog/types";
import { useCategoryTree } from "@/features/catalog/useProducts";
import { type Banner, useActiveBanners } from "@/features/storefront/useStorefront";
import { getApiErrorMessage } from "@/lib/api-client";

import { CmsItemActions } from "./CmsItemActions";
import { ImageUploadField } from "./ImageUploadField";
import {
  useAdminBanners,
  useCreateAdminBanner,
  useDeleteAdminBanner,
  useUpdateAdminBanner,
} from "./useAdmin";

const BANNER_PAGE_SIZE = 4;

const bannerSchema = z.object({
  title: z.string().min(2, "Title is required"),
  subtitle: z.string().optional(),
  cta_text: z.string().min(1, "CTA text is required"),
  category: z.string().optional(),
  discount_percent: z.string().optional(),
  ends_at: z
    .string()
    .refine((val) => !val || new Date(val).getTime() > Date.now(), {
      message: "Sale end date must be in the future",
    })
    .optional(),
  display_order: z.number().min(0),
  is_active: z.boolean(),
});

type BannerFormValues = z.infer<typeof bannerSchema>;

function flattenCategories(nodes: CategoryTree[]): Array<{ id: string; name: string }> {
  const flat: Array<{ id: string; name: string }> = [];
  for (const node of nodes) {
    flat.push({ id: node.id, name: node.name });
    if (node.children?.length) {
      flat.push(...flattenCategories(node.children as unknown as CategoryTree[]));
    }
  }
  return flat;
}

function toLocalDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export function BannerManager() {
  const { data: bannersData, isPending } = useAdminBanners();
  const { data: categoryTree } = useCategoryTree();
  const createBanner = useCreateAdminBanner();
  const updateBanner = useUpdateAdminBanner();
  const deleteBanner = useDeleteAdminBanner();

  const [open, setOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [page, setPage] = useState(1);

  const categories = useMemo(
    () => flattenCategories((categoryTree ?? []) as unknown as CategoryTree[]),
    [categoryTree]
  );

  const [minDateTimeLocal] = useState(() =>
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16)
  );

  const form = useForm<BannerFormValues>({
    resolver: zodResolver(bannerSchema),
    defaultValues: {
      title: "",
      subtitle: "",
      cta_text: "Shop Now",
      category: "all",
      discount_percent: "15",
      ends_at: "",
      display_order: 0,
      is_active: true,
    },
  });

  const openCreate = () => {
    setEditingBanner(null);
    setImageFile(null);
    form.reset({
      title: "",
      subtitle: "",
      cta_text: "Shop Now",
      category: "all",
      discount_percent: "15",
      ends_at: "",
      display_order: 0,
      is_active: true,
    });
    setOpen(true);
  };

  const openEdit = (banner: Banner) => {
    setEditingBanner(banner);
    setImageFile(null);
    form.reset({
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      cta_text: banner.cta_text || "Shop Now",
      category: banner.category || "all",
      discount_percent: banner.discount_percent ?? "0",
      ends_at: toLocalDateTimeInput(banner.ends_at),
      display_order: banner.display_order ?? 0,
      is_active: Boolean(banner.is_active),
    });
    setOpen(true);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setEditingBanner(null);
      setImageFile(null);
    }
  };

  const banners = useActiveBanners(bannersData?.results ?? []);
  const totalPages = Math.max(1, Math.ceil(banners.length / BANNER_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleBanners = banners.slice(
    (safePage - 1) * BANNER_PAGE_SIZE,
    safePage * BANNER_PAGE_SIZE
  );
  const isSaving = createBanner.isPending || updateBanner.isPending;

  const handleSubmit = (values: BannerFormValues) => {
    if (!editingBanner && !imageFile) {
      toast.error("Please select a banner image from your device");
      return;
    }

    const selectedCategory =
      values.category && values.category !== "all" ? values.category : null;

    const payload = {
      title: values.title,
      subtitle: values.subtitle || "",
      cta_text: values.cta_text,
      category: selectedCategory,
      discount_percent: values.discount_percent || "0",
      ends_at: values.ends_at ? new Date(values.ends_at).toISOString() : null,
      display_order: values.display_order,
      is_active: values.is_active,
      ...(imageFile ? { image: imageFile } : {}),
    };

    if (editingBanner) {
      updateBanner.mutate(
        { id: editingBanner.id, data: payload },
        {
          onSuccess: () => {
            toast.success("Banner updated");
            handleOpenChange(false);
          },
          onError: (err) => toast.error(getApiErrorMessage(err, "Failed to update banner")),
        }
      );
      return;
    }

    createBanner.mutate(payload, {
      onSuccess: () => {
        toast.success("Banner added to homepage");
        handleOpenChange(false);
        form.reset();
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Failed to create banner")),
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="font-serif text-xl text-primary">
            Hero Banners &amp; Flash Sales ({banners.length})
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Manage homepage carousel slides, category/storewide promos, and auto-expiring timers.
          </p>
        </div>
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogTrigger
            render={
              <Button size="sm" onClick={openCreate}>
                <Plus className="mr-1.5 h-4 w-4" />
                Add Banner
              </Button>
            }
          />
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editingBanner ? `Edit Banner — ${editingBanner.title}` : "New Hero Banner"}
              </DialogTitle>
              <DialogDescription>
                Applies to All Products or a chosen Category. Expired banners are automatically removed.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="banner-title">Title</Label>
                <Input
                  id="banner-title"
                  placeholder="Spring Botanical Sale"
                  {...form.register("title")}
                />
                {form.formState.errors.title && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.title.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="banner-subtitle">Subtitle</Label>
                <Input
                  id="banner-subtitle"
                  placeholder="15% off curated indoor plants this week"
                  {...form.register("subtitle")}
                />
              </div>

              <ImageUploadField
                id="banner-image-file"
                label={editingBanner ? "Replace Banner Image (optional)" : "Banner Image"}
                file={imageFile}
                onChange={setImageFile}
                required={!editingBanner}
                helperText="Choose a JPG, PNG, or WebP image from your device."
              />

              <div className="space-y-1.5">
                <Label>Sale Scope (Category or All Products)</Label>
                <Controller
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <Select
                      value={field.value || "all"}
                      onValueChange={(val) => field.onChange(val ?? "all")}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="All Products" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Products</SelectItem>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="banner-cta-text">Button Text</Label>
                  <Input id="banner-cta-text" {...form.register("cta_text")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="banner-ends">Countdown Ends At (optional)</Label>
                  <Input
                    id="banner-ends"
                    type="datetime-local"
                    min={minDateTimeLocal}
                    {...form.register("ends_at")}
                  />
                  {form.formState.errors.ends_at && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.ends_at.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="banner-discount">Discount %</Label>
                <Input
                  id="banner-discount"
                  type="number"
                  min="0"
                  max="95"
                  {...form.register("discount_percent")}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <Controller
                    control={form.control}
                    name="is_active"
                    render={({ field }) => (
                      <Checkbox
                        id="banner-active"
                        checked={field.value}
                        onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                      />
                    )}
                  />
                  <Label htmlFor="banner-active">Active on homepage</Label>
                </div>
                <Button type="submit" disabled={isSaving}>
                  {isSaving
                    ? "Saving..."
                    : editingBanner
                      ? "Save Changes"
                      : "Save Banner"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent className="space-y-3">
        {isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : banners.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No active banners. Add one to show the promo popup and carousel.
          </p>
        ) : (
          visibleBanners.map((banner) => (
            <div
              key={banner.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{banner.title}</span>
                  <Badge variant={banner.is_active ? "secondary" : "outline"}>
                    {banner.is_active ? "Active" : "Hidden"}
                  </Badge>
                  <Badge variant="outline">
                    {banner.category_name || "All Products"}
                  </Badge>
                  {banner.discount_percent && parseFloat(banner.discount_percent) > 0 && (
                    <Badge variant="outline">
                      {Math.round(parseFloat(banner.discount_percent))}% OFF
                    </Badge>
                  )}
                </div>
                {banner.ends_at && (
                  <p className="text-xs text-muted-foreground">
                    Timer ends: {new Date(banner.ends_at).toLocaleString()}
                  </p>
                )}
              </div>

              <CmsItemActions
                title={banner.title}
                isActive={Boolean(banner.is_active)}
                isUpdating={updateBanner.isPending}
                isDeleting={deleteBanner.isPending}
                onEdit={() => openEdit(banner)}
                onToggleActive={() =>
                  updateBanner.mutate(
                    { id: banner.id, data: { is_active: !banner.is_active } },
                    { onSuccess: () => toast.success("Banner updated") }
                  )
                }
                onDelete={() =>
                  deleteBanner.mutate(banner.id, {
                    onSuccess: () => toast.success("Banner deleted"),
                  })
                }
              />
            </div>
          ))
        )}

        <PaginationBar
          page={safePage}
          totalCount={banners.length}
          pageSize={BANNER_PAGE_SIZE}
          onPageChange={setPage}
        />
      </CardContent>
    </Card>
  );
}
