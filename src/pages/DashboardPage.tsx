import {
  Clock,
  Eye,
  Heart,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Pin,
  Send,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

const FEED_TAGS = [
  'Announcement',
  'eBook',
  'EL Quiz',
  'Guide',
  'silver',
  'wholemoms',
  'webinar',
  'newsletter',
];

export function DashboardPage() {
  const { user, posts, events, addCommunityPost, toggleLikePost, addCommentToPost } = useSda();
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const filteredPosts = selectedTag
    ? posts.filter(
        (p) =>
          p.spaceSlug.toLowerCase() === selectedTag.toLowerCase() ||
          p.title.toLowerCase().includes(selectedTag.toLowerCase()) ||
          p.body.toLowerCase().includes(selectedTag.toLowerCase())
      )
    : posts;

  const nextEvent = events[0];

  const handleCreatePost = (e: FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postBody.trim()) return;
    addCommunityPost({ spaceSlug: 'general', title: postTitle, body: postBody });
    setPostTitle('');
    setPostBody('');
    setShowComposer(false);
  };

  return (
    <div className="min-h-screen bg-white">
      <SdaHeader />

      <div className="mx-auto flex max-w-[1440px]">
        {/* Left Fixed TagMango Sidebar (~265px) */}
        <aside className="hidden w-[265px] shrink-0 border-r border-[#eef2f6] bg-white px-5 py-6 md:block">
          <h2 className="text-lg font-bold text-[#111827]">Feed</h2>

          <div className="mt-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e5e7eb] text-xs font-semibold text-[#374151]">
              {user.fullName.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#111827]">{user.fullName}</p>
              <p className="truncate text-[11px] text-[#6b7280]">{user.points} pts · {user.streakDays}d streak</p>
            </div>
          </div>

          <div className="mt-7">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
              Tags
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {FEED_TAGS.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(active ? null : tag)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-[#2563eb] text-white'
                        : 'bg-[#eff2f6] text-[#374151] hover:bg-[#e2e8f0]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Framed Cool-Gray Feed Canvas */}
        <main className="min-h-[calc(100vh-4rem)] flex-1 rounded-tl-2xl bg-[#f8fafc] px-4 py-7 sm:px-8">
          <div className="mx-auto max-w-[700px] space-y-6">
            {/* Upcoming Workshops Card */}
            <section className="rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#111827]">Upcoming workshops</h3>
                <Link to="/events" className="text-xs font-semibold text-[#2563eb] hover:underline">
                  See all
                </Link>
              </div>

              {nextEvent && nextEvent.rsvpedByMe ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f8fafc] p-4">
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{nextEvent.title}</p>
                    <p className="mt-0.5 text-xs text-[#6b7280]">
                      {nextEvent.dateLabel} · {nextEvent.timeLabel}
                    </p>
                  </div>
                  <Link
                    to="/events"
                    className="rounded-full bg-[#2563eb] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                  >
                    View Event
                  </Link>
                </div>
              ) : (
                <div className="py-7 text-center">
                  <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#f1f5f9] text-[#6b7280]">
                    <Clock className="h-5 w-5" />
                  </span>
                  <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#6b7280]">
                    Your scheduled sessions will appear here. Add them to your calendar and join
                    when the button appears.
                  </p>
                </div>
              )}
            </section>

            {/* Feed Header & Filters */}
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-[#111827]">Feed</h1>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowComposer((s) => !s)}
                  className="rounded-full bg-[#2563eb] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                >
                  + New Post
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTag(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e7eb] bg-white px-4 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#f9fafb]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{selectedTag ? `Tag: ${selectedTag}` : 'Filters'}</span>
                </button>
              </div>
            </div>

            {showComposer && (
              <form
                onSubmit={handleCreatePost}
                className="space-y-3 rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-2xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Post headline..."
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e7eb] bg-[#f8fafc] px-3.5 py-2 text-xs outline-none focus:border-[#2563eb]"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Share a reflection, win, or question..."
                  value={postBody}
                  onChange={(e) => setPostBody(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e7eb] bg-[#f8fafc] px-3.5 py-2 text-xs outline-none focus:border-[#2563eb]"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white"
                  >
                    <Send className="h-3.5 w-3.5" /> Publish (+25 pts)
                  </button>
                </div>
              </form>
            )}

            {/* Pinned Orientation Card (matches TagMango Feed) */}
            <article className="rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-2xs">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#eff6ff] px-3 py-1 text-[11px] font-semibold text-[#2563eb]">
                <Pin className="h-3 w-3" />
                <span>Pinned</span>
              </div>

              <div className="mt-4 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1d1d1f] text-xs font-bold text-white">
                    SA
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#111827]">Santosh Acharya</span>
                      <span className="rounded bg-[#2563eb] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                        CREATOR
                      </span>
                    </div>
                    <p className="text-xs text-[#6b7280]">
                      SuperDads Starter Access <span className="rounded-full bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-semibold">+63</span>
                    </p>
                  </div>
                </div>
                <MoreHorizontal className="h-4 w-4 text-[#9ca3af]" />
              </div>

              <span className="mt-3 inline-block rounded-full bg-[#eff2f6] px-3 py-1 text-[11px] font-medium text-[#374151]">
                Announcement
              </span>

              <h3 className="mt-3 text-sm font-bold text-[#111827]">📌 READ THIS FIRST</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#1f2937]">
                This space exists for one reason: To help husbands and fathers build emotional
                stability and lead their homes with calm presence. Explore your courses under the
                Courses tab and join live circles under Events.
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-[#f1f5f9] pt-3 text-xs text-[#6b7280]">
                <div className="flex items-center gap-5">
                  <span className="inline-flex items-center gap-1.5">
                    <Heart className="h-4 w-4" /> 24
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="h-4 w-4" /> 6
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="h-4 w-4" /> 204
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Share2 className="h-3.5 w-3.5" /> Share
                </span>
              </div>
            </article>

            {/* Dynamic Community Posts */}
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111827] text-xs font-semibold text-white">
                      {post.authorInitials}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#111827]">{post.authorName}</p>
                      <span className="inline-block rounded-full bg-[#eff2f6] px-2.5 py-0.5 text-[11px] font-medium text-[#374151]">
                        #{post.spaceSlug}
                      </span>
                    </div>
                  </div>
                </div>

                <h3 className="mt-3 text-sm font-bold text-[#111827]">{post.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1f2937]">{post.body}</p>

                <div className="mt-4 flex items-center justify-between border-t border-[#f1f5f9] pt-3 text-xs text-[#6b7280]">
                  <div className="flex items-center gap-5">
                    <button
                      type="button"
                      onClick={() => toggleLikePost(post.id)}
                      className={`inline-flex items-center gap-1.5 ${
                        post.likedByMe ? 'font-semibold text-rose-600' : 'hover:text-[#111827]'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-rose-600' : ''}`} />
                      <span>{post.likes}</span>
                    </button>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="h-4 w-4" />
                      <span>{post.comments.length}</span>
                    </span>
                  </div>
                </div>

                {post.comments.length > 0 && (
                  <div className="mt-3 space-y-1.5 rounded-xl bg-[#f8fafc] p-3 text-xs">
                    {post.comments.map((c) => (
                      <p key={c.id}>
                        <span className="font-semibold text-[#111827]">{c.authorName}: </span>
                        <span className="text-[#374151]">{c.body}</span>
                      </p>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    value={commentDrafts[post.id] ?? ''}
                    onChange={(e) =>
                      setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))
                    }
                    className="flex-1 rounded-full border border-[#e5e7eb] bg-[#f8fafc] px-3.5 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addCommentToPost(post.id, commentDrafts[post.id] ?? '');
                      setCommentDrafts((d) => ({ ...d, [post.id]: '' }));
                    }}
                    className="rounded-full bg-[#111827] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    Reply
                  </button>
                </div>
              </article>
            ))}
          </div>
        </main>
      </div>

      {/* Floating Support Button (bottom-right, matches TagMango) */}
      <a
        href="mailto:support@superdadsalliance.com"
        title="Contact support by email"
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563eb] text-white shadow-lg transition hover:bg-[#1d4ed8]"
      >
        <Mail className="h-5 w-5" />
      </a>
    </div>
  );
}
