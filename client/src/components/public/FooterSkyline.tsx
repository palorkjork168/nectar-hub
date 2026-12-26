/* A drawing of Cambodia for the foot of every public page: Angkor Wat at sunrise between
   the Independence Monument and the Royal Palace, with the river in front. */

const range = (count: number) => Array.from({ length: count }, (_, index) => index);

/** A tower of Angkor: tiers that swell and close like a lotus bud. */
function Prang({ x, base, width, height }: { x: number; base: number; width: number; height: number }) {
  const profile = [1, 1.04, 1.02, 0.95, 0.85, 0.72, 0.56, 0.38, 0.2];
  const tier = (height * 0.88) / profile.length;
  return (
    <g>
      {profile.map((size, index) => {
        const w = width * size;
        const y = base - tier * (index + 1);
        return (
          <g key={index}>
            <rect x={x - w / 2} y={y} width={w} height={tier + 1} fill={index % 2 ? "#c9753d" : "#d98549"} />
            <path d={`M${x - w / 2 - 3} ${y + tier * 0.45}L${x - w / 2 - 1} ${y - tier * 0.3}L${x - w / 2 + 5} ${y + tier * 0.45}zM${x + w / 2 + 3} ${y + tier * 0.45}L${x + w / 2 + 1} ${y - tier * 0.3}L${x + w / 2 - 5} ${y + tier * 0.45}z`} fill="#b9632f" />
          </g>
        );
      })}
      <path d={`M${x - 4} ${base - height * 0.87}L${x} ${base - height}L${x + 4} ${base - height * 0.87}z`} fill="#b9632f" />
      <path d={`M${x - width * 0.16} ${base}v${-tier * 1.5}q${width * 0.16} ${-tier * 0.9} ${width * 0.32} 0v${tier * 1.5}z`} fill="#7d3d1f" />
    </g>
  );
}

function AngkorWat() {
  return (
    <g>
      <Prang x={545} base={222} width={42} height={76} />
      <Prang x={895} base={222} width={42} height={76} />
      <Prang x={628} base={210} width={50} height={104} />
      <Prang x={812} base={210} width={50} height={104} />
      <Prang x={720} base={196} width={62} height={146} />
      <path d="M655 212V196H785V212z" fill="#c9753d" />
      <path d="M585 226V210H855V226z" fill="#d98549" />
      <path d="M490 262V226l10-8H940l10 8V262z" fill="#d98549" />
      <path d="M484 226H956v5H484zM580 208H860v4H580z" fill="#b9632f" />
      {range(24).map((index) => index !== 11 && index !== 12 && <rect key={index} x={499 + index * 18.7} y={236} width={8} height={26} fill="#8f4a26" />)}
      <path d="M694 262V216l26-18 26 18V262z" fill="#e39a5d" />
      <path d="M690 218l30-22 30 22-4 3-26-17-26 17z" fill="#b9632f" />
      <path d="M710 262V234q10-9 20 0V262z" fill="#7d3d1f" />
      <path d="M470 262H970v8H470z" fill="#b9632f" />
    </g>
  );
}

/** Tiers with upturned corners on an open base. */
function IndependenceMonument({ x }: { x: number }) {
  return (
    <g>
      <path d={`M${x - 62} 266v-9h124v9zM${x - 52} 258v-8h104v8z`} fill="#8e3324" />
      <path d={`M${x - 40} 250V196h80v54H${x + 17}V222q-17-19-34 0v28z`} fill="#b8452f" />
      {range(5).map((index) => {
        const w = 92 - index * 14;
        const y = 196 - index * 17;
        return (
          <g key={index}>
            <path d={`M${x - w / 2 - 6} ${y - 9}q5 6 8 6H${x + w / 2 - 2}q3 0 8-6l-3 13H${x - w / 2 - 3}z`} fill="#8e3324" />
            <rect x={x - w / 2 + 9} y={y - 15} width={w - 18} height={13} fill={index % 2 ? "#b8452f" : "#c9553a"} />
          </g>
        );
      })}
      <path d={`M${x - 11} 113q1-22 11-34q10 12 11 34z`} fill="#b8452f" />
    </g>
  );
}

