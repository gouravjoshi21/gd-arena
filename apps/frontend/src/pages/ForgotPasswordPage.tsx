import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, ArrowLeft } from "lucide-react";

import { Logo } from "@/components/shared/logo";
import { Gradient } from "@/components/shared/gradient";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api";

const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect") || searchParams.get("redirectUrl");

  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setFormError(null);
    setSuccessMessage(null);

    const result = await authApi.forgotPassword(data.email);
    if (result.success) {
      setSuccessMessage(
        result.message || "If an account exists for that email, a password reset link has been sent."
      );
    } else {
      setFormError(result.message || "Something went wrong. Please try again.");
    }
  };

  const loginLink = redirectParam
    ? `/login?redirect=${encodeURIComponent(redirectParam)}`
    : "/login";

  return (
    <div className="dark min-h-screen lg:h-screen lg:max-h-screen lg:overflow-hidden w-full bg-background text-foreground flex items-stretch select-none font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] w-full p-4 lg:p-5 gap-6 lg:max-h-full">
        {/* Left Side: Centered Unified Form Column */}
        <div className="flex flex-col justify-center max-w-[380px] mx-auto w-full py-5 lg:py-6 lg:h-full">
          <div className="flex flex-col gap-6.5 w-full">
            {/* Header & Logo */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center">
                <Link
                  to="/"
                  aria-label="GD Arena home"
                  className="outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                >
                  <Logo size={40} />
                </Link>
              </div>
              <div className="w-full h-px bg-border" />
            </div>

            {/* Title & Subtitle */}
            <div className="flex flex-col gap-1">
              <h1 className="text-3xl font-bold tracking-tight text-foreground m-0 text-left font-sans">
                Forgot Password
              </h1>
              <p className="text-sm text-muted-foreground text-left font-sans">
                Enter your email address and we&apos;ll send you instructions to reset your password.
              </p>
            </div>

            {/* Notifications */}
            {successMessage && (
              <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm rounded-xl text-center leading-relaxed">
                {successMessage}
              </div>
            )}

            {formError && (
              <div className="p-3 bg-destructive/10 border border-destructive/30 text-destructive text-sm rounded-xl text-center">
                {formError}
              </div>
            )}

            {/* Form */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="flex flex-col gap-4.5 text-left"
              noValidate
            >
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="email"
                  className="text-sm font-medium leading-none text-zinc-300 tracking-wide"
                >
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="team@gdarena.com"
                  autoComplete="email"
                  disabled={isSubmitting}
                  className="h-10.5 px-4 text-sm bg-zinc-950 hover:bg-zinc-900 text-zinc-50 border border-zinc-800 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary rounded-xl transition-all"
                  {...register("email")}
                />
                {errors.email && (
                  <span className="text-xs text-destructive mt-0.5">
                    {errors.email.message}
                  </span>
                )}
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-10.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-sm font-medium transition-colors mt-1 cursor-pointer flex items-center justify-center gap-2 border-none shadow-sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Sending Instructions...</span>
                  </>
                ) : (
                  "Send Reset Link"
                )}
              </Button>
            </form>

            <div className="flex flex-col gap-2 mt-1">
              <Link
                to={loginLink}
                className="flex items-center justify-center gap-1.5 text-xs text-neutral-400 hover:text-white font-medium hover:underline transition-all"
              >
                <ArrowLeft className="size-3.5" />
                <span>Back to login</span>
              </Link>
            </div>

            {/* Footer */}
            <div className="flex flex-col gap-4.5">
              <div className="w-full h-px bg-border" />
              <div className="text-[0.75rem] text-muted-foreground text-left font-sans opacity-70">
                © {new Date().getFullYear()} GD Arena
              </div>
            </div>
          </div>
        </div>

        <Gradient />
      </div>
    </div>
  );
}
