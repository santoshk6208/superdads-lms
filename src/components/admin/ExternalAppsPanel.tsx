import { ExternalLink, Globe, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useSda } from '../../context/SdaContext';
import type { ExternalAppRecord } from '../../lib/externalAppRules';

export function ExternalAppsPanel({ onNotify }: { onNotify: (msg: string) => void }) {
  const { externalApps, offers, saveExternalApp, deleteExternalApp, launchExternalApp } = useSda();

  const [editingId, setEditingId] = useState<string | undefined>();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<ExternalAppRecord['category']>('activation_hub');
  const [launchUrl, setLaunchUrl] = useState('https://superdadsalliance.com');
  const [ssoMode, setSsoMode] = useState<ExternalAppRecord['ssoMode']>('link_only');
  const [requiredOfferIds, setRequiredOfferIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  const resetForm = () => {
    setEditingId(undefined);
    setName('');
    setSlug('');
    setCategory('activation_hub');
    setLaunchUrl('https://superdadsalliance.com');
    setSsoMode('link_only');
    setRequiredOfferIds([]);
    setIsActive(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !launchUrl.trim()) return;
    await saveExternalApp({
      id: editingId,
      slug: slug.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: name.trim(),
      category,
      launchUrl: launchUrl.trim(),
      ssoMode,
      requiredOfferIds,
      isActive,
    });
    onNotify(editingId ? 'External app updated.' : 'External app registered.');
    resetForm();
  };

  const handleEdit = (app: ExternalAppRecord) => {
    setEditingId(app.id);
    setName(app.name);
    setSlug(app.slug);
    setCategory(app.category);
    setLaunchUrl(app.launchUrl);
    setSsoMode(app.ssoMode);
    setRequiredOfferIds(app.requiredOfferIds);
    setIsActive(app.isActive);
  };

  const handleTestLaunch = async (appSlug: string) => {
    try {
      const url = await launchExternalApp(appSlug);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Launch blocked.');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-[28px] border border-[#e5e5ea] bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#1d1d1f]">
              Ecosystem Apps &amp; Scoped SSO Connections
            </h2>
            <p className="text-xs text-[#6e6e73]">
              Configure external apps (Activation Hub, Emotional Leadership, SuperDads Era, Blog, YouTube, Instagram) without rebuilding them inside the LMS.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="App Name (e.g. SuperDads Activation Hub)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="Slug (auto-generated if empty)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExternalAppRecord['category'])}
            className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
          >
            <option value="activation_hub">Activation Hub</option>
            <option value="emotional_leadership">Emotional Leadership</option>
            <option value="superdads_era">SuperDads Era</option>
            <option value="blog">Blog</option>
            <option value="youtube">YouTube</option>
            <option value="instagram">Instagram</option>
            <option value="custom">Custom App</option>
          </select>
          <select
            value={ssoMode}
            onChange={(e) => setSsoMode(e.target.value as ExternalAppRecord['ssoMode'])}
            className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
          >
            <option value="link_only">Direct External Link</option>
            <option value="signed_handoff">Short-Lived SSO Handoff Token</option>
          </select>
          <input
            type="url"
            required
            placeholder="https://..."
            value={launchUrl}
            onChange={(e) => setLaunchUrl(e.target.value)}
            className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs sm:col-span-2"
          />
        </div>

        <div className="rounded-2xl bg-[#f5f5f7] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
            Required Offerings (empty = open to all members)
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {offers.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() =>
                  setRequiredOfferIds((prev) =>
                    prev.includes(o.id) ? prev.filter((id) => id !== o.id) : [...prev, o.id]
                  )
                }
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  requiredOfferIds.includes(o.id)
                    ? 'bg-blue-600 text-white'
                    : 'border border-[#e5e5ea] bg-white text-[#1d1d1f]'
                }`}
              >
                {o.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs text-[#1d1d1f]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Active in Ecosystem Registry
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{editingId ? 'Update App' : 'Save External App'}</span>
          </button>
        </div>
      </form>

      <div className="rounded-[28px] border border-[#e5e5ea] bg-white p-6">
        <h3 className="text-sm font-semibold text-[#1d1d1f]">
          Registered Ecosystem Apps ({externalApps.length})
        </h3>
        <div className="mt-4 space-y-2.5">
          {externalApps.map((app) => (
            <div
              key={app.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5e5ea] bg-[#f5f5f7] px-4 py-3 text-xs"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-semibold text-[#1d1d1f]">
                  <Globe className="h-3.5 w-3.5 text-blue-600" />
                  <span>{app.name}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#6e6e73]">
                    {app.ssoMode}
                  </span>
                  {!app.isActive && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      Inactive
                    </span>
                  )}
                </p>
                <p className="truncate text-[11px] text-[#6e6e73]">{app.launchUrl}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleTestLaunch(app.slug)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#e5e5ea] bg-white px-3 py-1 text-[11px] font-semibold text-[#1d1d1f] hover:bg-zinc-100"
                >
                  <ExternalLink className="h-3 w-3" /> Launch
                </button>
                <button
                  type="button"
                  onClick={() => handleEdit(app)}
                  className="rounded-full border border-[#e5e5ea] bg-white px-3 py-1 text-[11px] font-semibold text-blue-600 hover:bg-blue-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteExternalApp(app.id)}
                  className="rounded-full p-1.5 text-[#6e6e73] hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
