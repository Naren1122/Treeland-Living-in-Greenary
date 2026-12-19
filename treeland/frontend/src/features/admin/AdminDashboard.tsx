"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Palette, Pencil, Plus, Search, Trash2, Upload, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/layout/EmptyState";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategoryTree } from "@/features/catalog/useProducts";

import { CouponManager } from "./CouponManager";
import { OrderManager } from "./OrderManager";
import { StorefrontManager } from "./StorefrontManager";
import {
  type AdminProduct,
  useAdminProducts,
  useCreateAdminProduct,
  useDeleteAdminProduct,
  useToggleProductActive,
  useUpdateAdminProduct,
} from "./useAdmin";

const POT_COLOR_PRESETS = [
  { name: "Terracotta", hex: "#C86D51" },
  { name: "Forest Green", hex: "#1E3A2F" },
  { name: "Sage", hex: "#6B8E78" },
  { name: "Cream", hex: "#EDE8DF" },
  { name: "Sand", hex: "#D6C3A5" },
  { name: "Charcoal", hex: "#2C2C2C" },
  { name: "Slate", hex: "#5A6B7C" },
  { name: "Blush", hex: "#D9A79C" },
] as const;

const productSchema = z.object({
  title: z.string().min(2, "Title is required"),
  slug: z.string().min(2, "Slug is required"),
  description: z.string().min(5, "Description is required"),
  care_guide: z.string().optional(),
  category: z.string().min(1, "Category is required"),
  pet_friendly: z.boolean(),
  light_level: z.enum(["low", "medium", "bright"]),
  is_active: z.boolean(),
  sku: z.string().min(2, "SKU is required"),
  pot_color: z.string().min(1, "Pot color is required"),
  pot_color_hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Valid hex color required"),
  size: z.enum(["small", "medium", "large"]),
  price: z.string().min(1, "Price is required"),
  compare_at_price: z.string().optional(),
  stock_qty: z.number().min(0),
});

type ProductFormValues = z.infer<typeof productSchema>;

function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

const ADMIN_PAGE_SIZE = 6;

