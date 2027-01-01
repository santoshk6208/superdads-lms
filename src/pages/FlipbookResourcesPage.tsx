import {
  ArrowLeft,
  Edit3,
  ExternalLink,
  FolderOpen,
  Globe,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';
import type { CommunityResource } from '../types/sda';

export function FlipbookResourcesPage() {
  const {
    user,
    communityResources,
    saveCommunityResource,
    deleteCommunityResource,
    uploadPublicAsset,
  } = useSda();

  const isAdmin = user.role === 'admin';
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Community');
  const [url, setUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [sourceType, setSourceType] = useState<'community' | 'external' | 'affiliate'>('community');
  const [badgeText, setBadgeText] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [position, setPosition] = useState(1);

  const visibleResources = communityResources.filter((r) => isAdmin || r.isPublished);
  const categories = ['All', ...Array.from(new Set(visibleResources.map((r) => r.category)))];
  const filteredResources =
    selectedCategory === 'All'
      ? visibleResources
      : visibleResources.filter((r) => r.category === selectedCategory);

  const openNew = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory('Community');
    setUrl('');
    setThumbnailUrl('');
    setSourceType('community');
    setBadgeText('');
    setIsPublished(true);
    setPosition(communityResources.length + 1);
    setModalOpen(true);
  };

  const openEdit = (r: CommunityResource) => {
    setEditingId(r.id);
    setTitle(r.title);
    setDescription(r.description);
    setCategory(r.category);
    setUrl(r.url);
    setThumbnailUrl(r.thumbnailUrl ?? '');
    setSourceType(r.sourceType);
    setBadgeText(r.badgeText ?? '');
    setIsPublished(r.isPublished);
    setPosition(r.position);
    setModalOpen(true);
  };

  const handleThumbUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadPublicAsset(file, 'resource-thumbnails');
      setThumbnailUrl(uploaded);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    setSaving(true);
    try {
      await saveCommunityResource({
        id: editingId ?? undefined,
        title: title.trim(),
        description: description.trim(),
        category: category.trim() || 'Community',
        url: url.trim(),
        thumbnailUrl: thumbnailUrl.trim() || undefined,
        sourceType,
        badgeText: badgeText.trim() || undefined,
        isPublished,
        position,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r: CommunityResource) => {
    if (!window.confirm(`Delete resource "${r.title}"?`)) return;
    await deleteCommunityResource(r.id);
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Resources · Curated Links & Tools" />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6e6e73] hover:text-[#1d1d1f]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
            </Link>
            <h1 className="mt-2 text-2xl font-semibold text-[#1d1d1f]">
              Community &amp; Partner Resources
            </h1>
            <p className="text-xs text-[#6e6e73]">
              Curated tools, community guides, and partner links shared for SuperDads members.
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Add Resource
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        {categories.length > 1 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? 'bg-[#1d1d1f] text-white'
                    : 'border border-[#e5e5ea] bg-white text-[#1d1d1f] hover:bg-zinc-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Formatted Grid */}
        {filteredResources.length === 0 ? (
          <div className="mt-8 rounded-[26px] border border-dashed border-[#d2d2d7] bg-white p-12 text-center">
            <FolderOpen className="mx-auto h-9 w-9 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-[#1d1d1f]">No resources yet</h2>
            <p className="mt-1 text-xs text-[#6e6e73]">
              {isAdmin
                ? 'Click "Add Resource" above to share community links, external guides, or affiliate partner links.'
                : 'Your community resources will appear here once shared by the admin.'}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredResources.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-white transition hover:border-slate-300"
              >
                <div>
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="h-40 w-full object-cover bg-slate-100"
                    />
                  ) : (
                    <div className="flex h-28 items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200/70">
                      {item.sourceType === 'affiliate' ? (
                        <Sparkles className="h-7 w-7 text-amber-600" />
                      ) : (
                        <Globe className="h-7 w-7 text-blue-600" />
                      )}
                    </div>
                  )}

                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        <Tag className="h-2.5 w-2.5" />
                        {item.category}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          item.sourceType === 'affiliate'
                            ? 'bg-amber-50 text-amber-700'
                            : item.sourceType === 'external'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {item.sourceType === 'affiliate' ? 'Partner / Affiliate' : item.sourceType}
                      </span>
                      {item.badgeText && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          {item.badgeText}
                        </span>
                      )}
                      {isAdmin && !item.isPublished && (
                        <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
                          Draft
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-base font-semibold text-[#1d1d1f]">{item.title}</h3>
                    {item.description && (
                      <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#6e6e73]">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3.5">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    <span>Open Resource</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                        title="Edit resource"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        title="Delete resource"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ADMIN-ONLY ADD/EDIT MODAL */}
      {isAdmin && modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Resource' : 'Add Resource to /resources'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., SuperDads Morning Journal"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Community, Tool, Book, Guide"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Source Type
                </label>
                <select
                  value={sourceType}
                  onChange={(e) =>
                    setSourceType(e.target.value as 'community' | 'external' | 'affiliate')
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="community">Community Resource</option>
                  <option value="external">External Link</option>
                  <option value="affiliate">Affiliate Link</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Optional Badge (e.g., Partner Deal)
                </label>
                <input
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  placeholder="20% Off"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Destination URL / Affiliate Link
              </label>
              <input
                required
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Why this resource helps SuperDads..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Thumbnail Image (Upload or URL)
              </label>
              <div className="flex gap-2">
                <input
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleThumbUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div>
                <p className="text-xs font-semibold text-slate-900">Published to Members</p>
                <p className="text-[11px] text-slate-500">
                  Visible in the /resources grid for all community members.
                </p>
              </div>
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-blue-600"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Resource'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
