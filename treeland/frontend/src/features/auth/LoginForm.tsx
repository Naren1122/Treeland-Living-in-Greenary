"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api-client";

import { loginSchema, type LoginValues } from "./schemas";
import { useLogin } from "./useAuth";

export function LoginForm() {
  const router = useRouter();
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = (values: LoginValues) => {
    login.mutate(values, {
      onSuccess: () => {
        toast.success("Welcome back to Treeland!");
        router.push("/account");
      },
      onError: (err) => {
        const msg =
          err instanceof ApiError && err.status === 401
            ? "Invalid email or password"
            : "Login failed. Please try again.";
        toast.error(msg);
      },
    });
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="font-serif text-3xl">Sign In</CardTitle>
        <CardDescription>Access your Treeland account and saved addresses.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="off" readOnly
  onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} placeholder="alex@example.com" {...register("email")} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input id="password" type="password" autoComplete="new-password"   readOnly
  onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} {...register("password")}/> 
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={login.isPending}>
            {login.isPending ? "Signing in..." : "Sign In"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            New to Treeland?{" "}
            <Link href="/register" className="font-medium text-primary underline">
              Create an account
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}