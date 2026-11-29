"use client";
import { DetailHeader } from "@/components/details/detail-page";

import * as React from "react";
import { GeneralSettingsTab } from "@/components/settings/general-settings-tab";


export default function ChurchSettingsPage() {
  return (
    <div className="space-y-6">
      <DetailHeader eyebrow="Administration"
        title="Church settings"
        subtitle="Manage the church name, contact details, location and preferences used on exports and receipts."
      />
      <div className="space-y-5">
        <GeneralSettingsTab showHeading={false} />
      </div>
    </div>
  );
}
