import { useState } from 'react';
import { Loading } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { useApiData } from '../../hooks/useApiData';
import { api, json } from '../../lib/api';
import type { Settings } from '../../shared/types';
import './SettingsPage.css';

const colors = ['#8b5cf6', '#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#ec4899'];

export function SettingsPage() {
  const { data, loading, setData } = useApiData<{ settings: Settings }>(
    '/settings',
    {} as { settings: Settings },
  );
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  if (loading) return <Loading />;
  const update = async (change: Partial<Settings>) => {
    const next = { ...data.settings, ...change };
    setData({ settings: next });
    setSaving(true);
    try {
      const result = await api<{ settings: Settings }>('/settings', {
        method: 'PATCH',
        ...json(change),
      });
      setData(result);
      document.documentElement.dataset.theme = result.settings.theme;
      document.documentElement.style.setProperty('--primary', result.settings.accentColor);
      toast('Settings saved.');
    } finally {
      setSaving(false);
    }
  };
  const { settings } = data;
  return (
    <main className="page settings-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">{saving ? 'Saving…' : 'Personalize NoteFlow'}</p>
          <h1>Settings</h1>
        </div>
      </div>
      <section className="settings-section">
        <h2>Appearance</h2>
        <div className="setting-row">
          <div>
            <strong>Theme</strong>
            <small>Choose the interface color scheme</small>
          </div>
          <select
            value={settings.theme}
            onChange={(event) => void update({ theme: event.target.value as Settings['theme'] })}
          >
            <option value="dark">Dark mode</option>
            <option value="light">Light mode</option>
          </select>
        </div>
        <div className="setting-row">
          <div>
            <strong>Accent color</strong>
            <small>Choose your highlight color</small>
          </div>
          <div className="color-picker">
            {colors.map((color) => (
              <button
                key={color}
                className={settings.accentColor === color ? 'selected' : ''}
                style={{ background: color }}
                onClick={() => void update({ accentColor: color })}
                aria-label={`Use ${color}`}
              />
            ))}
          </div>
        </div>
      </section>
      <section className="settings-section">
        <h2>General</h2>
        <Toggle
          label="Auto save"
          description="Save note changes while editing"
          checked={settings.autoSave}
          onChange={(autoSave) => void update({ autoSave })}
        />
        <Toggle
          label="Confirm before deleting"
          description="Ask before destructive actions"
          checked={settings.confirmBeforeDelete}
          onChange={(confirmBeforeDelete) => void update({ confirmBeforeDelete })}
        />
      </section>
      <section className="settings-section">
        <h2>About</h2>
        <div className="setting-row">
          <span>Version</span>
          <span>1.0.0</span>
        </div>
      </section>
    </main>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="setting-row">
      <div>
        <strong>{label}</strong>
        <small>{description}</small>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        className={`toggle ${checked ? 'on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}
