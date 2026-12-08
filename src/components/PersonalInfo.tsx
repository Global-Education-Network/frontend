import { Mail, Shield, User } from "lucide-react";
import type { CurrentUser } from "../api/types";

function InfoRow({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="flex items-center gap-4 py-3.5">
      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-accent/10">
        <Icon className="h-4.5 w-4.5 text-accent-light" />
      </span>
      <span className="w-20 flex-shrink-0 text-sm text-text-secondary">{label}</span>
      <span className="min-w-0 truncate text-sm text-text-primary" title={value}>
        {value}
      </span>
    </div>
  );
}

/** Read-only profile, for admins too: admins change their own details in the Admin view. */
export default function PersonalInfo({ user }: { user: CurrentUser }) {
  return (
    <div className="divide-y divide-border">
      <InfoRow icon={User} label="Name" value={user.name} />
      <InfoRow icon={Mail} label="Email" value={user.email} />
      <InfoRow icon={Shield} label="Role" value={user.role === "admin" ? "Admin" : "User"} />
    </div>
  );
}
