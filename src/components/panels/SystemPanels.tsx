import { useRef, useState } from 'react';
import { VERSION } from '../../config/balance';
import { useI18n } from '../../i18n';
import { serialize } from '../../services/save';
import { deleteSave, importGame, quitToTitle, save, store, updateSettings, useStore } from '../../store/game-store';
import type { L } from '../../types';
import { Button } from '../ui';
import { SupportButton } from '../SupportButton';

/** Downloads são bloqueados quando a página roda dentro de um iframe isolado. */
const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();
const ERRORS: Record<string, L> = {
  json: ['O arquivo não é um JSON válido.', 'The file is not valid JSON.'], format: ['Isto não é um save do ABAP Tycoon.', 'This is not an ABAP Tycoon save.'],
  newer: ['Save de uma versão mais nova do jogo.', 'Save comes from a newer game version.'], 'too-large': ['Arquivo grande demais.', 'File too large.'],
};

export function SettingsPanel() {
  const { tr, lang } = useI18n();
  const { settings, game, screen, savedAt, saveFailed } = useStore();
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [reset, setReset] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const load = (data: string) => {
    try { importGame(data); } catch (e) {
      const code = (e as Error).message;
      setMessage(tr(ERRORS[code] ?? [`Save inválido (${code}).`, `Invalid save (${code}).`]));
    }
  };
  const exportJson = () => (game ? serialize(game) : '');
  const download = () => {
    const url = URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'abap-tycoon-save.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const copy = async () => {
    const data = exportJson();
    setText(data);
    try { await navigator.clipboard.writeText(data); setMessage(tr(['Copiado! Guarde em um arquivo .json.', 'Copied! Keep it in a .json file.'])); }
    catch { setMessage(tr(['Selecione o texto abaixo e copie.', 'Select the text below and copy it.'])); }
  };
  const slider = (key: 'music' | 'sfx' | 'ambience', label: L) => (
    <label className="field">{tr(label)} {Math.round(settings[key] * 100)}%
      <input type="range" min={0} max={1} step={0.05} value={settings[key]} onChange={(e) => updateSettings({ [key]: Number(e.target.value) })} />
    </label>
  );
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <article className="card"><b>🔊 {tr(['Áudio e idioma', 'Audio and language'])}</b>
        {slider('music', ['Música', 'Music'])}{slider('sfx', ['Efeitos', 'Effects'])}{slider('ambience', ['Ambiente', 'Ambience'])}
        <div className="flex gap-2">
          <Button kind={lang === 'pt' ? 'primary' : 'ghost'} onClick={() => updateSettings({ lang: 'pt' })}>Português</Button>
          <Button kind={lang === 'en' ? 'primary' : 'ghost'} onClick={() => updateSettings({ lang: 'en' })}>English</Button>
        </div>
        <label className="field">{tr(['Segundos reais por dia (1x)', 'Real seconds per day (1x)'])}: {settings.secondsPerDay}
          <input type="range" min={30} max={180} step={10} value={settings.secondsPerDay} onChange={(e) => updateSettings({ secondsPerDay: Number(e.target.value) })} />
        </label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={settings.autosave} onChange={(e) => updateSettings({ autosave: e.target.checked })} /> {tr(['Salvamento automático', 'Autosave'])}</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={settings.stats} onChange={(e) => updateSettings({ stats: e.target.checked })} /> {tr(['Enviar estatísticas anônimas (sem cookies)', 'Send anonymous stats (no cookies)'])}</label>
      </article>
      <article className="card"><b>💾 {tr(['Progresso', 'Progress'])}</b>
        {saveFailed && <p className="text-red-300">{tr(['Este navegador bloqueou o armazenamento. Exporte seu save!', 'This browser blocked storage. Export your save!'])}</p>}
        {screen === 'game' && (
          <>
            <Button kind="good" onClick={() => setMessage(save(true) ? tr(['Jogo salvo.', 'Game saved.']) : tr(['Falha ao salvar.', 'Save failed.']))}>{tr(['Salvar agora', 'Save now'])}</Button>
            {savedAt > 0 && <small>{tr(['Último salvamento manual', 'Last manual save'])}: {new Date(savedAt).toLocaleTimeString()}</small>}
            <Button onClick={copy}>{tr(['Exportar (copiar JSON)', 'Export (copy JSON)'])}</Button>
            {!framed && <Button onClick={download}>{tr(['Baixar arquivo .json', 'Download .json'])}</Button>}
          </>
        )}
        <Button kind="ghost" onClick={() => file.current?.click()}>{tr(['Importar arquivo', 'Import file'])}</Button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void f.text().then(load); e.target.value = ''; }} />
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={tr(['…ou cole aqui o JSON do save', '…or paste save JSON here'])} aria-label="JSON" />
        <Button kind="ghost" disabled={!text.trim()} onClick={() => load(text)}>{tr(['Importar texto colado', 'Import pasted text'])}</Button>
        {message && <p role="status">{message}</p>}
        {screen === 'game' && (
          <>
            <Button kind="ghost" onClick={quitToTitle}>{tr(['Voltar ao menu', 'Back to menu'])}</Button>
            {reset ? <Button kind="danger" onClick={deleteSave}>{tr(['Confirmar: apagar partida', 'Confirm: delete game'])}</Button>
              : <Button kind="danger" onClick={() => setReset(true)}>{tr(['Reiniciar partida', 'Restart game'])}</Button>}
          </>
        )}
        {screen !== 'game' && <Button kind="ghost" onClick={() => store.set({ panel: null })}>OK</Button>}
      </article>
    </div>
  );
}

