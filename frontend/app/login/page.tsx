"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input"; 
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(false);
    // Demo behaviour from the prototype: any non-empty email + password succeeds.
    // Replace with your real auth call (e.g. signIn / server action).
    window.setTimeout(() => {
      setLoading(false);
      if (email && password) router.push("/projects");
      else setError(true);
    }, 600);
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-muted/40 px-4 py-16">
      <div className="absolute left-6 top-6 sm:left-10 sm:top-8">
        <Logo />
      </div>
      <div className="absolute right-6 top-6 sm:right-10 sm:top-8">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-[420px] gap-0 rounded-2xl p-8 shadow-sm sm:p-10">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <div className="space-y-1.5">
            <h1 className="text-[26px] font-semibold tracking-tight">Welcome back</h1>
            <p className="text-sm text-muted-foreground">Log in to manage your feature flags.</p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-sm"
            >
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive text-xs font-bold text-white">
                !
              </span>
              <div>
                <b className="font-semibold text-destructive">We couldn&apos;t log you in</b>
                <p className="mt-0.5 text-muted-foreground">Check your email and password, then try again.</p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Work email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              aria-invalid={error && !email}
              className="h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                aria-invalid={error && !password}
                className="h-11 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
              >
                {showPassword ? <EyeOff className="size-5" strokeWidth={1.5} /> : <Eye className="size-5" strokeWidth={1.5} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <Checkbox checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
              Remember me
            </label>
            <button type="button" className="font-medium text-primary hover:underline">
              Forgot password?
            </button>
          </div>

          <Button type="submit" disabled={loading} className="h-11 w-full text-[15px]">
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Logging in…
              </>
            ) : (
              "Log in"
            )}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <button type="button" className="font-medium text-primary hover:underline">
              Create one
            </button>
          </p>
        </form>
      </Card>

      <Link href="/" className="mt-8 text-sm text-muted-foreground transition-colors hover:text-foreground">
        ← Back to website
      </Link>
    </div>
  );
}