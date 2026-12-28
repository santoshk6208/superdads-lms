import { Award, CheckCircle2, Flame, Trophy } from 'lucide-react';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

export function LeaderboardPage() {
  const { user, badges, leaderboard } = useSda();

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Gamification · Points, Badges & Leaderboard" />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[26px] border border-[#e5e5ea] bg-white p-6">
          <div>
            <h1 className="text-2xl font-semibold text-[#1d1d1f]">
              Alliance Points &amp; Leaderboard
            </h1>
            <p className="text-xs text-[#6e6e73]">
              Earn points for completing missions (+50), assignments (+75), community posts (+25),
              and referrals (+200).
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700">
              <Trophy className="h-4 w-4" />
              {user.points} pts
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-4 py-2 text-xs font-semibold text-orange-700">
              <Flame className="h-4 w-4" />
              {user.streakDays}-Day Streak
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          {/* Leaderboard */}
          <section className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">Top Dads This Cohort</h2>
            <div className="mt-4 space-y-2.5">
              {leaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between rounded-2xl border p-3.5 text-xs ${
                    entry.isMe
                      ? 'border-blue-600 bg-blue-50/40'
                      : 'border-[#e5e5ea] bg-[#f5f5f7]/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-center font-bold text-[#6e6e73]">#{idx + 1}</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1d1d1f] text-[11px] font-semibold text-white">
                      {entry.initials}
                    </span>
                    <div>
                      <p className="font-semibold text-[#1d1d1f]">
                        {entry.name} {entry.isMe && '(You)'}
                      </p>
                      <p className="text-[11px] text-[#6e6e73]">{entry.streakDays}d streak</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-[#1d1d1f]">{entry.points} pts</span>
                </div>
              ))}
            </div>
          </section>

          {/* Badges */}
          <section className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">Earned Badges</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`rounded-2xl border p-4 text-xs ${
                    badge.earned
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-[#e5e5ea] bg-[#f5f5f7]/60 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Award
                      className={`h-5 w-5 ${badge.earned ? 'text-emerald-600' : 'text-zinc-400'}`}
                    />
                    {badge.earned && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                  </div>
                  <p className="mt-2 font-semibold text-[#1d1d1f]">{badge.name}</p>
                  <p className="mt-0.5 text-[11px] text-[#6e6e73]">{badge.description}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
