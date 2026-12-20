"use client";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

import type { ProductFilters } from "./types";

interface FilterSidebarProps {
  filters: ProductFilters;
  onChange: (next: ProductFilters) => void;
  onReset: () => void;
  embedded?: boolean;
  className?: string;
}

const LIGHT_LABELS: Record<string, string> = {
  all: "Any light",
  low: "Low Light",
  medium: "Medium Light",
  bright: "Bright Indirect",
};

const SIZE_LABELS: Record<string, string> = {
  all: "Any size",
  small: "Small",
  medium: "Medium",
  large: "Large",
};

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  embedded = false,
  className,
}: FilterSidebarProps) {
  const controls = (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Checkbox
          id={embedded ? "pet_friendly_mobile" : "pet_friendly"}
          checked={Boolean(filters.pet_friendly)}
          onCheckedChange={(checked) =>
            onChange({ ...filters, pet_friendly: checked === true ? true : undefined })
          }
        />
        <Label
          htmlFor={embedded ? "pet_friendly_mobile" : "pet_friendly"}
          className="cursor-pointer"
        >
          Pet-friendly only
        </Label>
      </div>

      <div className="space-y-1.5">
        <Label>Light Level</Label>
        <Select
          value={filters.light_level ?? "all"}
          onValueChange={(val) =>
            onChange({
              ...filters,
              light_level: val === "all" ? undefined : (val as "low" | "medium" | "bright"),
            })
          }
        >
          <SelectTrigger className="w-full bg-background">
            <SelectValue>{LIGHT_LABELS[filters.light_level ?? "all"]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any light</SelectItem>
            <SelectItem value="low">Low Light</SelectItem>
            <SelectItem value="medium">Medium Light</SelectItem>
            <SelectItem value="bright">Bright Indirect</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label>Pot Size</Label>
        <Select
          value={filters.size ?? "all"}
          onValueChange={(val) =>
            onChange({
              ...filters,
              size: val === "all" ? undefined : (val as "small" | "medium" | "large"),
            })
          }
        >
          <SelectTrigger className="w-full bg-background">
            <SelectValue>{SIZE_LABELS[filters.size ?? "all"]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any size</SelectItem>
            <SelectItem value="small">Small</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="large">Large</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label>Price Range ($)</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            placeholder="Min"
            value={filters.min_price ?? ""}
            onChange={(e) => onChange({ ...filters, min_price: e.target.value || undefined })}
          />
          <Input
            type="number"
            placeholder="Max"
            value={filters.max_price ?? ""}
            onChange={(e) => onChange({ ...filters, max_price: e.target.value || undefined })}
          />
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return <div className={cn("space-y-4", className)}>{controls}</div>;
  }

  return (
    <Card className={cn("h-fit rounded-lg border-border bg-card shadow-none", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="font-serif text-xl font-semibold text-primary">
          Filters
        </CardTitle>
        <Button variant="ghost" size="sm" onClick={onReset}>
          Reset
        </Button>
      </CardHeader>
      <Separator />
      <CardContent className="pt-4">{controls}</CardContent>
    </Card>
  );
}
