"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { AppShell } from "@/components/dashboard/app-shell";
import { DashboardProvider } from "@/components/dashboard/dashboard-provider";
import { useUser } from "@/components/user-provider";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, verify } = useUser();
  const [verificationError, setVerificationError] = useState(false);

  useEffect(() => {
    if (user) {
      return;
    }

    let active = true;

    verify().then((authenticated) => {
      if (active && !authenticated) {
        router.replace("/login");
      }
    }).catch(() => {
      if (active) {
        setVerificationError(true);
      }
    });

    return () => {
      active = false;
    };
  }, [router, user, verify]);

  if (verificationError) {
    return <p className="p-6 text-sm text-destructive">Could not verify your login. Please refresh and try again.</p>;
  }
  if (!user) {
    return <p className="p-6 text-sm text-muted-foreground">Checking login…</p>;
  }

  return (
    <DashboardProvider>
      <AppShell>{children}</AppShell>
    </DashboardProvider>
  );
}