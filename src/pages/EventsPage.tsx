import { Calendar, CalendarClock, CheckCircle2, ExternalLink, RefreshCw, Video } from 'lucide-react';
import { useState } from 'react';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

export function EventsPage() {
  const { events, toggleEventRsvp } = useSda();
  const [tab, setTab] = useState<'upcoming' | 'completed'>('upcoming');

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <SdaHeader />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-[#111827]">Events</h1>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e5e7eb] bg-white px-4 py-2 text-xs font-medium text-[#4b5563]">
              <span>Start date - End date</span>
              <Calendar className="h-3.5 w-3.5" />
            </span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              aria-label="Refresh events"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f9fafb]"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Underline Tabs */}
        <div className="mt-5 flex gap-6 border-b border-[#e5e7eb] text-sm font-medium">
          {[
            { id: 'upcoming' as const, label: 'Upcoming' },
            { id: 'completed' as const, label: 'Completed' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`border-b-2 pb-3 transition ${
                tab === t.id
                  ? 'border-[#2563eb] font-semibold text-[#111827]'
                  : 'border-transparent text-[#6b7280] hover:text-[#111827]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Events List */}
        {tab === 'upcoming' ? (
          <div className="mt-6 space-y-5">
            {events.length === 0 ? (
              <div className="rounded-2xl border border-[#e5e7eb] bg-white py-16 text-center">
                <CalendarClock className="mx-auto h-10 w-10 text-[#9ca3af]" />
                <p className="mt-3 text-xs text-[#6b7280]">You do not have any upcoming events.</p>
              </div>
            ) : (
              events.map((ev) => (
                <div key={ev.id}>
                  <h2 className="mb-2.5 text-sm font-bold text-[#111827]">{ev.dateLabel}</h2>
                  <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
                    <div className="flex items-start gap-4">
                      <div className="hidden h-20 w-32 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb] sm:flex">
                        <Video className="h-7 w-7" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#111827]">{ev.title}</h3>
                          {ev.status === 'canceled' && (
                            <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-semibold text-red-700">
                              Canceled
                            </span>
                          )}
                          {ev.status === 'rescheduled' && (
                            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700">
                              Rescheduled
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#1f2937]">
                          {ev.timeLabel} · {ev.durationMinutes ?? 60} mins
                        </p>
                        <p className="mt-1 text-xs text-[#6b7280]">
                          {ev.rsvpCount} attending ·{' '}
                          {ev.platform === 'demio'
                            ? 'Demio Webinar'
                            : ev.platform === 'zoom'
                              ? 'Zoom Webinar'
                              : 'Live Session'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {ev.status === 'canceled' ? (
                        <span className="rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700">
                          Workshop Canceled
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleEventRsvp(ev.id)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold transition ${
                              ev.rsvpedByMe
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#2563eb] text-white hover:bg-[#1d4ed8]'
                            }`}
                          >
                            {ev.rsvpedByMe && <CheckCircle2 className="h-3.5 w-3.5" />}
                            <span>{ev.rsvpedByMe ? 'Going' : 'RSVP'}</span>
                          </button>
                          {ev.rsvpedByMe && (
                            <a
                              href={ev.meetingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-[#e5e7eb] px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#f9fafb]"
                            >
                              <span>Join</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div>
              <h2 className="mb-2.5 text-sm font-bold text-[#111827]">28 Nov 2026</h2>
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <div className="hidden h-20 w-32 shrink-0 items-center justify-center rounded-xl bg-[#f1f5f9] text-[#6b7280] sm:flex">
                    <Video className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#111827]">
                      Webinar: Why Loving Parents Still Fail at Home?
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#1f2937]">5:30 AM – 7:50 AM</p>
                    <p className="mt-1 text-xs text-[#6b7280]">
                      Occurrence 15 of 18 · Zoom Webinar – recurring fixed link
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
