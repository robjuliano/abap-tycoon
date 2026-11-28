import { useEffect, useState } from 'react';
import { CAREER } from '../../data/career';
import { useI18n } from '../../i18n';
import { fetchRanking, rankingAvailable, type RankRow, type RankView } from '../../services/ranking';
import { loadGame } from '../../services/save';
import { useStore } from '../../store/game-store';
import type { Difficulty, L } from '../../types';
import { Button } from '../ui';

const DIFFICULTY: Record<Difficulty, L> = { relaxed: ['Tranquilo', 'Relaxed'], normal: ['Normal', 'Normal'], hard: ['Go-live', 'Go-live'] };
const MEDALS = ['🥇', '🥈', '🥉'];

function Row({ position, row, mine }: { position: number; row: RankRow; mine: boolean }) {
  const { tr } = useI18n();
  return (
    <li className={`rank-row ${mine ? 'mine' : ''}`}>
      <span className="rank-pos">{MEDALS[position - 1] ?? `#${position}`}</span>
      <span className="rank-who"><b>{row.name}</b><small>{row.company || '—'}</small></span>
      <span className="rank-role"><b>{tr(CAREER[row.level]!.title)}</b><small>{tr(['chegou no dia', 'reached on day'])} {row.day}{row.played > row.day && ` · ${row.played} ${tr(['dias de carreira', 'career days'])}`}</small></span>
      <span className={`rank-diff ${row.difficulty}`}>{tr(DIFFICULTY[row.difficulty])}</span>
    </li>
  );
}

/** Ranking geral: cargo mais alto, depois quem chegou em menos dias. */
export function RankingPanel() {
  const { tr } = useI18n();
  const { game } = useStore();
  const runId = game?.runId ?? loadGame()?.runId;
  const [view, setView] = useState<RankView | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    fetchRanking(runId).then((v) => live && setView(v), () => live && setFailed(true));
    return () => { live = false; };
  }, [runId, attempt]);

  if (failed) {
    return (
      <div className="grid gap-3">
        <p className="note">{rankingAvailable()
          ? tr(['Não deu para carregar o ranking agora.', 'Could not load the ranking right now.'])
          : tr(['O ranking só funciona jogando online, em abap.epikolabs.com.br.', 'The ranking only works when playing online, at abap.epikolabs.com.br.'])}</p>
        {rankingAvailable() && <Button kind="ghost" onClick={() => setAttempt((a) => a + 1)}>{tr(['Tentar de novo', 'Try again'])}</Button>}
      </div>
    );
  }
  if (!view) return <p className="note">{tr(['Carregando…', 'Loading…'])}</p>;
  const me = view.me;
  const meInTop = !!me && me.position <= view.top.length;
  return (
    <div className="grid gap-3">
      <p className="note">{tr([
        `Cargo mais alto primeiro; no empate, quem chegou em menos dias. Os dias de carreira seguem contando enquanto você joga. ${view.total} carreira(s) no ranking. Você entra depois da primeira promoção.`,
        `Highest role first; ties go to whoever got there in fewer days. Career days keep counting while you play. ${view.total} career(s) ranked. You join after your first promotion.`,
      ])}</p>
      {view.top.length
        ? <ol className="rank">{view.top.map((r, i) => <Row key={`${i}-${r.at}`} position={i + 1} row={r} mine={meInTop && me!.position === i + 1} />)}</ol>
        : <p className="note">{tr(['Ninguém foi promovido ainda. Seja o primeiro!', 'Nobody has been promoted yet. Be the first!'])}</p>}
      {me && !meInTop && <><small>{tr(['Sua carreira', 'Your career'])}</small><ol className="rank"><Row position={me.position} row={me} mine /></ol></>}
    </div>
  );
}
