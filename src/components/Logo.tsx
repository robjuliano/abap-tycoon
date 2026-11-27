/** Logotipo original em pixel art: cada letra é uma grade 5×5. */
const GLYPHS: Record<string, string> = {
  A: '01110 10001 11111 10001 10001', B: '11110 10001 11110 10001 11110', P: '11110 10001 11110 10000 10000',
  T: '11111 00100 00100 00100 00100', Y: '10001 01010 00100 00100 00100', C: '01111 10000 10000 10000 01111',
  O: '01110 10001 10001 10001 01110', N: '10001 11001 10101 10011 10001', ' ': '000 000 000 000 000',
};
export function Logo({ className = '' }: { className?: string }) {
  let x = 0;
  const cells: { x: number; y: number; gold: boolean }[] = [];
  [...'ABAP TYCOON'].forEach((ch, i) => {
    const rows = GLYPHS[ch]!.split(' ');
    rows.forEach((row, y) => [...row].forEach((bit, dx) => bit === '1' && cells.push({ x: x + dx, y, gold: i > 4 })));
    x += rows[0]!.length + 1;
  });
  return (
    <svg className={className} viewBox={`-0.5 -0.5 ${x + 0.5} 7`} shapeRendering="crispEdges" role="img" aria-label="ABAP Tycoon">
      {cells.map((c) => <rect key={`s${c.x}-${c.y}`} x={c.x + 0.45} y={c.y + 0.55} width="1" height="1" fill="#150f2b" />)}
      {cells.map((c) => <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1.02" height="1.02" fill={c.gold ? (c.y < 2 ? '#ffe27a' : '#f5a623') : (c.y < 2 ? '#9ff5e6' : '#35c9b8')} />)}
    </svg>
  );
}
