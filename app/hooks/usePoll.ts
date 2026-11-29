import { useEffect, useState } from 'react';

const EMPTY: PollSnapshot = {
  version: 0,
  state: 'idle',
  startedAt: null,
  endedAt: null,
  filters: { formats: ['TV', 'TV_SHORT', 'MOVIE'], release: ['released', 'airing', 'upcoming'] },
  filteredVotes: 0,
  mode: 'open',
  shortlist: [],
  releaseKnown: true,
  messages: 0,
  totalVoters: 0,
  totalVotes: 0,
  ranking: [],
  unmatched: [],
  sources: [],
  catalogPending: false,
  owner: 'poll',
  tie: [],
  tiebreak: null,
};

/** Live poll state in the Electron app – pushed from the main process. */
export default function usePoll() {
  const [snap, setSnap] = useState<PollSnapshot>(EMPTY);
  useEffect(() => {
    let alive = true;
    window.GOTPoll.poll.snapshot().then((s) => alive && setSnap(s));
    const off = window.GOTPoll.poll.onUpdate(setSnap);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return snap;
}
