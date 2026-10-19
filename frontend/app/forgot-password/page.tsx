"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";

import { AuthPageShell } from "@/components/auth-page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <AuthPageShell>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
          <Mail className="size-5" strokeWidth={1.75} />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-[26px] font-semibold tracking-tight">Forgot your password?</h1>
          <p className="text-sm leading-6 text-muted-foreground">
            Enter the email address associated with your account and we’ll help you get back in.
          </p>
        </div>

        {submitted && (
          <p role="status" className="rounded-lg border border-border bg-muted p-3.5 text-sm text-muted-foreground">
            Password reset isn’t connected in this prototype yet.
          </p>
        )}

        <div className="space-y-2">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            required
            className="h-11"
          />
        </div>

        <Button type="submit" className="h-11 w-full text-[15px]">
          Send reset link
        </Button>

        <Link
          href="/login"
          className="inline-flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} />
          Back to log in
        </Link>
      </form>
    </AuthPageShell>
  );
}