/** One layer of a Khmer roof, with its ends curling up. */
function Roof({ x, y, half, height, fill }: { x: number; y: number; half: number; height: number; fill: string }) {
  return (
    <g>
      <path d={`M${x - half - 8} ${y - 7}Q${x - half + 2} ${y} ${x - half + 10} ${y - 5}Q${x - half * 0.62} ${y - height * 0.5} ${x - half * 0.55} ${y - height}H${x + half * 0.55}Q${x + half * 0.62} ${y - height * 0.5} ${x + half - 10} ${y - 5}Q${x + half - 2} ${y} ${x + half + 8} ${y - 7}L${x + half} ${y + 4}H${x - half}z`} fill={fill} />
      <path d={`M${x - half} ${y}H${x + half}v4H${x - half}z`} fill="#3f6b57" />
    </g>
  );
}

function RoyalPalace({ x }: { x: number }) {
  return (
    <g>
      <rect x={x - 112} y={216} width={224} height={46} fill="#fff6df" />
      {range(11).map((index) => <rect key={index} x={x - 106 + index * 20.4} y={222} width={9} height={40} rx={4} fill={index === 5 ? "#a9562c" : "#e6c98f"} />)}
      <Roof x={x} y={214} half={126} height={30} fill="#eeb13c" />
      <Roof x={x} y={187} half={82} height={26} fill="#f3c04f" />
      <Roof x={x} y={163} half={52} height={22} fill="#eeb13c" />
      <path d={`M${x - 24} 212L${x} 178L${x + 24} 212z`} fill="#fff6df" />
      <path d={`M${x - 15} 208L${x} 187L${x + 15} 208z`} fill="#d58a2a" />
      <path d={`M${x - 20} 142h40l-6-9h-28zM${x - 13} 133h26l-5-10h-16zM${x - 7} 123h14L${x} 72z`} fill="#d58a2a" />
      <path d={`M${x - 126} 262h252v7h-252z`} fill="#d9b678" />
    </g>
  );
}

function SugarPalm({ x, base, height }: { x: number; base: number; height: number }) {
  const top = base - height;
  return (
    <g>
      <path d={`M${x - 3} ${base}Q${x + 5} ${base - height / 2} ${x - 1.5} ${top}h4Q${x + 10} ${base - height / 2} ${x + 4} ${base}z`} fill="#8a5a35" />
      {range(11).map((index) => (
        <path key={index} d={`M${x} ${top}l-5-19 5-6 5 6z`} fill={index % 2 ? "#60753a" : "#7b8f45"} transform={`rotate(${-130 + index * 26} ${x} ${top})`} />
      ))}
    </g>
  );
}

function Shophouses({ x, colours }: { x: number; colours: string[] }) {
  return (
    <g>
      {colours.map((colour, index) => {
        const left = x + index * 34;
        const top = 198 + ((index * 13) % 22);
        return (
          <g key={index}>
            <rect x={left} y={top} width={34} height={266 - top} fill={colour} />
            <path d={`M${left - 2} ${top}l4-9h30l4 9z`} fill="#a9482f" />
            {range(2).map((row) => <path key={row} d={`M${left + 6} ${top + 9 + row * 17}h8v10h-8zM${left + 20} ${top + 9 + row * 17}h8v10h-8z`} fill="#7d3d1f" opacity=".55" />)}
            <path d={`M${left + 5} 266v-13h24v13z`} fill="#7d3d1f" />
          </g>
        );
      })}
    </g>
  );
}

