import { Mail, MessageSquare, Play, Plus, Send, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useSda } from '../../context/SdaContext';
import { resolveBroadcastAudience, type MessageTemplateRecord } from '../../lib/commsRules';

export function CommsAutomationPanel({
  channel,
  onNotify,
}: {
  channel: 'email_resend' | 'whatsapp_wati';
  onNotify: (msg: string) => void;
}) {
  const {
    offers,
    contacts,
    orders,
    suppressions,
    messageTemplates,
    broadcastRecords,
    outboxEvents,
    saveMessageTemplate,
    deleteMessageTemplate,
    sendAudienceBroadcast,
    processOutboxNow,
  } = useSda();

  // Template form
  const [tplName, setTplName] = useState('');
  const [tplTrigger, setTplTrigger] = useState<MessageTemplateRecord['triggerEvent']>('manual');
  const [tplSubject, setTplSubject] = useState('');
  const [tplBody, setTplBody] = useState('');

  // Broadcast form
  const [bcTitle, setBcTitle] = useState('');
  const [bcTemplateId, setBcTemplateId] = useState('');
  const [bcSubject, setBcSubject] = useState('');
  const [bcBody, setBcBody] = useState('');
  const [includeOfferIds, setIncludeOfferIds] = useState<string[]>([]);
  const [excludeOfferIds, setExcludeOfferIds] = useState<string[]>([]);
  const [sendingBc, setSendingBc] = useState(false);
  const [runningOutbox, setRunningOutbox] = useState(false);

  const channelTemplates = messageTemplates.filter((t) => t.channel === channel);
  const channelBroadcasts = broadcastRecords.filter((b) => b.channel === channel);

  const audiencePreview = useMemo(() => {
    const activeGrantOfferIdsByContact: Record<string, string[]> = {};
    for (const c of contacts) {
      const paidOffers = orders
        .filter((o) => o.contactId === c.id && o.status === 'paid')
        .map((o) => o.offerId);
      if (paidOffers.length > 0) activeGrantOfferIdsByContact[c.id] = paidOffers;
    }
    return resolveBroadcastAudience({
      contacts,
      channel,
      includeOfferIds,
      excludeOfferIds,
      suppressions,
      activeGrantOfferIdsByContact,
    });
  }, [contacts, orders, channel, includeOfferIds, excludeOfferIds, suppressions]);

  const handleSaveTemplate = async (e: FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplSubject.trim() || !tplBody.trim()) return;
    await saveMessageTemplate({
      name: tplName,
      channel,
      triggerEvent: tplTrigger,
      subjectOrTemplate: tplSubject,
      body: tplBody,
      isActive: true,
    });
    setTplName('');
    setTplSubject('');
    setTplBody('');
    onNotify('Message template saved.');
  };

  const handleSelectTemplate = (id: string) => {
    setBcTemplateId(id);
    const tpl = channelTemplates.find((t) => t.id === id);
    if (tpl) {
      setBcSubject(tpl.subjectOrTemplate);
      setBcBody(tpl.body);
      if (!bcTitle) setBcTitle(tpl.name);
    }
  };

  const toggleOfferSelection = (list: string[], setList: (v: string[]) => void, offerId: string) => {
    setList(list.includes(offerId) ? list.filter((id) => id !== offerId) : [...list, offerId]);
  };

  const handleSendBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    if (!bcTitle.trim() || !bcSubject.trim() || !bcBody.trim()) return;
    setSendingBc(true);
    try {
      const res = await sendAudienceBroadcast({
        title: bcTitle,
        channel,
        templateId: bcTemplateId || undefined,
        subjectOrTemplate: bcSubject,
        body: bcBody,
        includeOfferIds,
        excludeOfferIds,
      });
      onNotify(
        `Broadcast sent: ${res.sent} delivered, ${res.suppressed} suppressed, ${res.failed} failed.`
      );
      setBcTitle('');
      setBcSubject('');
      setBcBody('');
      setBcTemplateId('');
    } finally {
      setSendingBc(false);
    }
  };

  const handleRunOutbox = async () => {
    setRunningOutbox(true);
    try {
      const res = await processOutboxNow();
      onNotify(
        `Outbox worker: ${res.processed} processed, ${res.retried} retried, ${res.failed} failed, ${res.publishedScheduledPosts} scheduled posts published.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Outbox worker failed.');
    } finally {
      setRunningOutbox(false);
    }
  };

  return (
    <div className="space-y-6 pt-2">
      {/* 1. Templates */}
      <div className="rounded-[28px] border border-[#e5e5ea] bg-white p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {channel === 'email_resend' ? (
              <Mail className="h-4 w-4 text-blue-600" />
            ) : (
              <MessageSquare className="h-4 w-4 text-emerald-600" />
            )}
            <h3 className="text-base font-semibold text-[#1d1d1f]">
              {channel === 'email_resend' ? 'Email Templates (Resend)' : 'WhatsApp Templates (Wati)'}
            </h3>
          </div>
          <span className="text-xs text-[#6e6e73]">Supports {'{{name}}'}, {'{{offer_title}}'}</span>
        </div>

        <form onSubmit={handleSaveTemplate} className="mt-4 grid gap-3 rounded-2xl bg-[#f5f5f7] p-4 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Template name (e.g. Workshop Reminder)"
            value={tplName}
            onChange={(e) => setTplName(e.target.value)}
            className="rounded-xl border border-[#e5e5ea] bg-white px-3 py-2 text-xs"
          />
          <select
            value={tplTrigger}
            onChange={(e) => setTplTrigger(e.target.value as MessageTemplateRecord['triggerEvent'])}
            className="rounded-xl border border-[#e5e5ea] bg-white px-3 py-2 text-xs"
          >
            <option value="manual">Manual / Broadcast</option>
            <option value="order_paid">Trigger: Order Paid</option>
            <option value="order_refunded">Trigger: Order Refunded</option>
            <option value="event_reminder">Trigger: Event Reminder</option>
            <option value="lead_captured">Trigger: Lead Captured</option>
          </select>
          <input
            type="text"
            required
            placeholder={channel === 'email_resend' ? 'Email Subject' : 'Wati Template Name'}
            value={tplSubject}
            onChange={(e) => setTplSubject(e.target.value)}
            className="rounded-xl border border-[#e5e5ea] bg-white px-3 py-2 text-xs sm:col-span-2"
          />
          <textarea
            required
            rows={2}
            placeholder="Template body (e.g. Hi {{name}}, welcome to {{offer_title}}!)"
            value={tplBody}
            onChange={(e) => setTplBody(e.target.value)}
            className="rounded-xl border border-[#e5e5ea] bg-white px-3 py-2 text-xs sm:col-span-2"
          />
          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Template
            </button>
          </div>
        </form>

        {channelTemplates.length > 0 && (
          <div className="mt-4 space-y-2">
            {channelTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#e5e5ea] px-4 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#1d1d1f]">
                    {tpl.name}{' '}
                    <span className="ml-1.5 rounded-full bg-[#f5f5f7] px-2 py-0.5 text-[10px] font-medium text-[#6e6e73]">
                      {tpl.triggerEvent}
                    </span>
                  </p>
                  <p className="truncate text-[11px] text-[#6e6e73]">{tpl.subjectOrTemplate}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteMessageTemplate(tpl.id)}
                  className="rounded-full p-1.5 text-[#6e6e73] hover:bg-rose-50 hover:text-rose-600"
                  title="Delete template"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Audience Broadcasts */}
      <div className="rounded-[28px] border border-[#e5e5ea] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#1d1d1f]">
              Offer-Scoped Broadcast ({channel === 'email_resend' ? 'Email' : 'WhatsApp'})
            </h3>
            <p className="text-xs text-[#6e6e73]">
              Deduplicates overlapping contacts, enforces exclusions over inclusions, and skips suppressed recipients.
            </p>
          </div>
          <span className="rounded-full bg-[#eff6ff] px-3 py-1 text-xs font-semibold text-[#2563eb]">
            {audiencePreview.eligible.length} eligible · {audiencePreview.suppressed.length} suppressed
          </span>
        </div>

        <form onSubmit={handleSendBroadcast} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Broadcast campaign title"
              value={bcTitle}
              onChange={(e) => setBcTitle(e.target.value)}
              className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
            />
            <select
              value={bcTemplateId}
              onChange={(e) => handleSelectTemplate(e.target.value)}
              className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
            >
              <option value="">Load from template (optional)...</option>
              {channelTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#f5f5f7] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                Include Offerings (empty = all)
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {offers.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => toggleOfferSelection(includeOfferIds, setIncludeOfferIds, o.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      includeOfferIds.includes(o.id)
                        ? 'bg-blue-600 text-white'
                        : 'border border-[#e5e5ea] bg-white text-[#1d1d1f]'
                    }`}
                  >
                    {o.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-2xl bg-[#f5f5f7] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                Exclude Offerings (wins over include)
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {offers.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => toggleOfferSelection(excludeOfferIds, setExcludeOfferIds, o.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      excludeOfferIds.includes(o.id)
                        ? 'bg-rose-600 text-white'
                        : 'border border-[#e5e5ea] bg-white text-[#1d1d1f]'
                    }`}
                  >
                    {o.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <input
            type="text"
            required
            placeholder={channel === 'email_resend' ? 'Email subject' : 'Wati template name'}
            value={bcSubject}
            onChange={(e) => setBcSubject(e.target.value)}
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
          />
          <textarea
            required
            rows={2}
            placeholder="Message body (supports {{name}})..."
            value={bcBody}
            onChange={(e) => setBcBody(e.target.value)}
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sendingBc || audiencePreview.eligible.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sendingBc ? 'Sending...' : `Send Broadcast (${audiencePreview.eligible.length})`}</span>
            </button>
          </div>
        </form>

        {channelBroadcasts.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-[#f5f5f7] pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
              Broadcast History
            </p>
            {channelBroadcasts.slice(0, 5).map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-xl border border-[#e5e5ea] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#1d1d1f]">{b.title}</p>
                  <p className="text-[11px] text-[#6e6e73]">
                    {b.sentCount} sent · {b.suppressedCount} suppressed · {b.failedCount} failed
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Outbox Automation Worker */}
      <div className="rounded-[28px] border border-[#e5e5ea] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#1d1d1f]">Automation Outbox Queue</h3>
            <p className="text-xs text-[#6e6e73]">
              Processes transactional events (`order.paid`, `order.refunded`) & due scheduled posts with exponential backoff retries.
            </p>
          </div>
          <button
            type="button"
            disabled={runningOutbox}
            onClick={handleRunOutbox}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{runningOutbox ? 'Processing...' : 'Run Outbox Worker Now'}</span>
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {outboxEvents.length === 0 ? (
            <p className="text-xs text-[#6e6e73]">No outbox events recorded yet.</p>
          ) : (
            outboxEvents.slice(0, 8).map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e5ea] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#1d1d1f]">
                    {ev.eventType}{' '}
                    <span className="font-normal text-[#6e6e73]">· {ev.aggregateId}</span>
                  </p>
                  <p className="truncate text-[11px] text-[#6e6e73]">
                    Attempts: {ev.attempts}/{ev.maxAttempts}
                    {ev.lastError ? ` · Error: ${ev.lastError}` : ''}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                    ev.status === 'processed'
                      ? 'bg-emerald-50 text-emerald-700'
                      : ev.status === 'failed'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {ev.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
