"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";

import { useAccountAction } from "@/app/dashboard/settings/_hooks/use-account-action";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { apiErrorFrom } from "@/shared/lib/fetch-json";

import { SettingsRow, SettingsRowError } from "./settings-layout";

async function downloadExport() {
  const response = await fetch("/api/me/export");
  if (!response.ok) throw await apiErrorFrom(response);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `convotrainer-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function DataExportCard() {
  const exportData = useAccountAction(
    downloadExport,
    "Couldn't export your data. Try again.",
  );

  const handleExport = async () => {
    if (await exportData.run()) toast.success("Export started.");
  };

  return (
    <Card className="gap-0 py-0">
      <SettingsRow
        title="Download a copy"
        description={
          exportData.error ? (
            <SettingsRowError>{exportData.error}</SettingsRowError>
          ) : (
            "A JSON file with your profile, every interview and its transcript, your interviewers, your job descriptions and your resumes."
          )
        }
      >
        <Button
          variant="outline"
          onClick={() => void handleExport()}
          disabled={exportData.isPending}
        >
          <Download />
          {exportData.isPending ? "Preparing…" : "Download"}
        </Button>
      </SettingsRow>
    </Card>
  );
}
