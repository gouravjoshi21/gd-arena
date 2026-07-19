"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2, Eye, EyeOff, ArrowRight } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { SocialButton } from "@/components/shared/social-button";
import { signupSchema } from "@/schemas/auth";
import type { SignupFormValues } from "@/schemas/auth";
import { signupUserAction } from "@/actions/auth";

export function SignupForm() {
    const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [isSuccess, setIsSuccess] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<SignupFormValues>({
        resolver: zodResolver(signupSchema),
        defaultValues: { email: "", password: "", confirmPassword: "" },
    });

    const onSubmit = async (data: SignupFormValues) => {
        setFormError(null);
        setIsSuccess(false);

        const result = await signupUserAction(data);

        if (result.success) {
            setIsSuccess(true);
            setTimeout(() => router.push("/dashboard"), 1000);
        } else {
            setFormError(result.message ?? "Something went wrong.");
        }
    };

    return (
        <div className="w-full flex flex-col gap-4.5">
            {isSuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm rounded-xl text-center">
                    Account created! Redirecting...
                </div>
            )}

            {formError && (
                <div className="p-3 bg-destructive/10 border border-destructive/30 text-destructive text-sm rounded-xl text-center">
                    {formError}
                </div>
            )}

            <form
                onSubmit={handleSubmit(onSubmit)}
                className="flex flex-col gap-4.5 text-left"
                noValidate
            >
                {/* Email */}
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

                {/* Password */}
                <div className="flex flex-col gap-1.5">
                    <Label
                        htmlFor="password"
                        className="text-sm font-medium leading-none text-zinc-300 tracking-wide"
                    >
                        Password
                    </Label>
                    <div className="relative w-full">
                        <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••••••"
                            autoComplete="new-password"
                            disabled={isSubmitting}
                            className="h-10.5 pl-4 pr-10 text-sm bg-zinc-950 hover:bg-zinc-900 text-zinc-50 border border-zinc-800 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary rounded-xl transition-all w-full"
                            {...register("password")}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            disabled={isSubmitting}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 transition-colors focus:outline-none disabled:opacity-50 disabled:pointer-events-none p-1 rounded-md cursor-pointer select-none"
                        >
                            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                    </div>
                    <p className="text-xs text-neutral-400 font-light">
                        Must be at least 6 characters long.
                    </p>
                    {errors.password && (
                        <span className="text-xs text-destructive mt-0.5">
                            {errors.password.message}
                        </span>
                    )}
                </div>

                {/* Confirm Password */}
                <div className="flex flex-col gap-1.5">
                    <Label
                        htmlFor="confirm-password"
                        className="text-sm font-medium leading-none text-zinc-300 tracking-wide"
                    >
                        Confirm Password
                    </Label>
                    <div className="relative w-full">
                        <Input
                            id="confirm-password"
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder="••••••••••••"
                            autoComplete="new-password"
                            disabled={isSubmitting}
                            className="h-10.5 pl-4 pr-10 text-sm bg-zinc-950 hover:bg-zinc-900 text-zinc-50 border border-zinc-800 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary rounded-xl transition-all w-full"
                            {...register("confirmPassword")}
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            disabled={isSubmitting}
                            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 transition-colors focus:outline-none disabled:opacity-50 disabled:pointer-events-none p-1 rounded-md cursor-pointer select-none"
                        >
                            {showConfirmPassword ? (
                                <EyeOff className="size-4" />
                            ) : (
                                <Eye className="size-4" />
                            )}
                        </button>
                    </div>
                    {errors.confirmPassword && (
                        <span className="text-xs text-destructive mt-1">
                            {errors.confirmPassword.message}
                        </span>
                    )}
                </div>

                {/* Submit */}
                <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-10.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-sm font-medium transition-colors mt-1 cursor-pointer flex items-center justify-center gap-2 border-none shadow-sm"
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 className="size-4 animate-spin" />
                            <span>Creating account...</span>
                        </>
                    ) : (
                        <>
                            Create Account
                            <ArrowRight className="size-4" />
                        </>
                    )}
                </Button>
            </form>

            <SocialButton
                provider="google"
                onClick={() => alert("Google OAuth coming soon")}
                disabled={isSubmitting}
            >
                Sign up with Google
            </SocialButton>

            <p className="text-xs text-neutral-500 text-center mt-1">
                Already have an account?{" "}
                <a
                    href="/login"
                    className="text-neutral-400 hover:text-white font-medium hover:underline transition-all"
                >
                    Login
                </a>
            </p>
        </div>
    );
}
