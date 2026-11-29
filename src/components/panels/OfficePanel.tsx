import { useState } from 'react';
import { ACHIEVEMENTS } from '../../data/achievements';
import { CAREER } from '../../data/career';
import { CERT } from '../../data/certifications';
import { COOP_PROJECT } from '../../data/coop';
import { OFFICE_BADGE, OFFICE_BADGES } from '../../data/office-badges';
import { TEMPLATE } from '../../data/tickets';
import { stopCoopTask } from '../../engine/coop-engine';
import { CoopProjects } from './CoopProjects';
import { SHIRTS } from '../../game/characters/sprite';
import { useI18n } from '../../i18n';
import { createOffice, EMOTES, joinOffice, leaveOffice, officeAvailable, officeTitle, renameOffice, sendEmote, useOffice, type FeedItem, type Member } from '../../services/office';
import { openRanking } from './RankingPanel';
import { act, store, useStore } from '../../store/game-store';
import type { L } from '../../types';
import { Button } from '../ui';

const ACTIVITY: Record<string, L> = {
  work: ['💻 programando', '💻 coding'], study: ['📚 estudando', '📚 studying'], rest: ['🛋️ descansando', '🛋️ resting'],
  sleep: ['💤 dormindo', '💤 sleeping'], leisure: ['🌳 de folga', '🌳 on a break'], idle: ['☕ à toa', '☕ idle'],
};

/** Texto do mural, montado aqui a partir do tipo e da referência (o servidor não guarda texto livre). */
function feedText(f: FeedItem): L {
  const n = f.name;
  if (f.kind === 'joined') return [`${n} entrou no escritório.`, `${n} joined the office.`];
  if (f.kind === 'left') return [`${n} saiu do escritório.`, `${n} left the office.`];
  if (f.kind === 'promoted') { const t = CAREER[Number(f.ref)]?.title ?? ['?', '?']; return [`${n} foi promovido(a) a ${t[0]}! 🎉`, `${n} was promoted to ${t[1]}! 🎉`]; }
  if (f.kind === 'certified') { const c = CERT[String(f.ref)]?.name ?? ['?', '?']; return [`${n} conquistou a certificação ${c[0]}. 🎓`, `${n} earned the ${c[1]} certification. 🎓`]; }
  if (f.kind === 'project' || f.kind === 'projectdone' || f.kind === 'projectfailed') {
    const t = COOP_PROJECT[String(f.ref)]?.title ?? ['Projeto em equipe', 'Team project'];
    if (f.kind === 'project') return [`${n} abriu o projeto “${t[0]}”. Prazo: 48 h. 🤝`, `${n} started the “${t[1]}” project. 48 h deadline. 🤝`];
    if (f.kind === 'projectdone') return [`Projeto “${t[0]}” concluído pela equipe! 🏆`, `The team finished “${t[1]}”! 🏆`];
    return [`O projeto “${t[0]}” estourou o prazo.`, `The “${t[1]}” project missed its deadline.`];
  }
  if (f.kind === 'badge') { const b = OFFICE_BADGE[String(f.ref)]; const t = b?.name ?? ['?', '?']; return [`A equipe conquistou ${b?.icon ?? '🏅'} ${t[0]}!`, `The team earned ${b?.icon ?? '🏅'} ${t[1]}!`]; }
  if (f.kind === 'renamed') return [`${n} batizou o escritório de “${f.ref}”.`, `${n} named the office “${f.ref}”.`];
  if (f.kind === 'achievement') { const a = ACHIEVEMENTS.find((x) => x.id === f.ref)?.name ?? ['?', '?']; return [`${n} desbloqueou a conquista ${a[0]}. 🏅`, `${n} unlocked the ${a[1]} achievement. 🏅`]; }
  const t = TEMPLATE[String(f.ref)]?.title ?? ['um chamado', 'a ticket'];
  return [`${n} entregou “${t[0]}” em produção. 🚀`, `${n} shipped “${t[1]}” to production. 🚀`];
}

/** Mensagens do servidor (em português) viram texto bilíngue. */
function errorText(e: string): L {
  if (e.includes('cheio')) return ['Esse escritório já tem 4 pessoas.', 'That office already has 4 people.'];
  if (e.includes('não encontrado') || e.includes('código')) return ['Código não encontrado. Confira as letras.', 'Code not found. Check the letters.'];
  if (e.includes('calma')) return ['Calma: espere uns segundos e tente de novo.', 'Easy: wait a few seconds and try again.'];
  if (e.includes('nome')) return ['Escolha um nome com letras ou números.', 'Pick a name with letters or numbers.'];
  if (e.includes('limite')) return ['O servidor está cheio de escritórios agora. Tente mais tarde.', 'The server is full of offices right now. Try later.'];
  return ['Não deu certo agora. Tente de novo.', 'That did not work. Try again.'];
}

