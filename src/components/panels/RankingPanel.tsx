import { useEffect, useState } from 'react';
import { CAREER } from '../../data/career';
import { useI18n } from '../../i18n';
import { fetchOfficeRanking, officeTitle, type OfficeRanking, type OfficeRankRow } from '../../services/office';
import { fetchRanking, rankingAvailable, type RankRow, type RankView } from '../../services/ranking';
import { loadGame } from '../../services/save';
import { store, useStore } from '../../store/game-store';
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

type Tab = 'careers' | 'offices';
let startTab: Tab = 'careers';
/** Abre o ranking já na aba pedida (o painel do escritório abre direto em Escritórios). */
export function openRanking(tab: Tab) { startTab = tab; store.set({ panel: 'ranking' }); }

function OfficeRow({ position, row, week }: { position: number; row: OfficeRankRow; week: boolean }) {
  const { tr } = useI18n();
  return (
    <li className={`rank-row ${row.mine ? 'mine' : ''}`}>
      <span className="rank-pos">{MEDALS[position - 1] ?? `#${position}`}</span>
      <span className="rank-who"><b>{tr(officeTitle(row.name, row.members))}</b><small>{row.members.join(', ')}</small></span>
      <span className="rank-role"><b>{week ? row.weekPoints : row.points} {tr(['pts', 'pts'])}</b><small>{row.projects} {tr(row.projects === 1 ? ['projeto', 'project'] : ['projetos', 'projects'])} · {row.hours} h</small></span>
      <span className="rank-diff">🎖️ {row.badges}</span>
    </li>
  );
}

/** Ranking dos escritórios: pontos da semana ou de sempre. */
function OfficeRankingView() {
  const { tr } = useI18n();
  const [view, setView] = useState<OfficeRanking | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [week, setWeek] = useState(true);
  useEffect(() => {
    let live = true;
    setFailed(false);
    fetchOfficeRanking().then((v) => live && setView(v), () => live && setFailed(true));
    return () => { live = false; };
  }, [attempt]);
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
  const list = week ? view.week : view.all;
  const me = view.mine;
  const myPos = me ? (week ? me.weekPosition : me.position) : null;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <Button kind={week ? 'primary' : 'ghost'} onClick={() => setWeek(true)}>{tr(['Esta semana', 'This week'])}</Button>
        <Button kind={!week ? 'primary' : 'ghost'} onClick={() => setWeek(false)}>{tr(['Geral', 'All time'])}</Button>
      </div>
      <p className="note">{tr([
        `Pontos vêm dos projetos em equipe: 1 por hora trabalhada e bônus por projeto concluído. A semana vira na segunda-feira. ${view.total} escritório(s) pontuaram.`,
        `Points come from team projects: 1 per hour worked plus a bonus per finished project. The week resets on Monday. ${view.total} office(s) have scored.`,
      ])}</p>
      {list.length
        ? <ol className="rank">{list.map((r, i) => <OfficeRow key={`${i}-${r.name}-${r.members.join()}`} position={i + 1} row={r} week={week} />)}</ol>
        : <p className="note">{tr(week ? ['Ninguém pontuou nesta semana ainda. Abram um projeto em equipe!', 'Nobody has scored this week yet. Start a team project!'] : ['Nenhum escritório pontuou ainda.', 'No office has scored yet.'])}</p>}
      {me && (!myPos || myPos > list.length) && <><small>{tr(['Seu escritório', 'Your office'])}{myPos ? ` · #${myPos}` : ''}</small><ol className="rank"><OfficeRow position={myPos ?? 0} row={me} week={week} /></ol></>}
    </div>
  );
}

/** Ranking: carreiras (cargo mais alto, depois menos dias) e escritórios. */
export function RankingPanel() {
  const { tr } = useI18n();
  const [tab, setTab] = useState<Tab>(startTab);
  useEffect(() => { startTab = 'careers'; }, []);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <Button kind={tab === 'careers' ? 'primary' : 'ghost'} onClick={() => setTab('careers')}>👤 {tr(['Carreiras', 'Careers'])}</Button>
        <Button kind={tab === 'offices' ? 'primary' : 'ghost'} onClick={() => setTab('offices')}>🏢 {tr(['Escritórios', 'Offices'])}</Button>
      </div>
      {tab === 'careers' ? <CareerRanking /> : <OfficeRankingView />}
    </div>
  );
}

/** Ranking geral: cargo mais alto, depois quem chegou em menos dias. */
function CareerRanking() {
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
