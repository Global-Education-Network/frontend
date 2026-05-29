import { User, Mail, Shield } from "lucide-react";

interface UserData {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface PersonalInfoProps {
  user: UserData;
  config: Record<string, string>;
}

export default function PersonalInfo({ user, config }: PersonalInfoProps) {
  const configEntries = Object.entries(config);

  return (
    <div className="space-y-6">
      <div className="bg-bg-surface border border-border rounded-xl p-6">
        <h2 className="text-xl font-semibold text-white mb-4">
          Personal Information
        </h2>
        <div className="divide-y divide-border">
          <div className="flex items-center gap-4 py-3">
            <User className="w-5 h-5 text-accent-light flex-shrink-0" />
            <span className="text-text-secondary text-sm w-24">Name</span>
            <span className="text-white text-sm">{user.name}</span>
          </div>
          <div className="flex items-center gap-4 py-3">
            <Mail className="w-5 h-5 text-accent-light flex-shrink-0" />
            <span className="text-text-secondary text-sm w-24">Email</span>
            <span className="text-white text-sm">{user.email}</span>
          </div>
          <div className="flex items-center gap-4 py-3">
            <Shield className="w-5 h-5 text-accent-light flex-shrink-0" />
            <span className="text-text-secondary text-sm w-24">Role</span>
            <span className="text-white text-sm capitalize">{user.role}</span>
          </div>
        </div>
      </div>

      <div className="bg-bg-surface border border-border rounded-xl p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Preferences</h2>
        {configEntries.length === 0 ? (
          <p className="text-text-secondary text-sm">No preferences set</p>
        ) : (
          <div className="divide-y divide-border">
            {configEntries.map(([key, value]) => (
              <div key={key} className="flex items-center gap-4 py-3">
                <span className="text-text-secondary text-sm w-24">{key}</span>
                <span className="text-white text-sm">{value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