function ago(at: number, tr: (l: L) => string) {
  const min = Math.max(0, Math.floor((Date.now() - at) / 60_000));
  if (min < 1) return tr(['agora', 'now']);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return h < 24 ? `${h} h` : `${Math.floor(h / 24)} d`;
}

function MemberRow({ m, you, emote }: { m: Member; you: boolean; emote?: string }) {
  const { tr } = useI18n();
  return (
    <li className={`member ${m.online ? 'online' : ''}`}>
      <span className="avatar" style={{ background: SHIRTS[m.look.shirt] ?? SHIRTS[0] }}>{m.name.slice(0, 1).toUpperCase()}{emote && <i className="bubble">{EMOTES[emote]}</i>}</span>
      <span className="who"><b>{m.name}{you && ` (${tr(['você', 'you'])})`}</b><small>{m.company || '—'} · {tr(CAREER[m.level]?.title ?? ['?', '?'])}</small></span>
      <small className="state">{m.online ? tr(ACTIVITY[m.status?.activity ?? 'idle'] ?? ACTIVITY.idle!) : tr(['offline', 'offline'])}</small>
    </li>
  );
}

/** Escritório compartilhado: até 4 colegas, cada um na sua carreira, com presença, mural e emotes. */
export function OfficePanel() {
  const { tr } = useI18n();
  const g = useStore().game!;
  const office = useOffice();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [naming, setNaming] = useState<string | null>(null);

  if (!officeAvailable()) {
    return <p className="note">{tr(['O escritório compartilhado só funciona jogando online, em abap.epikolabs.com.br.', 'The shared office only works when playing online, at abap.epikolabs.com.br.'])}</p>;
  }
  const run = async (fn: () => Promise<{ code: string } | string>) => {
    setBusy(true); setError(null);
    const r = await fn();
    setBusy(false);
    if (typeof r === 'string') setError(r);
    else act((s) => { s.office = r.code; });
  };

  if (!g.office) {
    return (
      <div className="grid gap-3">
        <p>{tr([
          'Jogue junto com até 3 colegas. Cada um segue a própria carreira, no próprio ritmo; no escritório vocês se veem trabalhando, acompanham as entregas uns dos outros e mandam emotes.',
          'Play alongside up to 3 colleagues. Each keeps their own career at their own pace; in the office you see each other working, follow each other’s deliveries and send emotes.',
        ])}</p>
        <div className="grid gap-3 md:grid-cols-2">
          <article className="card"><b>🏢 {tr(['Criar escritório', 'Create an office'])}</b>
            <p>{tr(['Você recebe um código de 6 letras para passar aos colegas.', 'You get a 6-letter code to share with colleagues.'])}</p>
            <Button kind="good" disabled={busy} onClick={() => run(() => createOffice(g))}>{tr(['Criar', 'Create'])}</Button>
          </article>
          <article className="card"><b>🔑 {tr(['Entrar com código', 'Join with a code'])}</b>
            <input className="code-input" value={code} maxLength={6} placeholder="ABC234" aria-label={tr(['Código do escritório', 'Office code'])}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
            <Button kind="good" disabled={busy || code.length !== 6} onClick={() => run(() => joinOffice(g, code))}>{tr(['Entrar', 'Join'])}</Button>
          </article>
        </div>
        {error && <p className="note bad">{tr(errorText(error))}</p>}
      </div>
    );
  }

  const copy = () => { void navigator.clipboard?.writeText(g.office!).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); };
  const emoteOf = (who: string) => office.emotes.find((e) => e.who === who)?.emote;
  const title = officeTitle(office.name, office.members.map((m) => m.name));
  const saveName = async () => {
    if (naming === null) return;
    setBusy(true); setError(null);
    const err = naming.trim() ? await renameOffice(g, naming) : 'nome';
    setBusy(false);
    if (err) setError(err); else setNaming(null);
  };
  const st = office.stats;
  const earned = OFFICE_BADGES.filter((b) => office.badges[b.id]).length;
  return (
    <div className="grid gap-3">
      <div className="office-title">
        {naming === null
          ? <><h3>🏢 {tr(title)}</h3><Button kind="ghost" disabled={!office.connected} onClick={() => setNaming(office.name)}>✏️ {tr(office.name ? ['Renomear', 'Rename'] : ['Dar um nome', 'Name it'])}</Button></>
          : <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); void saveName(); }}>
              <input className="code-input" value={naming} maxLength={24} autoFocus aria-label={tr(['Nome do escritório', 'Office name'])}
                placeholder={tr(['Ex.: Squad do Z', 'E.g. Z Squad'])} onChange={(e) => setNaming(e.target.value)} />
              <Button kind="good" disabled={busy} onClick={() => void saveName()}>{tr(['Salvar', 'Save'])}</Button>
              <Button kind="ghost" onClick={() => { setNaming(null); setError(null); }}>{tr(['Cancelar', 'Cancel'])}</Button>
            </form>}
      </div>
      {error && <p className="note bad">{tr(errorText(error))}</p>}
      <div className="office-code">
        <span>{tr(['Código do escritório', 'Office code'])}</span>
        <b>{g.office}</b>
        <Button kind="ghost" onClick={copy}>{copied ? tr(['Copiado!', 'Copied!']) : tr(['Copiar', 'Copy'])}</Button>
        <small>{office.connected ? `🟢 ${tr(['conectado', 'connected'])}` : `🟡 ${tr(['conectando…', 'connecting…'])}`} · {office.members.length}/4</small>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <article className="card"><b>👥 {tr(['Equipe', 'Team'])}</b>
          <ul className="members">{office.members.map((m) => <MemberRow key={m.who} m={m} you={m.who === office.you} emote={emoteOf(m.who)} />)}</ul>
          {office.members.length < 4 && <small>{tr(['Passe o código para os colegas entrarem.', 'Share the code so colleagues can join.'])}</small>}
          <div className="emotes">{Object.entries(EMOTES).map(([id, icon]) => (
            <button type="button" key={id} className="emote" disabled={!office.connected} title={id} onClick={() => sendEmote(g, id)}>{icon}</button>
          ))}</div>
        </article>
        <article className="card"><b>📰 {tr(['Mural', 'Feed'])}</b>
          {office.feed.length
            ? <ul className="feed">{office.feed.map((f) => <li key={`${f.at}-${f.who}-${f.kind}`}><span>{tr(feedText(f))}</span><small>{ago(f.at, tr)}</small></li>)}</ul>
            : <small>{tr(['Nada por aqui ainda.', 'Nothing here yet.'])}</small>}
        </article>
      </div>
      <article className="card"><b>🏆 {tr(['Placar da equipe', 'Team scoreboard'])}</b>
        <div className="team-stats">
          <span><b>{st.weekPoints}</b><small>{tr(['pontos na semana', 'points this week'])}</small></span>
          <span><b>{st.points}</b><small>{tr(['pontos no total', 'total points'])}</small></span>
          <span><b>{st.projects}</b><small>{tr(['projetos concluídos', 'projects finished'])}</small></span>
          <span><b>{st.hours}</b><small>{tr(['horas em equipe', 'team hours'])}</small></span>
        </div>
        <small>{tr(['Cada hora num projeto em equipe vale 1 ponto; projeto concluído dá bônus (médio 60, grande 100, gigante 180). A semana vira na segunda-feira.', 'Each hour on a team project is worth 1 point; a finished project adds a bonus (medium 60, large 100, huge 180). The week resets on Monday.'])}</small>
        <div className="flex justify-end"><Button kind="ghost" onClick={() => openRanking('offices')}>📊 {tr(['Ranking de escritórios', 'Office ranking'])}</Button></div>
      </article>
      <article className="card"><b>🎖️ {tr(['Conquistas da equipe', 'Team achievements'])} · {earned}/{OFFICE_BADGES.length}</b>
        <ul className="badges">{OFFICE_BADGES.map((b) => (
          <li key={b.id} className={office.badges[b.id] ? 'earned' : ''} title={tr(b.desc)}>
            <span>{office.badges[b.id] ? b.icon : '🔒'}</span><b>{tr(b.name)}</b><small>{tr(b.desc)}</small>
          </li>
        ))}</ul>
      </article>
      <h3>🤝 {tr(['Projetos em equipe', 'Team projects'])}</h3>
      <CoopProjects />
      <div className="flex justify-end">
        <Button kind="ghost" onClick={() => { void leaveOffice(g).then(() => act((s) => { s.office = null; if (s.coopTask) stopCoopTask(s); })); store.set({ panel: null }); }}>{tr(['Sair do escritório', 'Leave the office'])}</Button>
      </div>
    </div>
  );
}
