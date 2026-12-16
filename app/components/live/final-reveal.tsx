import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '~/lib/utils';
import AnimatedNumber from './animated-number';
import Confetti, { type ConfettiHandle } from './confetti';
import Cover from './cover';
import { MEDAL } from './leaderboard';

// The reveal is a little show in steps:
//   0 "POLL CLOSED" slams in
//   1 totals
//   2 third place rises      3 second place rises
//   4 drumroll               5 WINNER + confetti
//   6 the rest of the standings – every show, scrolling under the podium
const TIMELINE = [0, 1500, 2700, 3900, 5200, 6600, 8800];

/** The live feed carries the top 40 or so; a bigger poll's tail is fetched once the results are in. */
const FEED_TOP = 40;
function useFullRanking(snap: PublicSnapshot): PublicEntry[] {
  const [all, setAll] = useState<PublicEntry[]>([]);
  const more = snap.ranking.length >= FEED_TOP;
  useEffect(() => {
    if (!more) return;
    let alive = true;
    fetch('/api/counts?all=1')
      .then((r) => r.json() as Promise<PublicSnapshot>)
      .then((s) => alive && setAll(s.ranking))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [more, snap.version]);
  if (!more) return snap.ranking;
  const have = new Set(snap.ranking.map((r) => r.id));
  return [...snap.ranking, ...all.filter((r) => !have.has(r.id))];
}

export default function FinalReveal({
  snap,
  onWinner,
}: {
  snap: PublicSnapshot;
  onWinner?: (entry: PublicEntry | null) => void;
}) {
  const [run, setRun] = useState(0);
  const [step, setStep] = useState(0);
  const confetti = useRef<ConfettiHandle>(null);
  const ranking = useFullRanking(snap);
  const podium = ranking.filter((r) => r.count > 0).slice(0, 3);
  const [first, second, third] = podium;
  // everyone else – in a shortlist poll that includes options nobody voted for
  const rest = ranking.filter((r) => !podium.includes(r) && (r.count > 0 || snap.mode === 'shortlist'));

  // a hint that there's more below, until someone scrolls (OBS can't, so never there)
  const scroller = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const [canScroll] = useState(() => typeof window !== 'undefined' && !('obsstudio' in window));
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const check = () => setMore(el.scrollTop < 8 && el.scrollHeight > el.clientHeight + 8);
    check();
    el.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      el.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, [step, rest.length]);

  useEffect(() => {
    setStep(0);
    scroller.current?.scrollTo({ top: 0 });
    onWinner?.(null);
    const timers = TIMELINE.map((ms, i) => setTimeout(() => setStep(i), ms));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  useEffect(() => {
    if (step === 5 && first) {
      onWinner?.(first);
      // one burst (R replays the whole reveal, burst included)
      confetti.current?.burst(['#f5c542', '#ffe9a3', '#ffffff', first.color ?? '#ff5d8f', '#7c5cff']);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // "R" replays the reveal – handy when the stream missed it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r') setRun((r) => r + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <Confetti ref={confetti} />

      {/* the whole screen scrolls: podium first, every other show below it */}
      <div ref={scroller} className="flex min-h-0 flex-1 flex-col items-center overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:none]">
        {/* headline – the top row and the rest keep clear of the streamer's overlay (app → Layout) */}
        <div className="relative h-[6.5vw] w-full shrink-0" style={{ width: 'calc(100% - var(--free-final, 0vw))', alignSelf: 'flex-start' }}>
          <AnimatePresence mode="wait">
            {step < 4 ? (
              <motion.div
                key="closed"
                className="absolute inset-0 flex flex-col items-center justify-center"
                exit={{ opacity: 0, y: -20, filter: 'blur(10px)' }}
              >
                <motion.h1
                  initial={{ scale: 2.4, opacity: 0, filter: 'blur(24px)' }}
                  animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
                  transition={{ type: 'spring', stiffness: 160, damping: 16 }}
                  className="live-shine text-[4vw] leading-none font-black tracking-tight"
                >
                  POLL CLOSED
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={step >= 1 ? { opacity: 1, y: 0 } : {}}
                  className="mt-[0.5vw] text-[1.1vw] text-white/60"
                >
                  <AnimatedNumber value={step >= 1 ? snap.totalVotes : 0} from={0} className="font-bold text-white tabular-nums" />{' '}
                  votes from{' '}
                  <AnimatedNumber value={step >= 1 ? snap.totalVoters : 0} from={0} className="font-bold text-white tabular-nums" />{' '}
                  viewers
                </motion.p>
              </motion.div>
            ) : step === 4 ? (
              <motion.div
                key="drum"
                className="absolute inset-0 flex items-center justify-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.3, filter: 'blur(12px)' }}
              >
                <motion.span
                  animate={{ scale: [1, 1.06, 1] }}
                  transition={{ repeat: Infinity, duration: 0.45 }}
                  className="text-[3.2vw] font-black tracking-tight text-white/90"
                >
                  And the winner is…
                </motion.span>
              </motion.div>
            ) : (
              <motion.div
                key="winner"
                className="absolute inset-0 flex items-center justify-center"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 14 }}
              >
                <span className="live-gold text-[4.2vw] leading-none font-black tracking-[0.12em]">WINNER</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* podium: 2 · 1 · 3 */}
        <div
          className="mt-[0.6vw] grid w-full max-w-[70vw] shrink-0 grid-cols-[1fr_1.25fr_1fr] items-end gap-[2vw]"
          // centred in what's left of the width: shift left by half the free space, and fit inside it
          style={{ maxWidth: 'min(70vw, calc(100% - var(--free-final, 0vw)))', transform: 'translateX(calc(var(--free-final, 0vw) / -2))' }}
        >
          <Podium entry={second} rank={1} show={step >= 3} total={snap.totalVotes} height="6vw" />
          <Podium entry={first} rank={0} show={step >= 5} total={snap.totalVotes} height="8.5vw" />
          <Podium entry={third} rank={2} show={step >= 2} total={snap.totalVotes} height="4vw" />
        </div>

        {/* the rest */}
        <AnimatePresence>
          {step >= 6 && rest.length > 0 && (
            <motion.ol
              className="mt-[1.2vw] grid w-full max-w-[78vw] shrink-0 pb-[1vw] grid-cols-3 gap-x-[1.4vw] gap-y-[0.5vw]"
              style={{ maxWidth: 'min(78vw, calc(100% - var(--free-final, 0vw)))', transform: 'translateX(calc(var(--free-final, 0vw) / -2))' }}
            >
              {rest.map((e, i) => (
                <motion.li
                  key={e.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  // one by one for the rows in view; a long tail doesn't keep people waiting
                  transition={{ delay: Math.min(i, 12) * 0.08 }}
                  className="flex items-center gap-[0.8vw] rounded-[0.8vw] border border-white/[0.07] bg-white/[0.04] px-[0.8vw] py-[0.45vw]"
                >
                  <span className="w-[2vw] text-center text-[1.1vw] font-black text-white/40">{podium.length + i + 1}</span>
                  <Cover entry={e} className="h-[2.6vw] w-[2.6vw] shrink-0 rounded-[0.45vw]" />
                  <span className="min-w-0 flex-1 truncate text-[1vw] font-semibold text-white">{e.title}</span>
                  <span className="text-[1.1vw] font-bold text-white/80 tabular-nums">{e.count}</span>
                </motion.li>
              ))}
            </motion.ol>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {canScroll && step >= 6 && more && (
          <motion.button
            key="more"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            onClick={() => scroller.current?.scrollBy({ top: scroller.current.clientHeight * 0.8, behavior: 'smooth' })}
            className="absolute bottom-0 flex items-center gap-[0.4vw] rounded-full bg-white px-[1.1vw] py-[0.4vw] text-[0.95vw] font-bold text-black shadow-xl"
            style={{ left: 'calc((100% - var(--free-final, 0vw)) / 2)', x: '-50%' }}
          >
            Scroll for all {podium.length + rest.length} <ChevronDown className="h-[1vw] w-[1vw]" />
          </motion.button>
        )}
      </AnimatePresence>
      <div className="absolute right-0 bottom-0 text-[0.7vw] text-white/25">press R to replay</div>
    </div>
  );
}

function Podium({
  entry,
  rank,
  show,
  total,
  height,
}: {
  entry: PublicEntry | undefined;
  rank: number;
  show: boolean;
  total: number;
  height: string;
}) {
  const medal = MEDAL[rank];
  const isWinner = rank === 0;
  return (
    <div className="flex flex-col items-center">
      <div className="relative flex w-full flex-col items-center" style={{ minHeight: isWinner ? '20vw' : '16vw' }}>
        <AnimatePresence>
          {show && entry && (
            <motion.div
              initial={{ opacity: 0, y: 80, scale: 0.8, rotateX: 25 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
              transition={{ type: 'spring', stiffness: 140, damping: 15 }}
              className="mt-auto flex w-full flex-col items-center"
              style={{ perspective: 800 }}
            >
              <div className={cn('relative', isWinner ? 'w-[10.5vw]' : 'w-[8vw]')}>
                {isWinner && (
                  <motion.div
                    className="absolute -inset-[1.6vw] -z-10 rounded-full blur-[3vw]"
                    style={{ background: entry.color ?? medal }}
                    animate={{ opacity: [0.35, 0.7, 0.35], scale: [0.95, 1.05, 0.95] }}
                    transition={{ repeat: Infinity, duration: 2.6 }}
                  />
                )}
                <Cover
                  entry={entry}
                  className={cn(
                    'aspect-[3/4] w-full rounded-[1vw] shadow-2xl shadow-black/70',
                    isWinner && 'live-winner-ring'
                  )}
                />
                {isWinner && (
                  <motion.div
                    initial={{ y: -30, opacity: 0, rotate: -20 }}
                    animate={{ y: 0, opacity: 1, rotate: -8 }}
                    transition={{ delay: 0.25, type: 'spring', stiffness: 260, damping: 12 }}
                    className="absolute -top-[2.4vw] -left-[1.2vw] text-[3.4vw] drop-shadow-[0_4px_12px_rgba(0,0,0,.6)]"
                  >
                    👑
                  </motion.div>
                )}
              </div>
              <div className="mt-[0.8vw] w-full px-[0.5vw] text-center">
                <div className={cn('truncate font-black text-white', isWinner ? 'text-[1.7vw]' : 'text-[1.15vw]')}>
                  {entry.title}
                </div>
                {entry.subtitle && (
                  <div className="truncate text-[0.85vw] text-white/55">{entry.subtitle}</div>
                )}
                <div className="mt-[0.3vw] text-[1vw] text-white/70">
                  <AnimatedNumber
                    value={entry.count}
                    from={0}
                    stiffness={40}
                    damping={18}
                    className="font-black text-white tabular-nums"
                  />{' '}
                  votes · {total ? Math.round((entry.count / total) * 100) : 0}%
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <motion.div
        initial={{ height: 0 }}
        animate={{ height: show && entry ? height : '1vw' }}
        transition={{ type: 'spring', stiffness: 90, damping: 16 }}
        className="mt-[0.8vw] flex w-full items-start justify-center overflow-hidden rounded-t-[0.8vw] border border-b-0 border-white/10"
        style={{ background: `linear-gradient(180deg, ${medal}55, ${medal}10 70%, transparent)` }}
      >
        <span className="mt-[0.5vw] text-[2.4vw] leading-none font-black" style={{ color: medal }}>
          {rank + 1}
        </span>
      </motion.div>
    </div>
  );
}
