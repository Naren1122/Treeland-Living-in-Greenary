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
  registerSchema,
  verifyOtpSchema,
  type RegisterValues,
  type VerifyOtpValues,
} from "./schemas";
import { useRegister, useResendRegistrationCode, useVerifyRegistration } from "./useAuth";

const RESEND_COOLDOWN_SECONDS = 30;

export function RegisterForm() {
  const router = useRouter();
  const registerUser = useRegister();
  const verifyRegistration = useVerifyRegistration();
  const resendCode = useResendRegistrationCode();

  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const registerForm = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });
  const verifyForm = useForm<VerifyOtpValues>({ resolver: zodResolver(verifyOtpSchema) });

  const onRegisterSubmit = (values: RegisterValues) => {
    registerUser.mutate(values, {
      onSuccess: (data) => {
        setPendingEmail(data.email);
        setCooldown(RESEND_COOLDOWN_SECONDS);
        verifyForm.reset();
        toast.success("Verification code sent to your email!");
      },
      onError: (err) => {
        toast.error(
          getApiErrorMessage(err, "Could not start registration. This email may already be in use.")
        );
      },
    });
  };

  const onVerifySubmit = (values: VerifyOtpValues) => {
    if (!pendingEmail) return;
    verifyRegistration.mutate(
      { email: pendingEmail, code: values.code },
      {
        onSuccess: () => {
          toast.success("Email verified! Welcome to Treeland.");
          router.push("/account");
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Invalid or expired verification code."));
        },
      }
    );
  };

  const handleResend = () => {
    if (!pendingEmail || cooldown > 0) return;
    resendCode.mutate(
      { email: pendingEmail },
      {
        onSuccess: () => {
          setCooldown(RESEND_COOLDOWN_SECONDS);
          toast.success("A new verification code has been sent.");
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Could not resend code. Please try again."));
        },
      }
    );
  };

  if (pendingEmail) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="font-serif text-3xl">Verify Your Email</CardTitle>
          <CardDescription>
            We sent a 6-digit verification code to{" "}
            <span className="font-medium text-foreground">{pendingEmail}</span>. Enter it below to
            create your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={verifyForm.handleSubmit(onVerifySubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="otp-code">Verification Code</Label>
              <Input
                id="otp-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                autoComplete="one-time-code"
                className="text-center text-lg tracking-[0.4em]"
                {...verifyForm.register("code")}
              />
              {verifyForm.formState.errors.code && (
                <p className="text-xs text-destructive">
                  {verifyForm.formState.errors.code.message}
                </p>
              )}
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={verifyRegistration.isPending}
            >
              {verifyRegistration.isPending ? "Verifying..." : "Verify & Create Account"}
            </Button>
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => setPendingEmail(null)}
                className="text-muted-foreground underline hover:text-foreground"
              >
                Change email
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || resendCode.isPending}
                className="font-medium text-primary underline disabled:opacity-50"
              >
                {resendCode.isPending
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
        <CardTitle className="font-serif text-3xl">Create Account</CardTitle>
        <CardDescription>Join Treeland for faster checkout and saved addresses.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="first_name">First Name</Label>
              <Input id="first_name" {...registerForm.register("first_name")} />
              {registerForm.formState.errors.first_name && (
                <p className="text-xs text-destructive">
                  {registerForm.formState.errors.first_name.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="last_name">Last Name</Label>
              <Input id="last_name" {...registerForm.register("last_name")} />
              {registerForm.formState.errors.last_name && (
                <p className="text-xs text-destructive">
                  {registerForm.formState.errors.last_name.message}
                </p>
              )}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...registerForm.register("email")} />
            {registerForm.formState.errors.email && (
              <p className="text-xs text-destructive">
                {registerForm.formState.errors.email.message}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" {...registerForm.register("password")} />
            {registerForm.formState.errors.password && (
              <p className="text-xs text-destructive">
                {registerForm.formState.errors.password.message}
              </p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={registerUser.isPending}>
            {registerUser.isPending ? "Sending code..." : "Continue"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-primary underline">
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
