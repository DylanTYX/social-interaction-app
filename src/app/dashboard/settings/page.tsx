"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

import { useCurrentUser } from "@/modules/auth/hooks/use-current-user";
import { TokenUsageCard } from "@/modules/usage/components/token-usage-card";
import { EmptyStateCard } from "@/shared/components/empty-state-card";
import { PageContainer } from "@/shared/components/page-header";

import { DataExportCard } from "./_components/data-export-card";
import { DataFlowCard } from "./_components/data-flow-card";
import { DeleteSessionsCard } from "./_components/delete-sessions-card";
import { ProfileCard } from "./_components/profile-card";
import { SecurityCard } from "./_components/security-card";
import {
  SettingsFrame,
  SettingsSection,
  SettingsSkeleton,
} from "./_components/settings-layout";

function Settings() {
  const { user, status, error } = useCurrentUser();

  // Scroll to the section a link asked for, once the page has rendered it.
  const requestedSection = useSearchParams().get("section");
  const isSignedIn = Boolean(user);
  useEffect(() => {
    if (!isSignedIn || !requestedSection) return;
    document
      .getElementById(`settings-${requestedSection}`)
      ?.scrollIntoView({ block: "start" });
  }, [isSignedIn, requestedSection]);

  if (status === "loading") return <SettingsSkeleton />;

  if (!user) {
    return (
      <PageContainer>
        <EmptyStateCard
          title={
            error
              ? "We couldn't check that you are signed in"
              : "You're signed out"
          }
          description={error ?? "Sign in to manage your account and your data."}
          primaryAction={{ label: "Sign in", href: "/auth/login" }}
        />
      </PageContainer>
    );
  }

  return (
    <SettingsFrame>
      <SettingsSection
        id="profile"
        title="Profile"
        description="How the app greets you and names you."
      >
        <ProfileCard user={user} />
      </SettingsSection>
      <SettingsSection
        id="security"
        title="Sign-in and security"
        description="Your password, and signing out of this browser."
      >
        <SecurityCard email={user.email ?? ""} />
      </SettingsSection>
      <SettingsSection
        id="usage"
        title="Usage"
        description="What your practice has cost to run."
      >
        <TokenUsageCard />
      </SettingsSection>
      <SettingsSection
        id="data"
        title="Your data"
        description="A copy of everything you've made here."
      >
        <DataExportCard />
      </SettingsSection>
      <SettingsSection
        id="privacy"
        title="Where your data goes"
        description="What leaves this app, and what stays."
      >
        <DataFlowCard />
      </SettingsSection>
      <SettingsSection
        id="delete"
        title="Delete interviews"
        description="Permanent. There is no undo."
      >
        <DeleteSessionsCard />
      </SettingsSection>
    </SettingsFrame>
  );
}

/** Next requires a Suspense boundary around `useSearchParams`. */
export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <Settings />
    </Suspense>
  );
}
