import { useState, type ChangeEvent } from 'react';
import { CheckCircle2, FileSpreadsheet, ShieldAlert, Upload, UserPlus } from 'lucide-react';
import { useSda } from '../../context/SdaContext';
import { parseCsvText, stageContactImport, type StagedCsvPreview } from '../../lib/crmImportRules';

interface CrmOperationsPanelProps {
  onNotify: (msg: string) => void;
}

export function CrmOperationsPanel({ onNotify }: CrmOperationsPanelProps) {
  const {
    user,
    allProfiles,
    offers,
    contacts,
    suppressions,
    toggleSuppression,
    commitStagedCsvImport,
    grantOrRevokeOfferAccess,
    dispatchCommunication,
  } = useSda();

  const [searchQuery, setSearchQuery] = useState('');
  const [grantUserId, setGrantUserId] = useState('');
  const [grantOfferId, setGrantOfferId] = useState(offers[0]?.id ?? '');
  const [grantExpiresAt, setGrantExpiresAt] = useState('');

  // Staged CSV Import
  const [csvText, setCsvText] = useState('');
  const [importOfferId, setImportOfferId] = useState('');
  const [preview, setPreview] = useState<StagedCsvPreview | null>(null);
  const [importing, setImporting] = useState(false);

  // Suppression form
  const [supChannel, setSupChannel] = useState<'email' | 'whatsapp'>('email');
  const [supIdentifier, setSupIdentifier] = useState('');

  const filteredContacts = contacts.filter(
    (c) =>
      c.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery)
  );

  const handleCsvFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    const staged = stageContactImport({
      rawRows: parseCsvText(text),
      existingContacts: contacts,
      suppressions,
    });
    setPreview(staged);
  };

  const handleDryRun = () => {
    const staged = stageContactImport({
      rawRows: parseCsvText(csvText),
      existingContacts: contacts,
      suppressions,
    });
    setPreview(staged);
  };

  const handleCommitImport = async () => {
    if (!preview || preview.validCount === 0) return;
    setImporting(true);
    try {
      await commitStagedCsvImport(preview, importOfferId || undefined);
      onNotify(
        `Imported ${preview.validCount} contacts (${preview.suppressedPreservedCount} suppressions preserved).`
      );
      setCsvText('');
      setPreview(null);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Contacts List */}
        <section className="space-y-4 rounded-2xl border border-[#e5e5ea] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">
              Contacts ({contacts.length}) &amp; Registered Users ({allProfiles.length})
            </h2>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, phone..."
              className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-1.5 text-xs"
            />
          </div>
          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {filteredContacts.map((c) => {
              const isEmailSup = suppressions.some(
                (s) => s.channel === 'email' && s.identifier.toLowerCase() === c.email.toLowerCase()
              );
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5e5ea] p-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-[#1d1d1f]">{c.fullName}</p>
                      {isEmailSup && (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                          Unsubscribed
                        </span>
                      )}
                    </div>
                    <p className="text-[#6e6e73]">
                      {c.email} · {c.phone} · /c/{c.sourceCheckoutSlug}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold ${
                        c.status === 'customer'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {c.status}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatchCommunication({
                          channel: 'crm_webhook',
                          recipient: c.email,
                          subjectOrTemplate: 'manual_crm_sync',
                          offerId: offers[0]?.id,
                        });
                        onNotify(`Synced ${c.email} to Lovable CRM.`);
                      }}
                      className="rounded-full border border-[#e5e5ea] px-3 py-1 font-semibold hover:bg-[#f5f5f7]"
                    >
                      Sync CRM
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Source-Scoped Grant & Expiry + Channel Suppression */}
        <div className="space-y-4">
          <section className="space-y-3 rounded-2xl border border-[#e5e5ea] bg-white p-6">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-[#1d1d1f]">
                Source-Scoped Grant &amp; Expiry
              </h2>
            </div>
            <select
              value={grantUserId}
              onChange={(e) => setGrantUserId(e.target.value)}
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
            >
              <option value="">Select Registered User...</option>
              {(allProfiles.length > 0 ? allProfiles : [user]).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.email})
                </option>
              ))}
            </select>
            <select
              value={grantOfferId}
              onChange={(e) => setGrantOfferId(e.target.value)}
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
            >
              <option value="">Select Offer...</option>
              {offers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#6e6e73]">
                Optional Access Expiry (Blank = Lifetime)
              </label>
              <input
                type="datetime-local"
                value={grantExpiresAt}
                onChange={(e) => setGrantExpiresAt(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (!grantUserId || !grantOfferId) return;
                  await grantOrRevokeOfferAccess(
                    grantUserId,
                    grantOfferId,
                    'grant',
                    grantExpiresAt ? new Date(grantExpiresAt).toISOString() : undefined
                  );
                  onNotify('Granted source-scoped offer access.');
                }}
                className="flex-1 rounded-full bg-[#1d1d1f] py-2 text-xs font-semibold text-white"
              >
                Grant Access
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!grantUserId || !grantOfferId) return;
                  await grantOrRevokeOfferAccess(grantUserId, grantOfferId, 'revoke');
                  onNotify('Revoked admin grant (other valid grants preserved).');
                }}
                className="flex-1 rounded-full border border-red-200 bg-red-50 py-2 text-xs font-semibold text-red-700"
              >
                Revoke Admin Grant
              </button>
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-[#e5e5ea] bg-white p-6">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-semibold text-[#1d1d1f]">
                Channel Suppression / Unsubscribed ({suppressions.length})
              </h2>
            </div>
            <div className="flex gap-2">
              <select
                value={supChannel}
                onChange={(e) => setSupChannel(e.target.value as 'email' | 'whatsapp')}
                className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-2.5 py-2 text-xs"
              >
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
              <input
                value={supIdentifier}
                onChange={(e) => setSupIdentifier(e.target.value)}
                placeholder={supChannel === 'email' ? 'user@example.com' : '+919876543210'}
                className="flex-1 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!supIdentifier.trim()) return;
                  await toggleSuppression(supChannel, supIdentifier, true, 'admin_suppressed');
                  setSupIdentifier('');
                  onNotify('Added to channel suppression list.');
                }}
                className="rounded-full bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                Suppress
              </button>
            </div>
            <div className="max-h-36 space-y-1.5 overflow-y-auto">
              {suppressions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border border-[#e5e5ea] px-3 py-1.5 text-xs"
                >
                  <span>
                    <strong className="uppercase">{s.channel}</strong>: {s.identifier}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSuppression(s.channel, s.identifier, false)}
                    className="text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Staged CSV Import */}
      <section className="space-y-4 rounded-2xl border border-[#e5e5ea] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-blue-600" />
            <div>
              <h2 className="text-sm font-semibold text-[#1d1d1f]">
                Staged CSV Customer &amp; Lead Import
              </h2>
              <p className="text-xs text-[#6e6e73]">
                Format: <code>full_name,email,phone</code> · Deduplicates rows and preserves email/WhatsApp suppressions.
              </p>
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e5e5ea] bg-[#f5f5f7] px-4 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-slate-200/70">
            <Upload className="h-3.5 w-3.5" />
            Upload CSV
            <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="hidden" />
          </label>
        </div>

        <textarea
          rows={3}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder={'full_name,email,phone\nRahul Sharma,rahul@example.com,+919876543210'}
          className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] p-3 font-mono text-xs"
        />

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={importOfferId}
            onChange={(e) => setImportOfferId(e.target.value)}
            className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
          >
            <option value="">Import contacts only (no offer grant)</option>
            {offers.map((o) => (
              <option key={o.id} value={o.id}>
                Also grant offer: {o.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleDryRun}
            disabled={!csvText.trim()}
            className="rounded-full border border-[#e5e5ea] px-4 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50"
          >
            Preview Dry-Run
          </button>
          {preview && preview.validCount > 0 && (
            <button
              type="button"
              onClick={handleCommitImport}
              disabled={importing}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {importing ? 'Importing...' : `Commit ${preview.validCount} Contacts`}
            </button>
          )}
        </div>

        {preview && (
          <div className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] p-4 text-xs space-y-2">
            <p className="font-semibold text-[#1d1d1f]">
              Dry-Run Summary: {preview.insertCount} new · {preview.updateCount} updates ·{' '}
              {preview.errorCount} errors · {preview.suppressedPreservedCount} suppressions preserved
            </p>
            <div className="max-h-40 space-y-1 overflow-y-auto">
              {preview.rows.map((r) => (
                <div key={r.rowNumber} className="flex items-center justify-between text-[11px]">
                  <span>
                    Row {r.rowNumber}: {r.fullName} ({r.email})
                  </span>
                  <span
                    className={
                      r.action === 'error'
                        ? 'font-semibold text-red-600'
                        : 'font-semibold text-emerald-700'
                    }
                  >
                    {r.action === 'error' ? r.error : r.action.toUpperCase()}
                    {r.emailSuppressed ? ' · SUPPRESSED' : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