export function AdminDashboard() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data: productsData, isPending } = useAdminProducts({
    page,
    pageSize: ADMIN_PAGE_SIZE,
    search,
  });
  const { data: categories } = useCategoryTree();
  const createProduct = useCreateAdminProduct();
  const updateProduct = useUpdateAdminProduct();
  const toggleActive = useToggleProductActive();
  const deleteProduct = useDeleteAdminProduct();

  const [open, setOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const flatCategories = useMemo(() => {
    if (!categories) return [];
    return categories.flatMap((cat) => [
      { id: cat.id, name: cat.name },
      ...((cat.children as unknown as Array<{ id: string; name: string }>) ?? []).map(
        (child) => ({ id: child.id, name: `${cat.name} / ${child.name}` })
      ),
    ]);
  }, [categories]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      pet_friendly: false,
      light_level: "medium",
      is_active: true,
      pot_color: "Terracotta",
      pot_color_hex: "#C86D51",
      size: "medium",
      price: "",
      compare_at_price: "",
      stock_qty: 10,
    },
  });

  const currentColor = watch("pot_color");
  const currentHex = watch("pot_color_hex");

  const clearSelectedFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    reset({
      title: "",
      slug: "",
      description: "",
      care_guide: "",
      category: "",
      pet_friendly: false,
      light_level: "medium",
      is_active: true,
      sku: "",
      pot_color: "Terracotta",
      pot_color_hex: "#C86D51",
      size: "medium",
      price: "",
      compare_at_price: "",
      stock_qty: 10,
    });
    clearSelectedFile();
    setOpen(true);
  };

  const openEditModal = (product: AdminProduct) => {
    const firstVariant = product.variants[0];
    setEditingProduct(product);
    reset({
      title: product.title,
      slug: product.slug,
      description: product.description ?? "",
      care_guide: product.care_guide ?? "",
      category: product.category ?? "",
      pet_friendly: Boolean(product.pet_friendly),
      light_level: product.light_level ?? "medium",
      is_active: product.is_active ?? true,
      sku: firstVariant?.sku ?? "",
      pot_color: firstVariant?.pot_color ?? "Terracotta",
      pot_color_hex: firstVariant?.pot_color_hex ?? "#C86D51",
      size: firstVariant?.size ?? "medium",
      price: firstVariant?.price ?? "",
      compare_at_price: firstVariant?.compare_at_price ?? "",
      stock_qty: firstVariant?.stock_qty ?? 10,
    });
    clearSelectedFile();
    setOpen(true);
  };

  const onSubmit = (values: ProductFormValues) => {
    const payload = {
      ...values,
      compare_at_price: values.compare_at_price?.trim() || null,
      image: selectedFile,
    };
    if (editingProduct) {
      updateProduct.mutate(
        { originalSlug: editingProduct.slug, payload },
        {
          onSuccess: () => {
            toast.success("Plant updated!");
            setEditingProduct(null);
            reset();
            clearSelectedFile();
            setOpen(false);
          },
          onError: () => toast.error("Failed to update plant. Check slug/SKU uniqueness."),
        }
      );
      return;
    }

    createProduct.mutate(payload, {
      onSuccess: () => {
        toast.success("Plant created!");
        reset();
        clearSelectedFile();
        setOpen(false);
      },
      onError: () => toast.error("Failed to create plant. Check slug/SKU uniqueness."),
    });
  };

  const isSaving = createProduct.isPending || updateProduct.isPending;
  const existingImage = editingProduct?.media.find((m) => m.media_type === "image");

  const products = productsData?.results ?? [];
  const activeCount = products.filter((p) => p.is_active).length;

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        description="Manage Treeland plants, variants, and catalog visibility."
        actions={
          <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
              setOpen(nextOpen);
              if (!nextOpen) setEditingProduct(null);
            }}
          >
            <DialogTrigger
              render={
                <Button onClick={openCreateModal}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Plant
                </Button>
              }
            />
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">
                  {editingProduct ? "Edit Plant" : "Add New Plant"}
                </DialogTitle>
                <DialogDescription>
                  {editingProduct
                    ? "Update plant details, primary variant, or upload a new photo."
                    : "Create a product with its initial pot variant and photo."}
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      {...register("title", {
                        onChange: (e) => setValue("slug", toSlug(e.target.value)),
                      })}
                    />
                    {errors.title && (
                      <p className="text-xs text-destructive">{errors.title.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="slug">Slug</Label>
                    <Input id="slug" {...register("slug")} />
                    {errors.slug && (
                      <p className="text-xs text-destructive">{errors.slug.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Controller
                      name="category"
                      control={control}
                      render={({ field }) => (
                        <Select value={field.value ?? ""} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            {flatCategories.map((cat) => (
                              <SelectItem key={cat.id} value={cat.id}>
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.category && (
                      <p className="text-xs text-destructive">{errors.category.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label>Light Level</Label>
                    <Controller
                      name="light_level"
                      control={control}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low Light</SelectItem>
                            <SelectItem value="medium">Medium Light</SelectItem>
                            <SelectItem value="bright">Bright Indirect</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="description">Description</Label>
                  <Input id="description" {...register("description")} />
                  {errors.description && (
                    <p className="text-xs text-destructive">{errors.description.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="care_guide">Care Guide (Optional)</Label>
                  <Input id="care_guide" {...register("care_guide")} />
                </div>

                <Separator />
                <p className="text-sm font-medium">Initial Variant & Photo</p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="sku">SKU</Label>
                    <Input id="sku" placeholder="MON-MED-01" {...register("sku")} />
                    {errors.sku && (
                      <p className="text-xs text-destructive">{errors.sku.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="stock_qty">Stock Qty</Label>
                    <Input
                      id="stock_qty"
                      type="number"
                      min={0}
                      {...register("stock_qty", { valueAsNumber: true })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="price">Price ($)</Label>
                    <Input id="price" placeholder="39.00" {...register("price")} />
                    {errors.price && (
                      <p className="text-xs text-destructive">{errors.price.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="compare_at_price">Compare-at Price ($)</Label>
                    <Input
                      id="compare_at_price"
                      placeholder="49.00 (optional sale)"
                      {...register("compare_at_price")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Pot Color</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="pot_color"
                        placeholder="Terracotta"
                        {...register("pot_color")}
                        className="flex-1"
                      />
                      <Popover open={paletteOpen} onOpenChange={setPaletteOpen}>
                        <PopoverTrigger
                          render={
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label="Open color palette"
                              className="shrink-0 gap-2"
                            />
                          }
                        >
                          <span
                            className="inline-block h-3.5 w-3.5 rounded-full border"
                            style={{ backgroundColor: currentHex }}
                          />
                          <Palette className="h-4 w-4" />
                        </PopoverTrigger>
                        <PopoverContent className="w-60 space-y-3 p-3" align="end">
                          <p className="text-xs font-medium text-muted-foreground">
                            Preset Pot Colors
                          </p>
                          <div className="grid grid-cols-4 gap-2">
                            {POT_COLOR_PRESETS.map((preset) => (
                              <button
                                key={preset.hex}
                                type="button"
                                title={`${preset.name} (${preset.hex})`}
                                onClick={() => {
                                  setValue("pot_color", preset.name, { shouldValidate: true });
                                  setValue("pot_color_hex", preset.hex, { shouldValidate: true });
                                  setPaletteOpen(false);
                                }}
                                className={`flex h-9 w-full items-center justify-center rounded-md border transition hover:scale-105 ${
                                  currentHex.toLowerCase() === preset.hex.toLowerCase()
                                    ? "ring-2 ring-primary ring-offset-1"
                                    : ""
                                }`}
                                style={{ backgroundColor: preset.hex }}
                              >
                                <span className="sr-only">{preset.name}</span>
                              </button>
                            ))}
                          </div>
                          <Separator />
                          <div className="flex items-center justify-between gap-2">
                            <Label htmlFor="custom_color_picker" className="text-xs">
                              Custom ({currentColor || currentHex})
                            </Label>
                            <input
                              id="custom_color_picker"
                              type="color"
                              value={/^#[0-9A-Fa-f]{6}$/.test(currentHex) ? currentHex : "#C86D51"}
                              onChange={(e) =>
                                setValue("pot_color_hex", e.target.value, {
                                  shouldValidate: true,
                                })
                              }
                              className="h-7 w-10 cursor-pointer rounded border bg-transparent p-0.5"
                            />
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                    {errors.pot_color && (
                      <p className="text-xs text-destructive">{errors.pot_color.message}</p>
                    )}
                    {errors.pot_color_hex && (
                      <p className="text-xs text-destructive">{errors.pot_color_hex.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label>Pot Size</Label>
                    <Controller
                      name="size"
                      control={control}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="small">Small</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="large">Large</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Plant Photo (Browse from device)</Label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      setSelectedFile(file);
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      {selectedFile ? "Change Photo" : "Browse from device"}
                    </Button>
                    {selectedFile && (
                      <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-2.5 py-1 text-xs">
                        <span className="max-w-44 truncate">{selectedFile.name}</span>
                        <button
                          type="button"
                          aria-label="Remove selected photo"
                          onClick={clearSelectedFile}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  {(previewUrl || existingImage?.url) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl ?? existingImage?.url}
                      alt="Selected plant preview"
                      className="h-24 w-20 rounded-md border object-cover"
                    />
                  )}
                </div>

                <div className="flex flex-wrap gap-6 pt-1">
                  <div className="flex items-center gap-2">
                    <Controller
                      name="pet_friendly"
                      control={control}
                      render={({ field }) => (
                        <Checkbox
                          id="admin_pet_friendly"
                          checked={field.value}
                          onCheckedChange={(checked) => field.onChange(checked === true)}
                        />
                      )}
                    />
                    <Label htmlFor="admin_pet_friendly" className="cursor-pointer font-normal">
                      Pet-friendly
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Controller
                      name="is_active"
                      control={control}
                      render={({ field }) => (
                        <Checkbox
                          id="admin_is_active"
                          checked={field.value}
                          onCheckedChange={(checked) => field.onChange(checked === true)}
                        />
                      )}
                    />
                    <Label htmlFor="admin_is_active" className="cursor-pointer font-normal">
                      Active in store
                    </Label>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={isSaving}>
                  {isSaving
                    ? editingProduct
                      ? "Saving..."
                      : "Creating..."
                    : editingProduct
                      ? "Save Changes"
                      : "Create Plant"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <Card className="py-3 sm:py-6">
          <CardHeader className="px-3 pb-1 sm:px-6 sm:pb-2">
            <CardTitle className="truncate text-[11px] font-medium text-muted-foreground sm:text-sm">
              Total Products
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 font-serif text-2xl font-bold text-primary sm:px-6 sm:text-3xl">
            {productsData?.count ?? 0}
          </CardContent>
        </Card>
        <Card className="py-3 sm:py-6">
          <CardHeader className="px-3 pb-1 sm:px-6 sm:pb-2">
            <CardTitle className="truncate text-[11px] font-medium text-muted-foreground sm:text-sm">
              Active in Store
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 font-serif text-2xl font-bold text-primary sm:px-6 sm:text-3xl">
            {activeCount}
          </CardContent>
        </Card>
        <Card className="py-3 sm:py-6">
          <CardHeader className="px-3 pb-1 sm:px-6 sm:pb-2">
            <CardTitle className="truncate text-[11px] font-medium text-muted-foreground sm:text-sm">
              Categories
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 font-serif text-2xl font-bold text-primary sm:px-6 sm:text-3xl">
            {flatCategories.length}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="font-serif text-2xl">Catalog Products</CardTitle>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search plants..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-8"
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-md" />
              <Skeleton className="h-20 w-full rounded-md" />
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              title={search.trim() ? "No matching plants" : "No products yet"}
              description={
                search.trim()
                  ? "Try a different search term."
                  : "Click 'Add Plant' above to create your first product."
              }
            />
          ) : (
            products.map((product) => (
              <Card key={product.id} className="shadow-none">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/products/${product.slug}`}
                        className="font-serif text-lg font-medium text-primary hover:underline"
                      >
                        {product.title}
                      </Link>
                      <Badge variant={product.is_active ? "secondary" : "outline"}>
                        {product.is_active ? "Active" : "Hidden"}
                      </Badge>
                      {product.pet_friendly && <Badge variant="outline">Pet Friendly</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {product.category_name} · {product.variants.length} variant(s)
                      {product.variants[0] ? ` · From $${product.variants[0].price}` : ""}
                      {" · "}
                      Stock:{" "}
                      {product.variants.reduce((sum, v) => sum + (v.stock_qty ?? 0), 0)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(product)}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={toggleActive.isPending}
                      onClick={() =>
                        toggleActive.mutate(
                          { slug: product.slug, is_active: !product.is_active },
                          {
                            onSuccess: () =>
                              toast.success(
                                product.is_active ? "Product hidden" : "Product activated"
                              ),
                          }
                        )
                      }
                    >
                      {product.is_active ? "Hide" : "Activate"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${product.title}`}
                      disabled={deleteProduct.isPending}
                      onClick={() =>
                        deleteProduct.mutate(product.slug, {
                          onSuccess: () => toast.success("Product deleted"),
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

          <PaginationBar
            page={page}
            totalCount={productsData?.count ?? 0}
            pageSize={ADMIN_PAGE_SIZE}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      <OrderManager />

      <CouponManager />

      <StorefrontManager />
    </PageContainer>
  );
}
