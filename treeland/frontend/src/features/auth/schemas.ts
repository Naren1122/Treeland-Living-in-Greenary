import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type RegisterValues = z.infer<typeof registerSchema>;

export const verifyOtpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit verification code"),
});

export type VerifyOtpValues = z.infer<typeof verifyOtpSchema>;

export const forgotPasswordRequestSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

export type ForgotPasswordRequestValues = z.infer<typeof forgotPasswordRequestSchema>;

export const forgotPasswordConfirmSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Enter the 6-digit reset code"),
    new_password: z.string().min(8, "Password must be at least 8 characters"),
    confirm_password: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type ForgotPasswordConfirmValues = z.infer<typeof forgotPasswordConfirmSchema>;

export const addressSchema = z.object({
  full_name: z.string().min(1, "Required"),
  phone: z.string().min(5, "Required"),
  street_line_1: z.string().min(1, "Required"),
  street_line_2: z.string().optional(),
  city: z.string().min(1, "Required"),
  state: z.string().min(1, "Required"),
  postal_code: z.string().min(1, "Required"),
  country: z.string().min(1, "Required"),
  is_default: z.boolean().optional(),
});

export type AddressValues = z.infer<typeof addressSchema>;
