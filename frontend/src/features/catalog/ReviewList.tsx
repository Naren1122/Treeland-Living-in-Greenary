"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/layout/EmptyState";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMe } from "@/features/auth/useAuth";
import { useAppStore } from "@/lib/store";

import type { Review } from "./types";
import { useCreateReview, useDeleteReview, useUpdateReview } from "./useProducts";

const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().min(5, "Comment must be at least 5 characters"),
});

type ReviewValues = z.infer<typeof reviewSchema>;

interface ReviewListProps {
  slug: string;
  reviews: Review[];
  avgRating: number | null;
  reviewCount: number;
}

export function ReviewList({ slug, reviews, avgRating, reviewCount }: ReviewListProps) {
  const accessToken = useAppStore((s) => s.accessToken);
  const { data: me } = useMe();
  const createReview = useCreateReview(slug);
  const updateReview = useUpdateReview(slug);
  const deleteReview = useDeleteReview(slug);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState<number>(5);
  const [editComment, setEditComment] = useState<string>("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5 },
  });

  const hasReviewed = Boolean(me && reviews.some((r) => r.user_id === me.id));

  const onSubmit = (values: ReviewValues) => {
    createReview.mutate(values, {
      onSuccess: () => {
        toast.success("Review submitted!");
        reset();
      },
      onError: () => toast.error("You may have already reviewed this product."),
    });
  };

  const startEditing = (review: Review) => {
    setEditingId(review.id);
    setEditRating(review.rating);
    setEditComment(review.comment);
  };

  const handleSaveEdit = (reviewId: string) => {
    const parsed = reviewSchema.safeParse({ rating: editRating, comment: editComment });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid review input");
      return;
    }
    updateReview.mutate(
      { reviewId, rating: parsed.data.rating, comment: parsed.data.comment },
      {
        onSuccess: () => {
          toast.success("Review updated!");
          setEditingId(null);
        },
        onError: () => toast.error("Failed to update review."),
      }
    );
  };

  const handleDelete = (reviewId: string) => {
    deleteReview.mutate(reviewId, {
      onSuccess: () => toast.success("Review deleted"),
      onError: () => toast.error("Failed to delete review."),
    });
  };

  return (
    <section className="space-y-6">
      <SectionHeading
        title={`Customer Reviews (${reviewCount})`}
        meta={avgRating !== null ? `Average: ${avgRating.toFixed(1)} / 5` : undefined}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              description="Be the first to share your experience with this plant."
            />
          ) : (
            reviews.map((review) => {
              const isOwner = Boolean(me && review.user_id === me.id);
              const isEditing = editingId === review.id;

              return (
                <Card key={review.id}>
                  <CardContent className="space-y-2 p-4">
                    {isEditing ? (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label htmlFor={`edit-rating-${review.id}`}>Rating (1–5)</Label>
                          <Input
                            id={`edit-rating-${review.id}`}
                            type="number"
                            min={1}
                            max={5}
                            value={editRating}
                            onChange={(e) => setEditRating(Number(e.target.value))}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor={`edit-comment-${review.id}`}>Comment</Label>
                          <Input
                            id={`edit-comment-${review.id}`}
                            value={editComment}
                            onChange={(e) => setEditComment(e.target.value)}
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleSaveEdit(review.id)}
                            disabled={updateReview.isPending}
                          >
                            {updateReview.isPending ? "Saving..." : "Save"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="font-medium">{review.author_name}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-accent">
                              {review.rating} / 5
                            </span>
                            {isOwner && (
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  aria-label="Edit review"
                                  onClick={() => startEditing(review)}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  aria-label="Delete review"
                                  disabled={deleteReview.isPending}
                                  onClick={() => handleDelete(review.id)}
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">{review.comment}</p>
                      </>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {!accessToken ? (
          <EmptyState
            title="Want to leave a review?"
            description="Sign in to your Treeland account to share your thoughts."
            action={
              <Button variant="outline" nativeButton={false} render={<Link href="/login" />}>
                Sign In
              </Button>
            }
          />
        ) : hasReviewed ? (
          <EmptyState
            title="Thanks for your review!"
            description="You can edit or delete your existing review using the icons on your review card."
          />
        ) : (
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="font-serif text-xl">Write a Review</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="rating">Rating (1–5)</Label>
                  <Input
                    id="rating"
                    type="number"
                    min={1}
                    max={5}
                    {...register("rating", { valueAsNumber: true })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="comment">Comment</Label>
                  <Input id="comment" {...register("comment")} />
                  {errors.comment && (
                    <p className="text-xs text-destructive">{errors.comment.message}</p>
                  )}
                </div>
                <Button type="submit" className="w-full sm:w-auto" disabled={createReview.isPending}>
                  {createReview.isPending ? "Submitting..." : "Submit Review"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
}
