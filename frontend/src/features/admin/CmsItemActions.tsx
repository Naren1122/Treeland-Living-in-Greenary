"use client";

import { Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface CmsItemActionsProps {
  title: string;
  isActive: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  onEdit?: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
  extra?: React.ReactNode;
}

/** Shared Edit + Hide/Show + Delete action cluster for Admin rows. */
export function CmsItemActions({
  title,
  isActive,
  isUpdating,
  isDeleting,
  onEdit,
  onToggleActive,
  onDelete,
  extra,
}: CmsItemActionsProps) {
  return (
    <div className="flex items-center gap-1.5">
      {extra}
      {onEdit && (
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Edit ${title}`}
          onClick={onEdit}
        >
          <Pencil className="h-4 w-4 text-muted-foreground" />
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        disabled={isUpdating}
        onClick={onToggleActive}
      >
        {isActive ? "Hide" : "Show"}
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`Delete ${title}`}
        disabled={isDeleting}
        onClick={onDelete}
      >
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}
