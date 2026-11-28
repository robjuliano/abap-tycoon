import { useEffect, useState } from 'react';
import { LuBookOpen, LuInfo, LuPlay, LuSettings, LuSparkles, LuTrophy } from 'react-icons/lu';
import { VERSION } from '../config/balance';
import { HAIRS, HAIR_STYLES, SHIRTS, SKINS, drawCharacter } from '../game/characters/sprite';
import { useI18n } from '../i18n';
import { continueGame, newGame, store, updateSettings, useStore } from '../store/game-store';
import type { Character, Difficulty } from '../types';
import { Logo } from './Logo';
import { OfficeCanvas } from './OfficeCanvas';
import { Button, Modal } from './ui';
import { SupportButton } from './SupportButton';

function useCycle() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => x + 1), 3500); return () => clearInterval(t); }, []);
  return i;
}
export function TitleScreen() {
  const { tr } = useI18n();
  const { hasSave, game } = useStore();
  const [confirm, setConfirm] = useState(false);
  const i = useCycle();
  const anims = ['type', 'coffee', 'work', 'walk', 'study', 'celebrate'] as const;
  const hour = [9, 13, 18, 22][Math.floor(i / 2) % 4]!;
  const start = () => (hasSave ? setConfirm(true) : store.set({ screen: 'new' }));
  return (
    <main className="title">
      <div className="title-bg">
        <OfficeCanvas view={{ minuteOfDay: hour * 60, weekend: false, level: 5, equipment: ['monitor', 'coffee', 'chair', 'ac', 'workstation', 'fiber'], skills: 18, anim: anims[i % anims.length]!, character: game?.character ?? { name: '', company: '', skin: 1, hair: 1, hairStyle: 1, shirt: 0 }, progress: null, watered: true, speed: 1 }} />
      </div>
      <div className="title-menu">
        <Logo className="w-full" />
        <p className="subtitle">From Dev to CEO</p>
        <p className="slogan">Code. Debug. Transport. Evolve.</p>
        <nav className="mt-4 grid gap-2">
          <Button onClick={start}><LuSparkles /> {tr(['Novo jogo', 'New game'])}</Button>
          <Button kind="good" disabled={!hasSave} onClick={continueGame}><LuPlay /> {tr(['Continuar jogo', 'Continue'])}</Button>
          <Button kind="ghost" onClick={() => store.set({ panel: 'ranking' })}><LuTrophy /> {tr(['Ranking geral', 'Global ranking'])}</Button>
          <Button kind="ghost" onClick={() => store.set({ panel: 'settings' })}><LuSettings /> {tr(['Configurações', 'Settings'])}</Button>
          <Button kind="ghost" onClick={() => store.set({ panel: 'help' })}><LuBookOpen /> {tr(['Como jogar', 'How to play'])}</Button>
          <Button kind="ghost" onClick={() => store.set({ panel: 'credits' })}><LuInfo /> {tr(['Créditos', 'Credits'])}</Button>
          <SupportButton />
        </nav>
        <p className="version">v{VERSION} · EpikoLabs</p>
      </div>
      {confirm && (
        <Modal title={tr(['Começar de novo?', 'Start over?'])} onClose={() => setConfirm(false)}>
          <p>{tr(['Existe uma partida salva. O novo jogo vai substituí-la. Exporte-a em Configurações se quiser guardar.', 'There is a saved game. A new game replaces it. Export it in Settings if you want to keep it.'])}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="ghost" onClick={() => setConfirm(false)}>{tr(['Cancelar', 'Cancel'])}</Button>
            <Button kind="danger" onClick={() => store.set({ screen: 'new' })}>{tr(['Novo jogo', 'New game'])}</Button>
          </div>
        </Modal>
      )}
    </main>
  );
}

