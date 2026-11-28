import { motion } from 'motion/react';
import { Coins, Crown, Hand } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { breakdownRows, matchLabel, PLATFORM_COLOR } from '~/lib/tournament';
import { cn } from '~/lib/utils';
import Cover from '../cover';

// A finished 1v1's full count, on hover in the viewer page's bracket: total
// votes, each platform's total, and each show's votes per chat. Floats over
// the page (outside the bracket, so nothing clips it) on whichever side of
// the match has room.

const PLATFORMS: ChatPlatform[] = ['twitch', 'youtube', 'rumble'];
const PLATFORM_NAME: Record<ChatPlatform, string> = { twitch: 'Twitch', youtube: 'YouTube', rumble: 'Rumble' };

export default function MatchStats({
  m,
  rounds,
  channels,
  anchor,
}: {
  m: PublicMatch;
  rounds: number;
  channels: PublicChannel[];
  /** the match cell on screen */
  anchor: DOMRect;
}) {
  // measured once drawn, then kept fully on screen
  const card = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    if (card.current) setHeight(card.current.offsetHeight);
  }, [m.key]);
  if (!m.a || !m.b || !m.votes) return null;
  const sides = [m.a, m.b] as const;
  const total = m.votes[0] + m.votes[1];
  const rows = [breakdownRows(m.breakdown?.[0], channels), breakdownRows(m.breakdown?.[1], channels)];
  const byPlatform = PLATFORMS.map((p) => ({
    p,
    n: [0, 1].map((i) => rows[i].filter((r) => r.platform === p).reduce((s, r) => s + r.count, 0)),
  })).filter((x) => x.n[0] + x.n[1] > 0);

  // beside the match, on the side with more room; kept on screen vertically
  const width = Math.min(window.innerWidth * 0.26, 420);
  const right = anchor.left + anchor.width / 2 < window.innerWidth / 2;
  const left = right ? anchor.right + 12 : anchor.left - width - 12;
  const top = Math.max(12, Math.min(anchor.top + anchor.height / 2 - height / 2, window.innerHeight - height - 12));
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);

  return createPortal(
    <motion.div
      ref={card}
      className="pointer-events-none fixed z-[60] rounded-[0.9vw] bg-[#0d0b18]/95 p-[1vw] text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-xl"
      style={{ left, top, width, fontSize: `${Math.max(12, width / 26)}px`, visibility: height ? 'visible' : 'hidden' }}
      initial={{ opacity: 0, x: right ? -8 : 8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.15 }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[0.75em] font-bold tracking-[0.2em] text-white/50 uppercase">{matchLabel(m.key, rounds)}</span>
        <span className="text-[0.85em] text-white/60">
          <b className="text-white tabular-nums">{total.toLocaleString()}</b> votes
        </span>
      </div>
      {(m.coin || m.manual) && (
        <div className="mt-[0.4em] flex items-center gap-[0.4em] text-[0.8em] text-amber-200">
          {m.coin ? <Coins className="h-[1.1em] w-[1.1em]" /> : <Hand className="h-[1.1em] w-[1.1em]" />}
          {m.coin ? 'Tied – settled by a coin flip' : 'Winner picked by the host'}
        </div>
      )}

      {/* the two shows, each with its votes per chat */}
      <div className="mt-[0.7em] space-y-[0.7em]">
        {sides.map((e, i) => {
          const won = m.winner === e.id;
          return (
            <div key={e.id} className={cn(!won && 'opacity-75')}>
              <div className="flex items-center gap-[0.6em]">
                <Cover entry={e} className="aspect-[3/4] w-[2.6em] shrink-0 rounded-[0.3em]" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-[0.3em] truncate font-bold">
                    {won && <Crown className="h-[1em] w-[1em] shrink-0 text-amber-300" />}
                    <span className="truncate">{e.title}</span>
                  </div>
                  {e.subtitle && <div className="truncate text-[0.75em] text-white/45">{e.subtitle}</div>}
                </div>
                <div className="text-right">
                  <div className="text-[1.3em] leading-none font-black tabular-nums">{m.votes![i].toLocaleString()}</div>
                  <div className="text-[0.75em] text-white/50 tabular-nums">{pct(m.votes![i])}%</div>
                </div>
              </div>
              {rows[i].length > 0 && (
                <div className="mt-[0.35em] flex flex-wrap gap-x-[0.8em] gap-y-[0.2em] pl-[3.2em] text-[0.8em]">
                  {rows[i].map((r) => (
                    <span key={r.key} className="flex items-center gap-[0.3em]">
                      <span className="h-[0.55em] w-[0.55em] rounded-full" style={{ background: PLATFORM_COLOR[r.platform] }} />
                      <span className="text-white/60">{r.name ?? r.label}</span>
                      <b className="tabular-nums">{r.count.toLocaleString()}</b>
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* each platform: its total, and how it split between the two */}
      {byPlatform.length > 0 && (
        <div className="mt-[0.8em] space-y-[0.45em] border-t border-white/10 pt-[0.7em]">
          {byPlatform.map(({ p, n }) => {
            const sum = n[0] + n[1];
            return (
              <div key={p}>
                <div className="flex items-baseline justify-between text-[0.8em]">
                  <span className="flex items-center gap-[0.35em]">
                    <span className="h-[0.6em] w-[0.6em] rounded-full" style={{ background: PLATFORM_COLOR[p] }} />
                    {PLATFORM_NAME[p]}
                  </span>
                  <span className="text-white/60 tabular-nums">
                    <b className="text-white">{sum.toLocaleString()}</b> · {n[0]}–{n[1]}
                  </span>
                </div>
                <div className="mt-[0.2em] flex h-[0.35em] overflow-hidden rounded-full bg-white/10">
                  <div style={{ width: `${(n[0] / sum) * 100}%`, background: PLATFORM_COLOR[p] }} />
                  <div className="opacity-35" style={{ width: `${(n[1] / sum) * 100}%`, background: PLATFORM_COLOR[p] }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>,
    document.body
  );
}
