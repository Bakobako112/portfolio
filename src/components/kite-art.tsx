import { RIPSTOP, type Product, type Shape } from "@/lib/catalog";

type Panels = [string, string, string];
const SPAR = "#1b1d29";

export function KiteArt({ product, className }: { product: Pick<Product, "shape" | "colours">; className?: string }) {
  const colours = product.colours.map((c) => RIPSTOP[c]) as Panels;
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true" focusable="false">
      {SHAPES[product.shape](colours)}
    </svg>
  );
}

const Spars = ({ d, width = 1.6 }: { d: string; width?: number }) => (
  <path d={d} fill="none" stroke={SPAR} strokeOpacity={0.55} strokeWidth={width} strokeLinecap="round" />
);
const Lines = ({ d, width = 1.2 }: { d: string; width?: number }) => (
  <path d={d} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={width} strokeLinecap="round" />
);
const Shade = ({ d }: { d: string }) => <path d={d} fill={SPAR} fillOpacity={0.1} />;

const SHAPES: Record<Shape, (c: Panels) => React.ReactNode> = {
  delta: ([a, b, c]) => (
    <>
      <path d="M100 36 6 128 58 122Z" fill={a} />
      <path d="M100 36 194 128 142 122Z" fill={a} />
      <path d="M100 36 58 122 100 142Z" fill={b} />
      <path d="M100 36 142 122 100 142Z" fill={b} />
      <path d="M100 84 80 133 100 142 120 133Z" fill={c} />
      <path d="M100 142 91 168 100 162 109 168Z" fill={a} />
      <Shade d="M100 36 194 128 142 122 100 142Z" />
      <Spars d="M100 36 6 128M100 36 194 128M100 36V162M54 82H146" />
    </>
  ),
  diamond: ([a, b, c]) => (
    <>
      <path d="M100 12 38 76H100Z" fill={a} />
      <path d="M100 12 162 76H100Z" fill={b} />
      <path d="M100 172 38 76H100Z" fill={b} />
      <path d="M100 172 162 76H100Z" fill={c} />
      <Shade d="M100 12 162 76 100 172Z" />
      <Spars d="M100 12V172M38 76Q100 68 162 76" />
      <path d="M100 172C112 180 90 184 102 194" fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" />
    </>
  ),
  rokkaku: ([a, b, c]) => (
    <>
      <path d="M100 10 162 54V146L100 190 38 146V54Z" fill={a} />
      <path d="M100 10 162 54H38Z" fill={c} />
      <path d="M100 190 162 146H38Z" fill={c} />
      <circle cx={100} cy={100} r={33} fill={b} />
      <Shade d="M100 10 162 54V146L100 190Z" />
      <Spars d="M100 10V190M38 54Q100 46 162 54M38 146Q100 138 162 146" />
    </>
  ),
  box: ([a, b, c]) => (
    <>
      <Lines d="M96 10V176" width={2.4} />
      {[0, 92].map((y) => (
        <g key={y} transform={`translate(0 ${y})`}>
          <path d="M44 32 96 16 158 30 108 48Z" fill={c} />
          <path d="M44 32 108 48V92L44 76Z" fill={a} />
          <path d="M108 48 158 30V74L108 92Z" fill={b} />
          <Shade d="M108 48 158 30V74L108 92Z" />
        </g>
      ))}
      <Lines d="M44 22V178M108 38V194M158 20V176" width={2.4} />
    </>
  ),
  parafoil: ([a, b, c]) => {
    const edge = (i: number) => {
      const x = 14 + (i * 172) / 8;
      const lift = 26 * (1 - ((x - 100) / 86) ** 2);
      return { x, top: 74 - lift, bottom: 128 - lift * 0.8 };
    };
    return (
      <>
        <Lines d="M14 122 100 190 186 122M57 112 100 190 143 112M100 108V190" />
        {Array.from({ length: 8 }, (_, i) => {
          const [l, r] = [edge(i), edge(i + 1)];
          const middle = (l.x + r.x) / 2;
          return (
            <g key={i}>
              <path d={`M${l.x} ${l.top}Q${middle} ${Math.min(l.top, r.top) - 8} ${r.x} ${r.top}V${r.bottom}Q${middle} ${Math.min(l.bottom, r.bottom) - 6} ${l.x} ${l.bottom}Z`} fill={i % 2 ? b : a} />
              <ellipse cx={middle} cy={(l.top + r.top) / 2 + 3} rx={8.5} ry={5} fill={i % 2 ? c : b} />
              <ellipse cx={middle} cy={(l.top + r.top) / 2 + 3} rx={6} ry={3} fill={SPAR} fillOpacity={0.45} />
            </g>
          );
        })}
      </>
    );
  },
  sled: ([a, b, c]) => (
    <>
      <Lines d="M22 88 100 196 178 88" />
      <path d="M62 20H138V160H62Z" fill={a} />
      <path d="M62 20 22 88 62 160Z" fill={b} />
      <path d="M138 20 178 88 138 160Z" fill={b} />
      <path d="M62 44H138V62H62Z" fill={c} />
      <path d="M80 116 92 140H68Z M120 116 132 140H108Z" fill={SPAR} fillOpacity={0.35} />
      <Shade d="M138 20 178 88 138 160Z" />
      <Spars d="M62 20V160M138 20V160" />
    </>
  ),
  stunt: ([a, b, c]) => (
    <>
      <path d="M100 44 4 142 62 124Z" fill={a} />
      <path d="M100 44 196 142 138 124Z" fill={a} />
      <path d="M100 44 62 124 100 112Z" fill={b} />
      <path d="M100 44 138 124 100 112Z" fill={b} />
      <path d="M100 44 4 142 82 74Z M100 44 196 142 118 74Z" fill={c} />
      <Shade d="M100 44 196 142 138 124 100 112Z" />
      <Spars d="M100 44 4 142M100 44 196 142M100 44V122M66 79H134M60 86 84 116M140 86 116 116" />
    </>
  ),
  fighter: ([a, b, c]) => (
    <>
      <path d="M100 22Q146 66 184 92 136 116 100 156 64 116 16 92 54 66 100 22Z" fill={a} />
      <path d="M100 22Q122 44 142 62L100 92 58 62Q78 44 100 22Z" fill={b} />
      <path d="M100 148 122 178H78Z" fill={c} />
      <Shade d="M100 22Q146 66 184 92 136 116 100 156Z" />
      <Spars d="M100 22V178M16 92Q100 20 184 92" />
    </>
  ),
  spool: ([a, b, c]) => (
    <>
      <path d="M62 60H138V140H62Z" fill={a} />
      <path d="M62 76 138 70M62 92 138 86M62 108 138 102M62 124 138 118M62 138 138 134" stroke={SPAR} strokeOpacity={0.25} strokeWidth={2} />
      <rect x={44} y={42} width={112} height={20} rx={8} fill={b} />
      <rect x={44} y={138} width={112} height={20} rx={8} fill={b} />
      <path d="M138 128C168 132 150 176 184 178" fill="none" stroke={a} strokeWidth={3} strokeLinecap="round" />
      <ellipse cx={100} cy={52} rx={14} ry={4} fill={c} fillOpacity={0.9} />
    </>
  ),
  winder: ([a, b, c]) => (
    <>
      <circle cx={100} cy={96} r={62} fill="none" stroke={a} strokeWidth={26} />
      <circle cx={100} cy={96} r={62} fill="none" stroke={b} strokeWidth={11} />
      <circle cx={100} cy={96} r={62} fill="none" stroke={c} strokeOpacity={0.35} strokeWidth={11} strokeDasharray="1.5 4" />
      <path d="M156 122C176 150 150 168 186 186" fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  tail: ([a, b, c]) => {
    const d = "M26 34C96 8 150 44 110 78S28 108 62 138 156 128 172 172";
    return (
      <g fill="none" strokeLinecap="butt" strokeWidth={21}>
        <path d={d} stroke={a} strokeLinecap="round" />
        <path d={d} stroke={b} strokeDasharray="26 52" strokeDashoffset={-26} />
        <path d={d} stroke={c} strokeDasharray="26 52" strokeDashoffset={-52} />
      </g>
    );
  },
  patch: ([a, b, c]) => (
    <>
      <rect x={34} y={52} width={92} height={92} rx={5} fill={b} transform="rotate(-9 80 98)" />
      <path d="M48 74 112 126M54 122 106 68" stroke={a} strokeWidth={2} strokeDasharray="6 5" transform="rotate(-9 80 98)" />
      <circle cx={136} cy={120} r={37} fill={c} />
      <circle cx={136} cy={120} r={17} fill={a} />
      <circle cx={136} cy={120} r={17} fill="none" stroke={SPAR} strokeOpacity={0.3} strokeWidth={2} />
      <path d="M170 134 188 170H160L166 142Z" fill={c} />
    </>
  ),
};