function Preview({ look }: { look: Character }) {
  return (
    <canvas width={80} height={70} className="preview" ref={(el) => {
      const c = el?.getContext('2d');
      if (!c) return;
      c.clearRect(0, 0, 80, 70);
      drawCharacter(c, look, 'coffee', 1.2, 40, 62);
    }} />
  );
}
function Swatches({ label, colors, value, onChange }: { label: string; colors: string[]; value: number; onChange: (i: number) => void }) {
  return (
    <fieldset className="field"><legend>{label}</legend>
      <div className="flex gap-2">
        {colors.map((c, i) => <button type="button" key={c} className={`swatch ${i === value ? 'on' : ''}`} style={{ background: c }} onClick={() => onChange(i)} aria-label={`${label} ${i + 1}`} aria-pressed={i === value} />)}
      </div>
    </fieldset>
  );
}
export function NewGameScreen() {
  const { tr, lang } = useI18n();
  const [look, setLook] = useState<Character>({ name: '', company: '', skin: 1, hair: 0, hairStyle: 0, shirt: 0 });
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [tutorial, setTutorial] = useState(true);
  const set = (patch: Partial<Character>) => setLook((l) => ({ ...l, ...patch }));
  const go = () => newGame({ ...look, name: look.name.trim() || 'Dev', company: look.company.trim() || 'EpikoLabs' }, difficulty, tutorial);
  const levels: [Difficulty, string, string][] = [
    ['relaxed', tr(['Tranquilo', 'Relaxed']), tr(['Mais dinheiro, menos bugs, prazos folgados.', 'More money, fewer bugs, looser deadlines.'])],
    ['normal', tr(['Normal', 'Normal']), tr(['A experiência recomendada.', 'The recommended experience.'])],
    ['hard', tr(['Go-live', 'Go-live']), tr(['Prazos apertados, mais bugs e imprevistos.', 'Tight deadlines, more bugs and surprises.'])],
  ];
  return (
    <main className="newgame">
      <section className="modal modal-wide">
        <header className="modal-head"><h2>{tr(['Novo jogo', 'New game'])}</h2></header>
        <form className="modal-body grid gap-4 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); go(); }}>
          <div className="grid content-start gap-3">
            <label className="field">{tr(['Nome do personagem', 'Character name'])}<input maxLength={20} value={look.name} placeholder="Dev" onChange={(e) => set({ name: e.target.value })} /></label>
            <label className="field">{tr(['Nome da futura empresa', 'Future company name'])}<input maxLength={28} value={look.company} placeholder="EpikoLabs" onChange={(e) => set({ company: e.target.value })} /></label>
            <fieldset className="field"><legend>{tr(['Dificuldade', 'Difficulty'])}</legend>
              <div className="flex gap-2">{levels.map(([id, name]) => <Button key={id} kind={difficulty === id ? 'primary' : 'ghost'} onClick={() => setDifficulty(id)}>{name}</Button>)}</div>
              <small>{levels.find((l) => l[0] === difficulty)![2]}</small>
            </fieldset>
            <fieldset className="field"><legend>{tr(['Idioma', 'Language'])}</legend>
              <div className="flex gap-2">
                <Button kind={lang === 'pt' ? 'primary' : 'ghost'} onClick={() => updateSettings({ lang: 'pt' })}>Português (BR)</Button>
                <Button kind={lang === 'en' ? 'primary' : 'ghost'} onClick={() => updateSettings({ lang: 'en' })}>English</Button>
              </div>
            </fieldset>
            <label className="flex items-center gap-2"><input type="checkbox" checked={tutorial} onChange={(e) => setTutorial(e.target.checked)} /> {tr(['Jogar o tutorial', 'Play the tutorial'])}</label>
          </div>
          <div className="grid content-start gap-3">
            <Preview look={look} />
            <Swatches label={tr(['Pele', 'Skin'])} colors={SKINS} value={look.skin} onChange={(skin) => set({ skin })} />
            <Swatches label={tr(['Cabelo', 'Hair'])} colors={HAIRS} value={look.hair} onChange={(hair) => set({ hair })} />
            <Swatches label={tr(['Camiseta', 'Shirt'])} colors={SHIRTS} value={look.shirt} onChange={(shirt) => set({ shirt })} />
            <Button kind="ghost" onClick={() => set({ hairStyle: (look.hairStyle + 1) % HAIR_STYLES })}>{tr(['Penteado', 'Hairstyle'])} {look.hairStyle + 1}/{HAIR_STYLES}</Button>
          </div>
          <div className="flex justify-between md:col-span-2">
            <Button kind="ghost" onClick={() => store.set({ screen: 'title' })}>{tr(['Voltar', 'Back'])}</Button>
            <button type="submit" className="btn btn-good">{tr(['Começar carreira', 'Start career'])}</button>
          </div>
        </form>
      </section>
    </main>
  );
}
