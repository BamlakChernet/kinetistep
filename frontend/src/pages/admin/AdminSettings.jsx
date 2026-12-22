import { useState } from 'react';
import { Save, User, Bell, Shield, Database } from 'lucide-react';
import Header from '../../components/layout/Header';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import { API_BASE_URL, USE_MOCK } from '../../api/config';
import './AdminSettings.css';

const NOTIF_STORAGE_KEY = 'ks_admin_demo_notifications';
const DEFAULT_NOTIFICATIONS = {
  offlineAlerts: true,
  batteryAlerts: true,
  weeklyReport: true,
  maintenanceAlerts: true,
};

const readStoredNotifications = () => {
  try {
    const raw = localStorage.getItem(NOTIF_STORAGE_KEY);
    if (!raw) return DEFAULT_NOTIFICATIONS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_NOTIFICATIONS, ...parsed };
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
};

const SettingsSection = ({ title, icon: Icon, children }) => (
  <div className="settings-section">
    <div className="settings-section-header">
      <Icon size={16} />
      <h3>{title}</h3>
    </div>
    <div className="settings-section-body">{children}</div>
  </div>
);

const AdminSettings = () => {
  const { user, updateUser } = useAuth();
  const { addToast } = useToast();
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '', email: user?.email || '' });
  const [profileError, setProfileError] = useState('');
  const [notifications, setNotifications] = useState(readStoredNotifications);

  const realBusinessAuth = import.meta.env.VITE_USE_MOCK_AUTH === 'false' || !USE_MOCK;

  const handleSaveProfile = () => {
    const trimmedName = profile.name.trim();
    if (!trimmedName) {
      setProfileError('Full name is required.');
      return;
    }
    setProfileError('');
    updateUser({
      name: trimmedName,
      phone: profile.phone.trim(),
      email: profile.email.trim(),
    });
    addToast({ message: 'Demo profile saved locally', type: 'success' });
  };

  const toggleNotification = (key) => {
    setNotifications((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(next));
      } catch { }
      return next;
    });
  };

  return (
    <div className="admin-settings">
      <Header title="Settings" subtitle="Account info, local demo preferences, and runtime configuration" />

      <div className="page-content page-enter">
        <div className="settings-layout">

          <SettingsSection title="Profile (Local Demo Session)" icon={User}>
            <p className="settings-hint">Stored in this browser for the demo Admin session only — not synced to the backend.</p>
            <Input
              label="Full Name"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              error={profileError}
            />
            <Input label="Phone Number" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            <Input label="Email" type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
            <Button variant="primary" size="sm" icon={Save} onClick={handleSaveProfile}>Save Local Profile</Button>
          </SettingsSection>

          <SettingsSection title="Notification Preferences (Local Demo)" icon={Bell}>
            <p className="settings-hint">Preferences persist in this browser only. No server alerts or emails are sent in this version.</p>
            {Object.entries({
              offlineAlerts: 'Tile offline alerts',
              batteryAlerts: 'Low battery alerts',
              weeklyReport: 'Weekly summary emails',
              maintenanceAlerts: 'Maintenance reminders',
            }).map(([key, label]) => (
              <div key={key} className="toggle-row" onClick={() => toggleNotification(key)}>
                <span id={`notif-label-${key}`}>{label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifications[key]}
                  aria-labelledby={`notif-label-${key}`}
                  className={`toggle ${notifications[key] ? 'on' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleNotification(key);
                  }}
                />
              </div>
            ))}
          </SettingsSection>

          <SettingsSection title="System" icon={Database}>
            <div className="system-info-row"><span>Backend URL</span><code>{API_BASE_URL}</code></div>
            <div className="system-info-row"><span>Data Mode</span><code>{USE_MOCK ? 'Mock data' : 'Live backend'}</code></div>
            <div className="system-info-row">
              <span>Auth Mode</span>
              <code>{realBusinessAuth ? 'Real Business auth · Admin demo' : 'Demo mock auth'}</code>
            </div>
            <div className="system-info-row"><span>Frontend Version</span><code>0.1.0</code></div>
          </SettingsSection>

          <SettingsSection title="Security" icon={Shield}>
            <p className="settings-hint">
              Admin access currently uses a frontend-only demo session without a password. Real backend authentication (bcrypt + JWT) is implemented for Business Client accounts only.
            </p>
            <Button variant="ghost" size="sm" disabled>Password change unavailable (demo account)</Button>
          </SettingsSection>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
