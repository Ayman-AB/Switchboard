"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, KeyRound, Loader2, Mail } from "lucide-react";

import { AuthPageShell } from "@/components/auth-page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

type ResetStep = "verify-email" | "reset-password";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<ResetStep>("verify-email");
  const [email, setEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  async function handleVerificationSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!codeSent) {
      setSendingCode(true);
      try {
        const response = await fetch("http://localhost:8080/switchboard/api/auth/send-reset-code", {
          method: "POST",
          body: new URLSearchParams({ email }),
        });

        if (!response.ok) {
          if (response.status === 404) {
            const contentType = response.headers.get("content-type") ?? "";
            if (contentType.includes("text/plain")) {
              toast.error((await response.text()).trim());
            } else {
              toast.error("The password-reset URL was not found. Check that the backend is deployed at the expected URL.");
            }
          } else if (response.status === 400) {
            toast.error("Enter a valid email address.");
          } else if (response.status >= 500) {
            toast.error("The server could not send the email. Check the Gmail settings and backend logs.");
          } else {
            toast.error(`The request failed with status ${response.status}.`);
          }
          return;
        }

        setCodeSent(true);
        toast.success("Reset code sent. Check your email.");
      } catch (sendError) {
        console.error("Error sending password reset code:", sendError);
        toast.error("Could not reach the backend at localhost:8080. Make sure it is running and try again.");
      } finally {
        setSendingCode(false);
      }
      return;
    }

    if (!/^\d{6}$/.test(verificationCode)) {
      toast.error("Enter the 6-digit verification code.");
      return;
    }

    setStep("reset-password");
  }

  async function handlePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) {
      toast.error("Your password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Your passwords don’t match. Please try again.");
      return;
    }

    setResettingPassword(true);
    try {
      const response = await fetch("http://localhost:8080/switchboard/api/auth/reset-password", {
        method: "POST",
        body: new URLSearchParams({
          email,
          code: verificationCode,
          newPassword: password,
        }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          toast.error("The reset code is invalid or has expired. Request a new code and try again.");
        } else if (response.status === 404) {
          toast.error("No account was found for this email.");
        } else if (response.status === 400) {
          toast.error("Check the reset code and password, then try again.");
        } else {
          toast.error(`Could not reset the password (status ${response.status}).`);
        }
        return;
      }

      toast.success("Password reset successfully. Please log in.");
      router.push("/login");
    } catch (resetError) {
      console.error("Error resetting password:", resetError);
      toast.error("Could not reach the backend. Make sure it is running and try again.");
    } finally {
      setResettingPassword(false);
    }
  }

  function goBackToVerification() {
    setStep("verify-email");
  }

  return (
    <AuthPageShell>
      <div className="flex flex-col gap-5">
        <div className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
          {step === "verify-email" ? (
            <Mail className="size-5" strokeWidth={1.75} />
          ) : (
            <KeyRound className="size-5" strokeWidth={1.75} />
          )}
        </div>

        <div className="space-y-1.5">
          <h1 className="text-[26px] font-semibold tracking-tight">
            {step === "verify-email" ? "Verify your email" : "Reset your password"}
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            {step === "verify-email"
              ? "Confirm your email address before creating a new password."
              : "Choose a new password for your account."}
          </p>
        </div>

        <ol aria-label="Password reset steps" className="grid grid-cols-2 gap-3">
          <li
            aria-current={step === "verify-email" ? "step" : undefined}
            className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${
              step === "verify-email"
                ? "border-primary/40 bg-accent text-foreground"
                : "border-border text-muted-foreground"
            }`}
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              1
            </span>
            Verify email
          </li>
          <li
            aria-current={step === "reset-password" ? "step" : undefined}
            className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${
              step === "reset-password"
                ? "border-primary/40 bg-accent text-foreground"
                : "border-border text-muted-foreground"
            }`}
          >
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                step === "reset-password"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              2
            </span>
            New password
          </li>
        </ol>

        <p className="rounded-lg border border-border bg-muted p-3.5 text-sm text-muted-foreground">
          Reset codes expire after 10 minutes.
        </p>

        {step === "verify-email" ? (
          <form onSubmit={handleVerificationSubmit} className="flex flex-col gap-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setCodeSent(false);
                  setVerificationCode("");
                }}
                placeholder="you@company.com"
                required
                className="h-11"
              />
            </div>

            {codeSent && (
              <div className="space-y-2">
                <Label htmlFor="verification-code">Verification code</Label>
                <Input
                  id="verification-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={verificationCode}
                  onChange={(event) => {
                    setVerificationCode(event.target.value);
                  }}
                  placeholder="Enter your 6-digit code"
                  pattern="[0-9]{6}"
                  minLength={6}
                  maxLength={6}
                  required
                  className="h-11"
                />
              </div>
            )}

            <Button type="submit" disabled={sendingCode} className="h-11 w-full text-[15px]">
              {sendingCode ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Sending code…
                </>
              ) : codeSent ? (
                "Continue to password reset"
              ) : (
                "Send verification code"
              )}
            </Button>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-5">
            <p className="text-sm text-muted-foreground">
              Resetting password for <span className="font-medium text-foreground">{email}</span>
            </p>

            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                  }}
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                  className="h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? <EyeOff className="size-5" strokeWidth={1.5} /> : <Eye className="size-5" strokeWidth={1.5} />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <div className="relative">
                <Input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                  }}
                  placeholder="Re-enter your new password"
                  minLength={8}
                  required
                  className="h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showConfirmPassword ? <EyeOff className="size-5" strokeWidth={1.5} /> : <Eye className="size-5" strokeWidth={1.5} />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={resettingPassword} className="h-11 w-full text-[15px]">
              {resettingPassword ? "Resetting password…" : "Reset password"}
            </Button>
          </form>
        )}

        {step === "reset-password" ? (
          <button
            type="button"
            onClick={goBackToVerification}
            className="inline-flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            Back to email verification
          </button>
        ) : (
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            Back to log in
          </Link>
        )}
      </div>
    </AuthPageShell>
  );
}
