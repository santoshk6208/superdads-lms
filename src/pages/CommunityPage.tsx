import { Calendar, CheckCircle2, ExternalLink, Heart, MessageSquare, Send, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';
import type { CommunityPost } from '../types/sda';

const SPACES: Array<{ slug: 'all' | CommunityPost['spaceSlug']; label: string }> = [
  { slug: 'all', label: 'All Spaces' },
  { slug: 'general', label: '# General Alliance' },
  { slug: 'wins', label: '# Fatherhood Wins' },
  { slug: 'accountability', label: '# Accountability' },
];

export function CommunityPage() {
  const { posts, events, addCommunityPost, toggleLikePost, addCommentToPost, toggleEventRsvp } =
    useSda();

  const [spaceFilter, setSpaceFilter] = useState<'all' | CommunityPost['spaceSlug']>('all');
  const [newSpace, setNewSpace] = useState<CommunityPost['spaceSlug']>('wins');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const filteredPosts =
    spaceFilter === 'all' ? posts : posts.filter((p) => p.spaceSlug === spaceFilter);

  const handleCreatePost = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    addCommunityPost({ spaceSlug: newSpace, title: newTitle, body: newBody });
    setNewTitle('');
    setNewBody('');
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Community Circles & Live Events" />

      <main className="mx-auto grid max-w-[1280px] gap-6 px-4 py-8 lg:grid-cols-[1.5fr_1fr] lg:px-6">
        {/* Left: Spaces & Feed */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold text-[#1d1d1f]">Alliance Community</h1>
              <p className="text-xs text-[#6e6e73]">
                Share daily fatherhood wins, ask questions, and earn +25 pts per post.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SPACES.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  onClick={() => setSpaceFilter(s.slug)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    spaceFilter === s.slug
                      ? 'bg-[#1d1d1f] text-white'
                      : 'border border-[#e5e5ea] bg-white text-[#6e6e73] hover:text-[#1d1d1f]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* New Post Composer */}
          <form
            onSubmit={handleCreatePost}
            className="space-y-3 rounded-[24px] border border-[#e5e5ea] bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1d1d1f]">Start a discussion</span>
              <select
                value={newSpace}
                onChange={(e) => setNewSpace(e.target.value as CommunityPost['spaceSlug'])}
                className="rounded-lg border border-[#e5e5ea] bg-[#f5f5f7] px-2.5 py-1 text-xs font-medium"
              >
                <option value="wins"># Fatherhood Wins</option>
                <option value="general"># General Alliance</option>
                <option value="accountability"># Accountability</option>
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Headline (e.g. Completed Day 5 of Phone-Free Evenings)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs outline-none focus:border-blue-600"
            />
            <textarea
              required
              rows={2}
              placeholder="Share what worked or ask the Alliance..."
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs outline-none focus:border-blue-600"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                id="community-post-btn"
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Post (+25 pts)</span>
              </button>
            </div>
          </form>

          {/* Feed */}
          <div className="space-y-4">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-[24px] border border-[#e5e5ea] bg-white p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1d1d1f] text-xs font-semibold text-white">
                      {post.authorInitials}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#1d1d1f]">{post.authorName}</p>
                      <p className="text-[11px] text-[#6e6e73]">#{post.spaceSlug}</p>
                    </div>
                  </div>
                </div>

                <h2 className="mt-3 text-base font-semibold text-[#1d1d1f]">{post.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#424245]">{post.body}</p>

                <div className="mt-4 flex items-center gap-4 border-t border-[#f5f5f7] pt-3 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleLikePost(post.id)}
                    className={`inline-flex items-center gap-1.5 font-semibold ${
                      post.likedByMe ? 'text-rose-600' : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${post.likedByMe ? 'fill-rose-600' : ''}`} />
                    <span>{post.likes}</span>
                  </button>
                  <span className="inline-flex items-center gap-1.5 text-[#6e6e73]">
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{post.comments.length} replies</span>
                  </span>
                </div>

                {post.comments.length > 0 && (
                  <div className="mt-3 space-y-2 rounded-2xl bg-[#f5f5f7] p-3">
                    {post.comments.map((c) => (
                      <div key={c.id} className="text-xs">
                        <span className="font-semibold text-[#1d1d1f]">{c.authorName}: </span>
                        <span className="text-[#424245]">{c.body}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a reply..."
                    value={commentDrafts[post.id] ?? ''}
                    onChange={(e) =>
                      setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))
                    }
                    className="flex-1 rounded-full border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addCommentToPost(post.id, commentDrafts[post.id] ?? '');
                      setCommentDrafts((d) => ({ ...d, [post.id]: '' }));
                    }}
                    className="rounded-full bg-[#1d1d1f] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    Reply
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Right: Live Events & Masterminds */}
        <aside className="space-y-4 lg:self-start">
          <h2 className="text-lg font-semibold text-[#1d1d1f]">Upcoming Live Circles</h2>
          {events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-[24px] border border-[#e5e5ea] bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-blue-600">
                  <Calendar className="h-3.5 w-3.5" />
                  {ev.dateLabel} · {ev.timeLabel}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-[#1d1d1f]">{ev.title}</h3>
              <p className="text-xs text-[#6e6e73]">{ev.description}</p>

              <div className="flex items-center justify-between pt-2">
                <span className="inline-flex items-center gap-1 text-xs text-[#6e6e73]">
                  <Users className="h-3.5 w-3.5" />
                  {ev.rsvpCount} attending
                </span>
                <button
                  type="button"
                  onClick={() => toggleEventRsvp(ev.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    ev.rsvpedByMe
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#1d1d1f] text-white hover:bg-zinc-800'
                  }`}
                >
                  {ev.rsvpedByMe && <CheckCircle2 className="h-3.5 w-3.5" />}
                  <span>{ev.rsvpedByMe ? 'Going' : 'RSVP Now'}</span>
                </button>
              </div>

              {ev.rsvpedByMe && (
                <a
                  href={ev.meetingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <span>Join Zoom Room</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ))}
        </aside>
      </main>
    </div>
  );
}
