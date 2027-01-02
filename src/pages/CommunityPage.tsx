import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  Lock,
  Megaphone,
  MessageSquare,
  Plus,
  Send,
  Users,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';
import { canAccessCommunityGroup, canMemberPostInGroup } from '../lib/communityRules';

export function CommunityPage() {
  const {
    user,
    entitlements,
    communityGroups,
    posts,
    events,
    scheduledPosts,
    createCommunityGroup,
    addCommunityPost,
    toggleLikePost,
    addCommentToPost,
    scheduleCommunityPost,
    publishDueScheduledPosts,
    cancelScheduledPost,
    toggleEventRsvp,
  } = useSda();

  const [activeGroupSlug, setActiveGroupSlug] = useState<string>('all');
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupPrivate, setGroupPrivate] = useState(false);
  const [groupAnnouncementOnly, setGroupAnnouncementOnly] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [postError, setPostError] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Admin Post Scheduler state
  const [showScheduler, setShowScheduler] = useState(false);
  const [schedTitle, setSchedTitle] = useState('');
  const [schedBody, setSchedBody] = useState('');
  const [schedFor, setSchedFor] = useState('');
  const [schedStatusMsg, setSchedStatusMsg] = useState('');

  const userOfferIds = entitlements
    .filter((e) => e.userId === user.id && e.status === 'active' && e.offerId)
    .map((e) => e.offerId as string);

  const visibleGroups = communityGroups.filter((group) =>
    canAccessCommunityGroup({
      userRole: user.role,
      userOfferIds,
      group,
    })
  );
  const visibleGroupSlugs = new Set(visibleGroups.map((g) => g.slug));
  const visibleGroupIds = new Set(visibleGroups.map((g) => g.id));

  const activeGroup = visibleGroups.find((g) => g.slug === activeGroupSlug);
  const postGate = canMemberPostInGroup(user.role, activeGroup);

  const filteredPosts =
    activeGroupSlug === 'all'
      ? posts.filter(
          (p) =>
            visibleGroupSlugs.has(p.spaceSlug) ||
            (p.groupId ? visibleGroupIds.has(p.groupId) : false) ||
            p.spaceSlug === 'general' ||
            p.spaceSlug === 'wins'
        )
      : posts.filter(
          (p) =>
            p.spaceSlug === activeGroupSlug ||
            p.groupId === activeGroup?.id ||
            (activeGroupSlug === 'fatherhood-wins' && p.spaceSlug === 'wins') ||
            (activeGroupSlug === 'general-alliance' && p.spaceSlug === 'general')
        );

  const handleCreateGroup = async (e: FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    await createCommunityGroup({
      name: groupName,
      description: groupDesc,
      isPrivate: groupPrivate,
      isAnnouncementOnly: groupAnnouncementOnly,
    });
    setGroupName('');
    setGroupDesc('');
    setGroupPrivate(false);
    setGroupAnnouncementOnly(false);
    setShowNewGroup(false);
  };

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    setPostError('');
    if (!newTitle.trim() || !newBody.trim()) return;
    if (!postGate.allowed) {
      setPostError(postGate.reason ?? 'Only admins can publish posts in this room.');
      return;
    }
    try {
      await addCommunityPost({
        spaceSlug: activeGroupSlug === 'all' ? 'general-alliance' : activeGroupSlug,
        groupId: activeGroup?.id,
        title: newTitle,
        body: newBody,
      });
      setNewTitle('');
      setNewBody('');
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Could not publish post.');
    }
  };

  const handleSchedulePost = async (e: FormEvent) => {
    e.preventDefault();
    setSchedStatusMsg('');
    if (!schedTitle.trim() || !schedBody.trim() || !schedFor) return;
    await scheduleCommunityPost({
      spaceSlug: activeGroupSlug === 'all' ? 'general-alliance' : activeGroupSlug,
      groupId: activeGroup?.id,
      title: schedTitle,
      body: schedBody,
      scheduledFor: schedFor,
    });
    setSchedTitle('');
    setSchedBody('');
    setSchedFor('');
    setSchedStatusMsg('Post scheduled.');
  };

  const handlePublishDue = async () => {
    const count = await publishDueScheduledPosts();
    setSchedStatusMsg(
      count > 0 ? `Published ${count} due post${count > 1 ? 's' : ''}.` : 'No scheduled posts are due yet.'
    );
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Live Multi-Group Community" />

      <main className="mx-auto grid max-w-[1360px] gap-6 px-4 py-8 lg:grid-cols-[260px_1.4fr_320px] lg:px-6">
        {/* Left: Multi-Group Sidebar */}
        <aside className="rounded-[24px] border border-[#e5e5ea] bg-white p-4 lg:self-start">
          <div className="flex items-center justify-between px-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
              Community Groups
            </p>
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => setShowNewGroup((s) => !s)}
                className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2.5 py-1 text-[11px] font-semibold text-[#2563eb] hover:bg-blue-100"
              >
                <Plus className="h-3 w-3" /> New
              </button>
            )}
          </div>

          {showNewGroup && (
            <form onSubmit={handleCreateGroup} className="mt-3 space-y-2 rounded-2xl bg-[#f5f5f7] p-3">
              <input
                type="text"
                required
                placeholder="Group Name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="w-full rounded-lg border border-[#e5e5ea] bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Short description"
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                className="w-full rounded-lg border border-[#e5e5ea] bg-white px-2.5 py-1.5 text-xs"
              />
              <label className="flex items-center gap-1.5 text-[11px] text-[#1d1d1f]">
                <input
                  type="checkbox"
                  checked={groupPrivate}
                  onChange={(e) => setGroupPrivate(e.target.checked)}
                />
                Private / Offer-Gated
              </label>
              <label className="flex items-center gap-1.5 text-[11px] text-[#1d1d1f]">
                <input
                  type="checkbox"
                  checked={groupAnnouncementOnly}
                  onChange={(e) => setGroupAnnouncementOnly(e.target.checked)}
                />
                Announcement-Only (Admins post only)
              </label>
              <button
                type="submit"
                className="w-full rounded-full bg-[#2563eb] py-1.5 text-xs font-semibold text-white"
              >
                Create Group
              </button>
            </form>
          )}

          <nav className="mt-3 space-y-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveGroupSlug('all')}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                activeGroupSlug === 'all'
                  ? 'bg-[#eff6ff] font-semibold text-[#2563eb]'
                  : 'text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]'
              }`}
            >
              <span># All Groups</span>
            </button>
            {visibleGroups.map((grp) => (
              <button
                key={grp.id}
                type="button"
                onClick={() => setActiveGroupSlug(grp.slug)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                  activeGroupSlug === grp.slug
                    ? 'bg-[#eff6ff] font-semibold text-[#2563eb]'
                    : 'text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]'
                }`}
              >
                <span className="truncate"># {grp.name}</span>
                <span className="flex items-center gap-1">
                  {grp.isAnnouncementOnly && (
                    <span title="Announcement-only">
                      <Megaphone className="h-3 w-3 shrink-0 text-amber-500" />
                    </span>
                  )}
                  {grp.isPrivate && <Lock className="h-3 w-3 shrink-0 text-zinc-400" />}
                </span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Center: Live Group Discussion Feed */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-[24px] border border-[#e5e5ea] bg-white p-5">
            <div>
              <h1 className="text-xl font-semibold text-[#1d1d1f]">
                {activeGroup ? `# ${activeGroup.name}` : 'All Alliance Groups'}
              </h1>
              <p className="mt-1 text-xs text-[#6e6e73]">
                {activeGroup
                  ? activeGroup.description
                  : 'Live discussions across all SuperDads Alliance groups (+25 pts per post).'}
              </p>
            </div>
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => setShowScheduler((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-1.5 text-xs font-semibold text-[#1d1d1f] hover:bg-[#e5e5ea]"
              >
                <Clock className="h-3.5 w-3.5 text-blue-600" />
                <span>Post Scheduler ({scheduledPosts.filter((s) => s.status === 'scheduled').length})</span>
              </button>
            )}
          </div>

          {user.role === 'admin' && showScheduler && (
            <div className="space-y-4 rounded-[24px] border border-[#e5e5ea] bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#1d1d1f]">TagMango-Style Post Scheduler</h2>
                  <p className="text-[11px] text-[#6e6e73]">
                    Schedule posts for future delivery into {activeGroup ? `#${activeGroup.name}` : '#general-alliance'}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePublishDue}
                  className="rounded-full bg-[#1d1d1f] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  Publish Due Posts Now
                </button>
              </div>

              <form onSubmit={handleSchedulePost} className="space-y-2.5 rounded-2xl bg-[#f5f5f7] p-3.5">
                <input
                  type="text"
                  required
                  placeholder="Scheduled post title..."
                  value={schedTitle}
                  onChange={(e) => setSchedTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-white px-3 py-1.5 text-xs outline-none"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Scheduled message body..."
                  value={schedBody}
                  onChange={(e) => setSchedBody(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-white px-3 py-1.5 text-xs outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="datetime-local"
                    required
                    value={schedFor}
                    onChange={(e) => setSchedFor(e.target.value)}
                    className="rounded-xl border border-[#e5e5ea] bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Schedule Post
                  </button>
                </div>
                {schedStatusMsg && (
                  <p className="text-[11px] font-medium text-emerald-700">{schedStatusMsg}</p>
                )}
              </form>

              {scheduledPosts.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                    Scheduled Queue
                  </p>
                  {scheduledPosts.map((sp) => (
                    <div
                      key={sp.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e5ea] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#1d1d1f]">{sp.title}</p>
                        <p className="text-[11px] text-[#6e6e73]">
                          #{sp.spaceSlug} · {new Date(sp.scheduledFor).toLocaleString()} ·{' '}
                          <span className="font-semibold uppercase">{sp.status}</span>
                        </p>
                      </div>
                      {sp.status === 'scheduled' && (
                        <button
                          type="button"
                          onClick={() => cancelScheduledPost(sp.id)}
                          className="shrink-0 rounded-full border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!postGate.allowed ? (
            <div className="flex items-center gap-2.5 rounded-[24px] border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <Megaphone className="h-4 w-4 shrink-0 text-amber-600" />
              <span>{postGate.reason}</span>
            </div>
          ) : (
            <form
              onSubmit={handleCreatePost}
              className="space-y-3 rounded-[24px] border border-[#e5e5ea] bg-white p-5"
            >
              <input
                type="text"
                required
                placeholder={`Post to ${activeGroup ? activeGroup.name : 'General Alliance'}...`}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs outline-none focus:border-blue-600"
              />
              <textarea
                required
                rows={2}
                placeholder="Share a win, question, or reflection..."
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs outline-none focus:border-blue-600"
              />
              {postError && <p className="text-xs font-medium text-rose-600">{postError}</p>}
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
          )}

          <div className="space-y-4">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-[24px] border border-[#e5e5ea] bg-white p-6"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1d1d1f] text-xs font-semibold text-white">
                    {post.authorInitials}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[#1d1d1f]">{post.authorName}</p>
                    <p className="text-[11px] text-[#6e6e73]">#{post.spaceSlug}</p>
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

        {/* Right: Live Events */}
        <aside className="space-y-4 lg:self-start">
          <h2 className="text-base font-semibold text-[#1d1d1f]">Upcoming Live Circles</h2>
          {events.map((ev) => (
            <div
              key={ev.id}
              className="space-y-3 rounded-[24px] border border-[#e5e5ea] bg-white p-5"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                <Calendar className="h-3.5 w-3.5" />
                {ev.dateLabel} · {ev.timeLabel}
              </span>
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
