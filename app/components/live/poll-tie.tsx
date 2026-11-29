import { motion } from 'motion/react';
import CoinScreen from './tournament/coin';
import DrawScreen from './tournament/draw';
import Cover from './cover';

// A poll that ended level at the top: the shows tied for first while the
// host picks how to settle it, then the coin flip (two level) or the cage
// draw playing it out – the tournament's own screens, fed a tie for first.

/** Waiting for the host: who's level, on how many votes. */
export function TieScreen({ tie }: { tie: PublicEntry[] }) {
  const votes = tie[0]?.count ?? 0;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-[2vw]" style={{ paddingRight: 'var(--free-other, 0vw)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="live-gold text-[4.2vw] leading-none font-black tracking-[0.12em]"
      >
        TIE FOR FIRST
      </motion.div>
      <div className="text-[1.2vw] text-white/60">
        {tie.length} shows level on {votes} vote{votes === 1 ? '' : 's'} – breaking the tie…
      </div>
      <div className="flex flex-wrap justify-center gap-[2vw]">
        {tie.map((e, i) => (
          <motion.div
            key={e.id}
            className="flex w-[12vw] flex-col items-center gap-[0.6vw] text-center"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: [0, -8, 0] }}
            transition={{ opacity: { delay: i * 0.1 }, y: { repeat: Infinity, duration: 2.4, delay: i * 0.3, ease: 'easeInOut' } }}
          >
            <Cover entry={e} className="aspect-[3/4] w-full rounded-[1vw] shadow-2xl shadow-black/60 ring-[0.2vw] ring-amber-300/60" />
            <div className="line-clamp-2 text-[1.2vw] leading-tight font-bold">{e.title}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/** The coin flip or cage draw for a tie for first, using the tournament's screens. */
export function TiebreakScreen({ tb, title }: { tb: NonNullable<PublicSnapshot['tiebreak']>; title: string }) {
  // just what the two screens read: a "cut" of one place among the tied shows
  const t: PublicTournament = {
    id: 'poll-tiebreak',
    title,
    archived: false,
    createdAt: tb.at,
    finishedAt: null,
    openVotes: 0,
    phase: 'open-results',
    screen: tb.method === 'coin' ? 'coin' : 'draw',
    size: 1,
    qualifySpots: 1,
    carried: [],
    standings: tb.candidates,
    allStandings: tb.candidates,
    removed: [],
    qualified: [],
    tied: tb.candidates.map((c) => c.id),
    cut: { candidates: tb.candidates, votes: tb.votes, slots: 1, picked: [tb.winner], method: tb.method === 'coin' ? 'coin' : 'draw', at: tb.at },
    coin: tb.method === 'coin' ? { key: 'cut', at: tb.at, winner: tb.winner } : null,
    rounds: [],
    third: null,
    live: null,
    focus: null,
    champion: null,
    runnerUp: null,
    thirdPlace: null,
  };
  const free = tb.method === 'coin' ? '--free-coin' : '--free-draw';
  return (
    <div
      className="absolute inset-0"
      style={{ right: `var(${free}, 0vw)`, maskImage: `linear-gradient(to right, black calc(100% - min(6vw, var(${free}, 0vw))), transparent)` }}
    >
      {tb.method === 'coin' ? (
        <CoinScreen t={t} caption={`Tie for first · level on ${tb.votes} votes`} />
      ) : (
        <DrawScreen
          t={t}
          words={{ subtitle: `${tb.candidates.length} shows level for first on ${tb.votes} votes`, spot: 'WINNER', badge: 'WINNER' }}
        />
      )}
    </div>
  );
}
