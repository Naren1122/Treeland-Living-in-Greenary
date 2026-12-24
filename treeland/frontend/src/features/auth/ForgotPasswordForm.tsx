"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/api-client";

import {
  forgotPasswordConfirmSchema,
  forgotPasswordRequestSchema,
  type ForgotPasswordConfirmValues,
  type ForgotPasswordRequestValues,
} from "./schemas";
import { useConfirmPasswordReset, useRequestPasswordReset } from "./useAuth";

const RESEND_COOLDOWN_SECONDS = 30;

export function ForgotPasswordForm() {
  const router = useRouter();
  const requestReset = useRequestPasswordReset();
  const confirmReset = useConfirmPasswordReset();

  const [email, setEmail] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const requestForm = useForm<ForgotPasswordRequestValues>({
    resolver: zodResolver(forgotPasswordRequestSchema),
  });
  const confirmForm = useForm<ForgotPasswordConfirmValues>({
    resolver: zodResolver(forgotPasswordConfirmSchema),
  });

  const onRequestSubmit = (values: ForgotPasswordRequestValues) => {
    requestReset.mutate(values, {
      onSuccess: () => {
        setEmail(values.email.trim().toLowerCase());
        setCooldown(RESEND_COOLDOWN_SECONDS);
        confirmForm.reset();
        toast.success("If an account exists, a reset code has been sent.");
      },
      onError: (err) => {
        toast.error(getApiErrorMessage(err, "Could not send reset code. Please try again."));
      },
    });
  };

  const onConfirmSubmit = (values: ForgotPasswordConfirmValues) => {
    if (!email) return;
    confirmReset.mutate(
      { email, code: values.code, new_password: values.new_password },
      {
        onSuccess: () => {
          toast.success("Password reset successfully! Please sign in.");
          router.push("/login");
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Invalid or expired reset code."));
        },
      }
    );
  };

  const handleResend = () => {
    if (!email || cooldown > 0) return;
    requestReset.mutate(
      { email },
      {
        onSuccess: () => {
          setCooldown(RESEND_COOLDOWN_SECONDS);
          toast.success("A new reset code has been sent if the account exists.");
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Could not resend code. Please try again."));
        },
      }
    );
  };

  if (email) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="font-serif text-3xl">Reset Password</CardTitle>
          <CardDescription>
            Enter the 6-digit code sent to{" "}
            <span className="font-medium text-foreground">{email}</span> and choose a new password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={confirmForm.handleSubmit(onConfirmSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-code">Reset Code</Label>
              <Input
                id="reset-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                autoComplete="one-time-code"
                className="text-center text-lg tracking-[0.4em]"
                {...confirmForm.register("code")}
              />
              {confirmForm.formState.errors.code && (
                <p className="text-xs text-destructive">
                  {confirmForm.formState.errors.code.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new_password">New Password</Label>
              <Input
                id="new_password"
                type="password"
                autoComplete="new-password"
                {...confirmForm.register("new_password")}
              />
              {confirmForm.formState.errors.new_password && (
                <p className="text-xs text-destructive">
                  {confirmForm.formState.errors.new_password.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm_password">Confirm New Password</Label>
              <Input
                id="confirm_password"
                type="password"
                autoComplete="new-password"
                {...confirmForm.register("confirm_password")}
              />
              {confirmForm.formState.errors.confirm_password && (
                <p className="text-xs text-destructive">
                  {confirmForm.formState.errors.confirm_password.message}
                </p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={confirmReset.isPending}>
              {confirmReset.isPending ? "Resetting..." : "Reset Password"}
            </Button>
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => setEmail(null)}
                className="text-muted-foreground underline hover:text-foreground"
              >
                Change email
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || requestReset.isPending}
                className="font-medium text-primary underline disabled:opacity-50"
              >
                {requestReset.isPending
                  ? "Sending..."
                  : cooldown > 0
                    ? `Resend in ${cooldown}s`
                    : "Resend code"}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="font-serif text-3xl">Forgot Password</CardTitle>
        <CardDescription>
          Enter your email address and we&apos;ll send you a 6-digit code to reset your password.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={requestForm.handleSubmit(onRequestSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="alex@example.com"
              {...requestForm.register("email")}
            />
            {requestForm.formState.errors.email && (
              <p className="text-xs text-destructive">
                {requestForm.formState.errors.email.message}
              </p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={requestReset.isPending}>
            {requestReset.isPending ? "Sending code..." : "Send Reset Code"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Remember your password?{" "}
            <Link href="/login" className="font-medium text-primary underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
