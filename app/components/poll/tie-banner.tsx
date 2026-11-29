import { Coins, Dices, Eye, Hand, RotateCcw, Trophy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '~/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '~/components/ui/dropdown-menu';
import { titleOf } from '~/lib/titles';

// A poll that ended level at the top has to have a winner: settle it with a
// coin flip (two level), the cage draw, or a pick – the viewer page plays it
// out, then "Show the results" moves it on to the reveal.

export default function TieBanner({ snap }: { snap: PollSnapshot }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (a: PollTiebreakAction) => {
    setBusy(true);
    setError(null);
    try {
      await window.GOTPoll.poll.tiebreak(a);
    } catch (err) {
      setError(String(err instanceof Error ? err.message : err).replace(/^.*Error: /, ''));
    } finally {
      setBusy(false);
    }
  };
  const byId = new Map(snap.ranking.map((r) => [r.id, r]));
  const tb = snap.tiebreak;
  const names = (tb?.candidates ?? snap.tie).map((id) => titleOf(byId.get(id)) ?? `#${id}`);
  const votes = byId.get((tb?.candidates ?? snap.tie)[0])?.count ?? 0;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
      <Trophy className="h-4 w-4 shrink-0" />
      {!tb ? (
        <>
          <span className="min-w-0 flex-1">
            <b>Tie for first</b> on {votes} votes: {names.join(', ')}. The viewer page waits for a winner.
          </span>
          {snap.tie.length === 2 && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => run({ type: 'break', method: 'coin' })}>
              <Coins className="h-3.5 w-3.5" /> Coin flip
            </Button>
          )}
          <Button size="sm" variant="outline" disabled={busy} onClick={() => run({ type: 'break', method: 'draw' })}>
            <Dices className="h-3.5 w-3.5" /> Cage draw
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost" disabled={busy}>
                <Hand className="h-3.5 w-3.5" /> Pick
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {snap.tie.map((id) => (
                <DropdownMenuItem key={id} onSelect={() => run({ type: 'break', method: 'manual', winner: id })}>
                  {titleOf(byId.get(id)) ?? `#${id}`}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      ) : (
        <>
          <span className="min-w-0 flex-1">
            <b>{titleOf(byId.get(tb.winner)) ?? `#${tb.winner}`}</b> wins the tie for first –{' '}
            {tb.method === 'coin' ? 'coin flip' : tb.method === 'draw' ? 'cage draw' : 'your pick'}
            {!tb.reveal && '. The viewer page is playing it out.'}
          </span>
          {!tb.reveal && (
            <Button size="sm" disabled={busy} onClick={() => run({ type: 'reveal' })}>
              <Eye className="h-3.5 w-3.5" /> Show the results
            </Button>
          )}
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => run({ type: 'undo' })} title="Back to the tie">
            <RotateCcw className="h-3.5 w-3.5" /> Undo
          </Button>
        </>
      )}
      {error && <span className="text-destructive basis-full">{error}</span>}
    </div>
  );
}
