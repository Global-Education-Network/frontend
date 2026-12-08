import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { MonitorSmartphone, RefreshCw } from "lucide-react";
import { getConfig, logOut, updateConfig } from "../api/client";
import { getUserMessage } from "../api/errors";
import type { UserConfig } from "../api/types";
import InvoiceSettingsForm from "../components/InvoiceSettingsForm";
import Page from "../components/Page";
import PersonalInfo from "../components/PersonalInfo";
import { Button, Card, Message, Skeleton } from "../components/ui";
import { useCurrentUser } from "../context/CurrentUser";
import { spring } from "../lib/motion";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 text-[17px] font-semibold tracking-tight text-text-primary">{children}</h2>;
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading invoice settings">
      {[0, 1, 2].map((i) => (
        <div key={i} className="grid gap-3 sm:grid-cols-[14rem_1fr] sm:gap-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-11 w-full sm:max-w-56" />
        </div>
      ))}
    </div>
  );
}

export default function MyAccount() {
  const { user } = useCurrentUser();
  const [config, setConfig] = useState<UserConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setConfig(await getConfig());
    } catch (err) {
      setError(getUserMessage(err));
    }
  }, []);

  useEffect(() => {
    let active = true;
    getConfig().then(
      (c) => active && setConfig(c),
      (err) => active && setError(getUserMessage(err))
    );
    return () => {
      active = false;
    };
  }, []);

  if (!user) return null;

  return (
    <Page title="My Account" subtitle="Your profile and how you're invoiced">
      <div className="space-y-6">
        <Card>
          <SectionTitle>Personal Information</SectionTitle>
          <PersonalInfo user={user} />
        </Card>

        <Card>
          <SectionTitle>Invoice Settings</SectionTitle>
          {error ? (
            <div className="space-y-4">
              <Message tone="error">{error}</Message>
              <Button variant="secondary" size="sm" onClick={() => void load()}>
                <RefreshCw className="h-4 w-4" />
                Try again
              </Button>
            </div>
          ) : config ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={spring.default}>
              <InvoiceSettingsForm mode="user" idPrefix="my-account" initial={config} onSave={updateConfig} />
            </motion.div>
          ) : (
            <SettingsSkeleton />
          )}
        </Card>

        <LogOutEverywhere />
      </div>
    </Page>
  );
}

/** For a lost device or a shared computer: ends every session, this one included. */
function LogOutEverywhere() {
  const [pending, setPending] = useState(false);

  return (
    <div className="flex flex-col gap-4 px-1 pt-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <MonitorSmartphone className="mt-0.5 h-5 w-5 flex-shrink-0 text-text-secondary" />
        <div>
          <p className="text-sm font-medium text-text-primary">Signed in somewhere else?</p>
          <p className="text-sm text-text-secondary text-pretty">
            Lost a device or used a shared computer? Log out everywhere, including here.
          </p>
        </div>
      </div>
      <Button
        variant="secondary"
        size="sm"
        loading={pending}
        className="flex-shrink-0 self-start sm:self-auto"
        onClick={() => {
          setPending(true);
          void logOut("global");
        }}
      >
        Log out of all devices
      </Button>
    </div>
  );
}
