import { notFound } from "next/navigation";

import { FlagDetailPage } from "@/components/dashboard/flag-detail-page";

const sections = ["status", "maintenance", "rules"] as const;

export default async function FlagSectionPage({
  params,
}: {
  params: Promise<{ view: string }>;
}) {
  const { view } = await params;
  const section = sections.find((candidate) => candidate === view);
  if (!section) notFound();

  return <FlagDetailPage view={section} />;
}
