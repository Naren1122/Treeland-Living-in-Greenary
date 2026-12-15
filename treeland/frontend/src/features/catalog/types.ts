import type { components } from "@/types/api";

export type CategoryTree = components["schemas"]["CategoryTree"];
export type Collection = components["schemas"]["Collection"];
export type ProductList = components["schemas"]["ProductList"];
export type ProductDetail = components["schemas"]["ProductDetail"];
export type ProductVariant = components["schemas"]["ProductVariant"];
export type ProductMedia = components["schemas"]["ProductMedia"];
export type Review = components["schemas"]["Review"];
export type PaginatedProducts = components["schemas"]["PaginatedProductListList"];

export interface ProductFilters {
  category?: string;
  collection?: string;
  search?: string;
  light_level?: "low" | "medium" | "bright";
  pet_friendly?: boolean;
  size?: "small" | "medium" | "large";
  pot_color?: string;
  min_price?: string;
  max_price?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}