export function HelpPanel() {
  const { tr } = useI18n();
  const items: L[] = [
    ['Aceite chamados, analise, desenvolva, teste e transporte DEV → QAS → PRD.', 'Accept tickets, analyze, build, test and transport DEV → QAS → PRD.'],
    ['Testar custa tempo; pular testes aumenta o risco de incidentes. Você decide.', 'Testing costs time; skipping it raises incident risk. Your call.'],
    ['Cuide da energia e do estresse: descanse, durma, passeie e não exagere no café.', 'Mind energy and stress: rest, sleep, unwind and go easy on coffee.'],
    ['Estude habilidades para desbloquear chamados maiores. Cursos aceleram.', 'Study skills to unlock bigger tickets. Courses speed it up.'],
    ['Compre equipamentos: eles aparecem no escritório e melhoram atributos.', 'Buy equipment: it shows up in your office and boosts stats.'],
    ['Objetivo: chegar a Arquiteto SAP e então abrir a própria empresa como consultor independente. Peça promoção no painel Carreira.', 'Goal: reach SAP Architect, then start your own company as an independent consultant. Request promotions in the Career panel.'],
    ['Existe um ranking geral online: ele aparece pelo botão Ranking geral na tela inicial e no painel Carreira, e ordena por cargo mais alto e, no empate, por menos dias de carreira.', 'There is an online global ranking: it is available via the Global ranking button on the title screen and in the Career panel, and sorts by highest rank and, on a tie, fewest career days.'],
    ['Atalhos: espaço pausa; 1, 2, 3, 4 = 1x, 2x, 4x, 8x; Esc fecha painéis. O tempo para enquanto um painel está aberto.', 'Shortcuts: space pauses; 1–4 = 1x–8x; Esc closes panels. Time stops while a panel is open.'],
    ['Objetos clicáveis: computador, estante, café, sofá, planta, relógio, janela e porta.', 'Clickable objects: computer, shelf, coffee, sofa, plant, clock, window and door.'],
  ];
  return <ul className="help">{items.map((i) => <li key={i[0]}>{tr(i)}</li>)}</ul>;
}
export function CreditsPanel() {
  const { tr } = useI18n();
  return (
    <div className="help">
      <p><b>ABAP Tycoon — From Dev to CEO</b> v{VERSION}<br />EpikoLabs · Code. Debug. Transport. Evolve.</p>
      <p>{tr(['O ABAP Tycoon é gratuito e feito por uma pessoa. Se ele te ajudou a estudar ou a se divertir, considere apoiar.', 'ABAP Tycoon is free and made by one person. If it helped you study or have fun, consider supporting it.'])} <SupportButton /></p>
      <p>{tr(['Pixel art, personagem, escritório, música e sons: originais, gerados por código.', 'Pixel art, character, office, music and sounds: original, generated by code.'])}</p>
      <p>React (MIT) · Tailwind CSS (MIT) · Lucide via react-icons (ISC / MIT) · Poppins (SIL OFL 1.1)</p>
      <p><small>{tr(['Jogo independente, sem afiliação ou endosso da SAP SE. SAP, ABAP e nomes relacionados pertencem aos seus titulares. Clientes são fictícios.', 'Independent game, not affiliated with or endorsed by SAP SE. SAP, ABAP and related names belong to their owners. Clients are fictional.'])}</small></p>
      <p><small>{tr(['Privacidade: o jogo conta visitas, carreiras novas, promoções e tempo jogado, sem cookies e sem guardar IP. O save fica só no seu navegador. Dá para desligar em Configurações.', 'Privacy: the game counts visits, new careers, promotions and play time, with no cookies and no stored IP. Your save stays in your browser. You can turn this off in Settings.'])}</small></p>
    </div>
  );
}
