import { Image as ImageIcon, Plus, Trash2, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useSda } from '../../context/SdaContext';

export function BrandingPanel({ onNotify }: { onNotify: (msg: string) => void }) {
  const { siteSettings, saveSiteSettings, uploadPublicAsset } = useSda();
  const [siteName, setSiteName] = useState(siteSettings.siteName);
  const [tagline, setTagline] = useState(siteSettings.tagline);
  const [logoUrl, setLogoUrl] = useState(siteSettings.logoUrl);
  const [primaryColor, setPrimaryColor] = useState(siteSettings.primaryColor);
  const [navLinks, setNavLinks] = useState(siteSettings.navLinks);
  const [uploading, setUploading] = useState(false);

  const handleLogoUpload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadPublicAsset(file, 'logos');
      setLogoUrl(url);
      onNotify('Logo uploaded to storage.');
    } catch (err) {
      onNotify(`Upload failed: ${(err as Error).message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    await saveSiteSettings({
      id: 'default',
      siteName: siteName.trim() || 'SuperDads Alliance',
      tagline: tagline.trim(),
      logoUrl: logoUrl.trim(),
      primaryColor,
      navLinks: navLinks.filter((l) => l.label.trim() && l.to.trim()),
    });
    onNotify('Site branding & navigation saved.');
  };

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6 rounded-2xl border border-[#e5e5ea] bg-white p-6">
      <div>
        <h2 className="text-base font-semibold text-[#1d1d1f]">Site Branding &amp; Top Navigation</h2>
        <p className="mt-1 text-xs text-[#6e6e73]">
          Customize your LMS name, logo, accent color, and header links (e.g., SuperDads Activation Hub).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-[#1d1d1f]">LMS Brand Name</label>
          <input
            type="text"
            required
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1d1d1f]">Primary Accent Color</label>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              type="color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="h-9 w-12 cursor-pointer rounded-lg border border-[#e5e5ea]"
            />
            <input
              type="text"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="flex-1 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs font-mono"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#1d1d1f]">Tagline</label>
        <input
          type="text"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
        />
      </div>

      {/* Logo Upload */}
      <div>
        <label className="block text-xs font-semibold text-[#1d1d1f]">Brand Logo</label>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          {logoUrl ? (
            <img src={logoUrl} alt="Brand logo" className="h-12 w-12 rounded-xl border object-cover" />
          ) : (
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-[#d1d5db] bg-[#f5f5f7] text-[#6e6e73]">
              <ImageIcon className="h-5 w-5" />
            </span>
          )}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e5e5ea] bg-white px-4 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? 'Uploading...' : 'Upload Logo'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleLogoUpload(e.target.files?.[0])}
            />
          </label>
          <input
            type="url"
            placeholder="Or paste logo URL..."
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            className="flex-1 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* Top Nav Links */}
      <div>
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-[#1d1d1f]">Header Navigation Links</label>
          <button
            type="button"
            onClick={() => setNavLinks([...navLinks, { label: '', to: '' }])}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600"
          >
            <Plus className="h-3.5 w-3.5" /> Add Link
          </button>
        </div>
        <div className="mt-2 space-y-2">
          {navLinks.map((link, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Label (e.g. Activation Hub)"
                value={link.label}
                onChange={(e) =>
                  setNavLinks(navLinks.map((l, idx) => (idx === i ? { ...l, label: e.target.value } : l)))
                }
                className="w-1/3 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="/courses or https://..."
                value={link.to}
                onChange={(e) =>
                  setNavLinks(navLinks.map((l, idx) => (idx === i ? { ...l, to: e.target.value } : l)))
                }
                className="flex-1 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => setNavLinks(navLinks.filter((_, idx) => idx !== i))}
                className="p-2 text-zinc-400 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <button
        type="submit"
        className="rounded-full bg-[#1d1d1f] px-6 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
      >
        Save Branding &amp; Navigation
      </button>
    </form>
  );
}