function TukTuk() {
  return (
    <g className="skyline-tuktuk">
      <path d="M6 0q2-9 12-9h38q9 0 11 9z" fill="#b8452f" />
      <path d="M11 0h3v20h-3zM36 0h3v20h-3zM60 0h3v20h-3z" fill="#5b2c18" />
      <path d="M8 18h26v-5h5v5h27q5 1 5 8v5H8z" fill="#f0a93a" />
      <path d="M71 24h12l5-13h7v3h-5l4 17H71z" fill="#5b2c18" />
      <g fill="#33211a"><circle cx="21" cy="32" r="7" /><circle cx="56" cy="32" r="7" /><circle cx="92" cy="32" r="7" /></g>
      <g fill="#f6e6c6"><circle cx="21" cy="32" r="2.6" /><circle cx="56" cy="32" r="2.6" /><circle cx="92" cy="32" r="2.6" /></g>
    </g>
  );
}

export default function FooterSkyline() {
  return (
    <svg className="footer-skyline" viewBox="0 0 1440 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <circle cx="720" cy="172" r="138" fill="#ffd45e" opacity=".75" />
      <g className="skyline-clouds" fill="#fff" opacity=".85">
        <path d="M250 74q4-15 20-13 8-15 25-9 14-8 22 6 17-2 18 16z" /><path d="M1010 56q4-12 17-10 8-13 22-7 12-6 18 5 14-1 15 12z" /><path d="M520 46q3-10 14-8 7-10 18-6 10-4 15 5 12 0 12 9z" />
      </g>
      {/* Phnom Penh's newer towers, far off */}
      <g fill="#f3b98c" opacity=".6">
        <path d="M58 266V118q26-34 46-30V266zM116 266V150h36V266zM164 266V178h28V266zM420 266V164h30V266zM456 266V186h26V266zM960 266V170h28V266zM1230 266V132h38V266zM1276 266V96q24 6 34 34V266zM1318 266V168h40V266zM1366 266V146h34V266z" />
      </g>
      <Shophouses x={-20} colours={["#f6d9a4", "#f1b98d", "#fbe9c8", "#eec27c"]} />
      <Shophouses x={1300} colours={["#fbe9c8", "#f1b98d", "#f6d9a4", "#eec27c", "#f1b98d"]} />
      <SugarPalm x={148} base={266} height={104} /><SugarPalm x={184} base={266} height={74} />
      <IndependenceMonument x={300} />
      <SugarPalm x={412} base={266} height={92} /><SugarPalm x={452} base={266} height={122} />
      <AngkorWat />
      <SugarPalm x={994} base={266} height={126} /><SugarPalm x={1268} base={266} height={96} />
      <RoyalPalace x={1130} />
      <path d="M0 264H1440V286H0z" fill="#9aa356" />
      <g transform="translate(180 243)"><TukTuk /></g>
      <path d="M0 282q60-7 120 0t120 0 120 0 120 0 120 0 120 0 120 0 120 0 120 0 120 0 120 0 120 0V330H0z" fill="#e8925a" />
      <g className="skyline-water" fill="none" stroke="#ffe3b0" strokeWidth="2.5" strokeLinecap="round" opacity=".8">
        <path d="M80 300h70M260 316h46M470 301h90M650 314h140M690 300h60M900 304h60M1050 318h90M1240 302h80M1370 316h40" />
      </g>
      <g className="skyline-boat">
        <path d="M0 0q8 15 26 15h70q20 0 32-19-16 7-34 7H30Q12 3 0 0z" fill="#5b2c18" />
        <path d="M38 3q2-19 24-19t24 19z" fill="#f0a93a" />
        <path d="M107 2v-21q0-6 5-6t5 6V2z" fill="#b8452f" /><circle cx="112" cy="-30" r="5" fill="#6b3a22" /><path d="M101-32l11-9 11 9z" fill="#f6e6c6" />
        <path d="M100-24l34 40" stroke="#5b2c18" strokeWidth="2.5" />
      </g>
    </svg>
  );
}
