import { autoplay } from './bot';
for (const seed of [1, 2, 3, 4, 5, 6]) {
  const r = autoplay(seed);
  console.log(`seed ${seed}: nível ${r.state.level} dia ${Math.floor(r.state.time / 1440)} | ${r.minutes.toFixed(1)} min a 1x | 1ª entrega ${r.first?.toFixed(1)} min | ` +
    r.milestones.map((m) => `L${m.level}@d${m.day}/${m.minutes.toFixed(0)}m`).join(' ') +
    ` | ch ${r.state.stats.completed} ★${(r.state.stats.ratingSum / r.state.stats.completed).toFixed(2)} R$${r.state.money} rep ${r.state.reputation} abap ${(r.state.base.abap).toFixed(0)}`);
}
