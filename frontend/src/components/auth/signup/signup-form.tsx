import { useState } from "react"
import { useForm } from "react-hook-form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { SocialButton } from "@/components/social-button"
import { Loader2, Eye, EyeOff, ArrowRight } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema, type SignupFormValues, } from "@/schemas";


// Simulated async signup API call
async function signupUser(data: SignupFormValues): Promise<{ success: boolean; message?: string }> {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 1500))

    if (data.email === "team@gdarena.com" && data.password === "password123") {
        return { success: true }
    }

    return {
        success: false,
        message: "Invalid email or password. Hint: team@gdarena.com / password123",
    }
}

export function SignupForm() {
    const [showPassword, setShowPassword] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)
    const [isSuccess, setIsSuccess] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<SignupFormValues>({
        resolver: zodResolver(signupSchema),
        defaultValues: {
            email: "",
            password: "",
            confirmPassword: "",
        },
    })

    const onSubmit = async (data: SignupFormValues) => {
        setFormError(null)
        setIsSuccess(false)

        const result = await signupUser(data)

        if (result.success) {
            setIsSuccess(true)
        } else {
            setFormError(result.message ?? "Something went wrong.")
        }
    }

    return (
        <div className="w-full flex flex-col gap-4.5">
            {isSuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm rounded-xl text-center">
                    signup successful! Redirecting...
                </div>
            )}

            {formError && (
                <div className="p-3 bg-destructive/10 border border-destructive/30 text-destructive text-sm rounded-xl text-center">
                    {formError}
                </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4.5 text-left">
                {/* Email Field */}
                <div className="flex flex-col gap-1.5">
                    <Label
                        htmlFor="email"
                        className="text-sm font-medium leading-none text-zinc-300 tracking-wide"
                    >
                        Email
                    </Label>
                    <Input
                        id="email"
                        type="text"
                        placeholder="team@gdarena.com"
                        disabled={isSubmitting}
                        className="h-10.5 px-4 text-sm bg-zinc-950 hover:bg-zinc-900 text-zinc-50 border border-zinc-800 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary rounded-xl transition-all"
                        {...register("email")}
                    />
                    {errors.email && (
                        <span className="text-xs text-destructive mt-0.5">{errors.email.message}</span>
                    )}
                </div>

                {/* Password Field */}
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
                            disabled={isSubmitting}
                            className="h-10.5 pl-4 pr-10 text-sm bg-zinc-950 hover:bg-zinc-900 text-zinc-50 border border-zinc-800 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary rounded-xl transition-all w-full"
                            {...register("password")}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            disabled={isSubmitting}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 transition-colors focus:outline-none disabled:opacity-50 disabled:pointer-events-none p-1 rounded-md cursor-pointer select-none"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? (
                                <EyeOff className="size-4" />
                            ) : (
                                <Eye className="size-4" />
                            )}
                        </button>
                    </div>
                    <p className="text-xs text-neutral-400 font-light">Must be at least 6 characters long.</p>
                    {errors.password && (
                        <span className="text-xs text-destructive mt-0.5">{errors.password.message}</span>
                    )}
                </div>

                {/* Confirm Password Field */}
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
                            disabled={isSubmitting}
                            className="h-10.5 pl-4 pr-10 text-sm bg-zinc-950 hover:bg-zinc-900 text-zinc-50 border border-zinc-800 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary rounded-xl transition-all w-full"
                            {...register("confirmPassword")}
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            disabled={isSubmitting}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 transition-colors focus:outline-none disabled:opacity-50 disabled:pointer-events-none p-1 rounded-md cursor-pointer select-none"
                            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                        >
                            {showConfirmPassword ? (
                                <EyeOff className="size-4" />
                            ) : (
                                <Eye className="size-4" />
                            )}
                        </button>
                    </div>
                    {errors.confirmPassword && (
                        <span className="text-xs text-destructive mt-1">{errors.confirmPassword.message}</span>
                    )}
                </div>

                {/* Submit Button */}
                <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-10.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-sm font-medium transition-colors mt-1 cursor-pointer flex items-center justify-center gap-2 border-none shadow-sm"
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 className="size-4 animate-spin" />
                            <span>Signing up...</span>
                        </>
                    ) : (
                        <>
                            Create Account
                            <ArrowRight className="size-4" />
                        </>
                    )}
                </Button>
            </form>

            {/* Social Divider/Google Button */}
            <SocialButton
                provider="google"
                onClick={() => alert("Google OAuth triggered")}
                disabled={isSubmitting}
            >
                Signup with Google
            </SocialButton>

            {/* Navigation Links */}
            <div className="flex flex-col gap-2 mt-1">
                <div className="text-xs text-neutral-500 text-center">
                    Already have an account?{" "}
                    <a
                        href="/login"
                        className="text-neutral-400 hover:text-white font-medium hover:underline transition-all"
                    >
                        Login
                    </a>
                </div>
            </div>
        </div>
    )
}
