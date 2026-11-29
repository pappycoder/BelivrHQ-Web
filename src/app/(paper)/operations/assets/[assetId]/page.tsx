"use client";

import { DetailNavigation } from "@/components/paper/section";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AssetDetailDrawer } from "@/components/assets/asset-detail-drawer";

export default function AssetDetailPage({
  params,
}: {
  params: Promise<{ assetId: string }>;
}) {
  const { assetId } = React.use(params);

  return (
    <div className="space-y-4">
      <DetailNavigation>
        <Link href="/operations/assets" className="inline-flex items-center gap-1.5 text-sm text-ink-faint hover:text-ink">
          <ArrowLeft className="size-3" /> Operations · Assets
        </Link>

      </DetailNavigation>
      <AssetDetailDrawer
        presentation="page"
        open
        assetId={assetId}
        onOpenChange={() => undefined}
      />
    </div>
  );
}
