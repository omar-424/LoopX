import React from 'react';

const CASE_METALS = {
  'Rose Gold': { light: '#E8C4A0', mid: '#D4A574', dark: '#9B6B3F' },
  'Platinum': { light: '#F2F2F2', mid: '#D4D4D4', dark: '#7A7A7A' },
  'Yellow Gold': { light: '#F3DA7A', mid: '#D9B84A', dark: '#8A6C1E' },
  'Blackened Steel': { light: '#4A4A4A', mid: '#2A2A2A', dark: '#0E0E0E' }
};

const DIALS = {
  'Obsidian Black': { bg: '#0A0A0A', accent: '#C9A84C', ring: '#1E1E1E', sub: '#161616' },
  'Ivory Silk': { bg: '#F2EBDC', accent: '#8B6F2E', ring: '#E2D8C2', sub: '#E8DEC6' },
  'Midnight Blue': { bg: '#0F2547', accent: '#C9A84C', ring: '#1B3A6B', sub: '#15305A' },
  'Emerald Green': { bg: '#0E3A2E', accent: '#D4B568', ring: '#17543F', sub: '#124A38' }
};

const STRAPS = {
  'Italian Calfskin': { type: 'leather', color: '#3E2617', stitch: '#C9A84C' },
  'Alligator Leather': { type: 'gator', color: '#1A1512', stitch: '#7A6530' },
  'Brushed Bracelet': { type: 'bracelet', color: null, stitch: null },
  'Woven Gold Mesh': { type: 'mesh', color: '#C9A84C', stitch: null }
};

const SIZE_SCALE = { '38mm': 0.86, '40mm': 0.93, '42mm': 1.0, '44mm': 1.07 };

const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

const renderClassic = ({ dial, uid, accent }) => (
  <>
    <circle cx="150" cy="260" r="92" fill={`url(#case-${uid})`} />
    <circle cx="150" cy="260" r="82" fill={`url(#bezel-${uid})`} />
    <circle cx="150" cy="260" r="72" fill={`url(#dial-${uid})`} />
    {ROMAN.map((num, i) => {
      const angle = (i * 30 - 90) * (Math.PI / 180);
      const x = 150 + Math.cos(angle) * 58;
      const y = 260 + Math.sin(angle) * 58 + 3.5;
      return (
        <text key={`rn-${i}`} x={x} y={y} textAnchor="middle" fontFamily="'Playfair Display', serif" fontSize="10" fill={accent}>
          {num}
        </text>
      );
    })}
    <line x1="150" y1="260" x2="150" y2="218" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
    <line x1="150" y1="260" x2="182" y2="260" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="150" cy="260" r="3" fill={accent} />
  </>
);

const renderSubSeconds = ({ dial, uid, accent }) => (
  <>
    <circle cx="150" cy="260" r="92" fill={`url(#case-${uid})`} />
    <circle cx="150" cy="260" r="82" fill={`url(#bezel-${uid})`} />
    <circle cx="150" cy="260" r="72" fill={`url(#dial-${uid})`} />
    {[...Array(60)].map((_, i) => {
      const angle = (i * 6 - 90) * (Math.PI / 180);
      return (
        <line
          key={`min-${i}`}
          x1={150 + Math.cos(angle) * (i % 5 === 0 ? 62 : 66)}
          y1={260 + Math.sin(angle) * (i % 5 === 0 ? 62 : 66)}
          x2={150 + Math.cos(angle) * 68}
          y2={260 + Math.sin(angle) * 68}
          stroke={accent}
          strokeWidth={i % 5 === 0 ? 2 : 0.6}
          opacity={i % 5 === 0 ? 1 : 0.6}
        />
      );
    })}
    <circle cx="150" cy="294" r="16" fill={dial.sub} stroke={accent} strokeWidth="0.8" />
    {[...Array(12)].map((_, i) => {
      const a = (i * 30 - 90) * (Math.PI / 180);
      return (
        <line key={`ss-${i}`} x1={150 + Math.cos(a) * 12} y1={294 + Math.sin(a) * 12} x2={150 + Math.cos(a) * 14} y2={294 + Math.sin(a) * 14} stroke={accent} strokeWidth="0.8" />
      );
    })}
    <line x1="150" y1="294" x2="156" y2="286" stroke={accent} strokeWidth="1" />
    <line x1="150" y1="260" x2="150" y2="222" stroke={accent} strokeWidth="3" strokeLinecap="round" />
    <line x1="150" y1="260" x2="184" y2="260" stroke={accent} strokeWidth="2" strokeLinecap="round" />
    <circle cx="150" cy="260" r="3" fill={accent} />
  </>
);

const renderDiver = ({ metal, dial, uid, accent }) => (
  <>
    <circle cx="150" cy="260" r="94" fill={metal.dark} />
    <circle cx="150" cy="260" r="92" fill={`url(#case-${uid})`} />
    {[...Array(60)].map((_, i) => {
      const a = (i * 6 - 90) * (Math.PI / 180);
      return (
        <line key={`bz-${i}`} x1={150 + Math.cos(a) * 86} y1={260 + Math.sin(a) * 86} x2={150 + Math.cos(a) * 92} y2={260 + Math.sin(a) * 92} stroke={metal.dark} strokeWidth={i % 5 === 0 ? 1.6 : 0.6} opacity="0.7" />
      );
    })}
    <circle cx="150" cy="176" r="3" fill="#7FDFB5" />
    <circle cx="150" cy="260" r="78" fill={metal.mid} />
    <circle cx="150" cy="260" r="72" fill={dial.bg} />
    {[...Array(12)].map((_, i) => {
      const a = (i * 30 - 90) * (Math.PI / 180);
      const x = 150 + Math.cos(a) * 60;
      const y = 260 + Math.sin(a) * 60;
      if (i === 0) {
        return <polygon key={`lm-${i}`} points={`${x},${y - 6} ${x - 5},${y + 4} ${x + 5},${y + 4}`} fill="#E8E4C8" stroke={accent} strokeWidth="0.6" />;
      }
      return <circle key={`lm-${i}`} cx={x} cy={y} r={i % 3 === 0 ? 4 : 3} fill="#E8E4C8" stroke={accent} strokeWidth="0.5" />;
    })}
    <rect x="147" y="200" width="6" height="62" fill="#E8E4C8" stroke={accent} strokeWidth="0.6" />
    <line x1="150" y1="260" x2="186" y2="260" stroke="#E8E4C8" strokeWidth="3" strokeLinecap="square" />
    <line x1="150" y1="260" x2="150" y2="302" stroke="#E54B4B" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="150" cy="260" r="4" fill={accent} />
  </>
);

const renderCushion = ({ uid, accent }) => (
  <>
    <rect x="58" y="168" width="184" height="184" rx="34" ry="34" fill={`url(#case-${uid})`} />
    <rect x="68" y="178" width="164" height="164" rx="28" ry="28" fill={`url(#bezel-${uid})`} />
    <rect x="80" y="190" width="140" height="140" rx="22" ry="22" fill={`url(#dial-${uid})`} />
    {[...Array(12)].map((_, i) => {
      const a = (i * 30 - 90) * (Math.PI / 180);
      return (
        <line
          key={`cm-${i}`}
          x1={150 + Math.cos(a) * 58}
          y1={260 + Math.sin(a) * 58}
          x2={150 + Math.cos(a) * 64}
          y2={260 + Math.sin(a) * 64}
          stroke={accent}
          strokeWidth={i % 3 === 0 ? 3 : 1.4}
          strokeLinecap="round"
        />
      );
    })}
    <line x1="150" y1="260" x2="150" y2="214" stroke={accent} strokeWidth="3" strokeLinecap="round" />
    <line x1="150" y1="260" x2="188" y2="260" stroke={accent} strokeWidth="2" strokeLinecap="round" />
    <circle cx="150" cy="260" r="3.5" fill={accent} />
  </>
);

const renderChronograph = ({ metal, dial, uid, accent }) => (
  <>
    <rect x="212" y="232" width="14" height="8" rx="2" fill={`url(#case-${uid})`} stroke={metal.dark} strokeWidth="0.6" />
    <rect x="212" y="282" width="14" height="8" rx="2" fill={`url(#case-${uid})`} stroke={metal.dark} strokeWidth="0.6" />
    <circle cx="150" cy="260" r="92" fill={`url(#case-${uid})`} />
    <circle cx="150" cy="260" r="82" fill={`url(#bezel-${uid})`} />
    <circle cx="150" cy="260" r="72" fill={`url(#dial-${uid})`} />
    {[...Array(60)].map((_, i) => {
      const a = (i * 6 - 90) * (Math.PI / 180);
      return <line key={`tch-${i}`} x1={150 + Math.cos(a) * 74} y1={260 + Math.sin(a) * 74} x2={150 + Math.cos(a) * 80} y2={260 + Math.sin(a) * 80} stroke={metal.dark} strokeWidth={i % 5 === 0 ? 1.2 : 0.5} opacity="0.8" />;
    })}
    {[
      { cx: 180, cy: 260, hx: 186, hy: 263 },
      { cx: 120, cy: 260, hx: 115, hy: 256 },
      { cx: 150, cy: 290, hx: 150, hy: 284 }
    ].map((sd, idx) => (
      <g key={`sd-${idx}`}>
        <circle cx={sd.cx} cy={sd.cy} r="14" fill={dial.sub} stroke={accent} strokeWidth="0.8" />
        {[...Array(12)].map((_, i) => {
          const a = (i * 30 - 90) * (Math.PI / 180);
          return <line key={`sdt-${idx}-${i}`} x1={sd.cx + Math.cos(a) * 10} y1={sd.cy + Math.sin(a) * 10} x2={sd.cx + Math.cos(a) * 12} y2={sd.cy + Math.sin(a) * 12} stroke={accent} strokeWidth="0.5" />;
        })}
        <line x1={sd.cx} y1={sd.cy} x2={sd.hx} y2={sd.hy} stroke={accent} strokeWidth="0.9" />
      </g>
    ))}
    {[0, 1, 2, 4, 5, 7, 8, 10, 11].map((i) => {
      const a = (i * 30 - 90) * (Math.PI / 180);
      return <line key={`mk-${i}`} x1={150 + Math.cos(a) * 56} y1={260 + Math.sin(a) * 56} x2={150 + Math.cos(a) * 66} y2={260 + Math.sin(a) * 66} stroke={accent} strokeWidth="2.2" strokeLinecap="round" />;
    })}
    <line x1="150" y1="260" x2="150" y2="218" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
    <line x1="150" y1="260" x2="180" y2="260" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
    <line x1="150" y1="260" x2="160" y2="232" stroke="#E54B4B" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="150" cy="260" r="3" fill={accent} />
  </>
);

const renderOctagon = ({ metal, uid, accent }) => {
  const octPath = 'M 82 212 L 108 186 L 192 186 L 218 212 L 218 308 L 192 334 L 108 334 L 82 308 Z';
  const innerPath = 'M 94 218 L 114 198 L 186 198 L 206 218 L 206 302 L 186 322 L 114 322 L 94 302 Z';
  return (
    <>
      <path d={octPath} fill={`url(#case-${uid})`} stroke={metal.dark} strokeWidth="0.8" />
      <path d={innerPath} fill={`url(#bezel-${uid})`} />
      {[[98, 218], [118, 198], [182, 198], [202, 218], [202, 302], [182, 322], [118, 322], [98, 302]].map(
        ([cx, cy], i) => (
          <g key={`sc-${i}`}>
            <circle cx={cx} cy={cy} r="3.2" fill={metal.dark} />
            <circle cx={cx} cy={cy} r="2.2" fill={metal.mid} />
            <line x1={cx - 2} y1={cy - 0.4} x2={cx + 2} y2={cy + 0.4} stroke={metal.dark} strokeWidth="0.6" />
          </g>
        )
      )}
      <circle cx="150" cy="260" r="62" fill={`url(#dial-${uid})`} />
      {[...Array(7)].map((_, row) =>
        [...Array(7)].map((__, col) => {
          const x = 114 + col * 12;
          const y = 224 + row * 12;
          const dx = x - 150;
          const dy = y - 260;
          if (Math.sqrt(dx * dx + dy * dy) > 56) return null;
          return <circle key={`tp-${row}-${col}`} cx={x} cy={y} r="0.8" fill={accent} opacity="0.28" />;
        })
      )}
      {[...Array(12)].map((_, i) => {
        const a = (i * 30 - 90) * (Math.PI / 180);
        return (
          <rect
            key={`om-${i}`}
            x={150 + Math.cos(a) * 54 - 1.5}
            y={260 + Math.sin(a) * 54 - 4}
            width="3"
            height="8"
            fill={accent}
            transform={`rotate(${i * 30}, ${150 + Math.cos(a) * 54}, ${260 + Math.sin(a) * 54})`}
          />
        );
      })}
      <line x1="150" y1="260" x2="150" y2="222" stroke={accent} strokeWidth="3.4" strokeLinecap="square" />
      <line x1="150" y1="260" x2="182" y2="260" stroke={accent} strokeWidth="2.4" strokeLinecap="square" />
      <circle cx="150" cy="260" r="3.5" fill={accent} />
    </>
  );
};

const renderSkeleton = ({ dial, uid, accent }) => (
  <>
    <circle cx="150" cy="260" r="92" fill={`url(#case-${uid})`} />
    <circle cx="150" cy="260" r="82" fill={`url(#bezel-${uid})`} />
    <circle cx="150" cy="260" r="72" fill={dial.bg} opacity="0.45" />
    <circle cx="150" cy="260" r="50" fill="none" stroke={accent} strokeWidth="1" opacity="0.6" />
    <circle cx="150" cy="260" r="38" fill="none" stroke={accent} strokeWidth="0.8" opacity="0.5" />
    <circle cx="130" cy="245" r="14" fill="none" stroke={accent} strokeWidth="0.8" opacity="0.75" />
    <circle cx="172" cy="275" r="11" fill="none" stroke={accent} strokeWidth="0.8" opacity="0.75" />
    <circle cx="168" cy="235" r="9" fill="none" stroke={accent} strokeWidth="0.8" opacity="0.6" />
    {[...Array(24)].map((_, i) => {
      const a = (i * 15) * (Math.PI / 180);
      return <line key={`gear-${i}`} x1={130 + Math.cos(a) * 14} y1={245 + Math.sin(a) * 14} x2={130 + Math.cos(a) * 17} y2={245 + Math.sin(a) * 17} stroke={accent} strokeWidth="0.6" opacity="0.75" />;
    })}
    {[...Array(18)].map((_, i) => {
      const a = (i * 20) * (Math.PI / 180);
      return <line key={`gear2-${i}`} x1={172 + Math.cos(a) * 11} y1={275 + Math.sin(a) * 11} x2={172 + Math.cos(a) * 14} y2={275 + Math.sin(a) * 14} stroke={accent} strokeWidth="0.6" opacity="0.75" />;
    })}
    <circle cx="150" cy="260" r="68" fill="none" stroke={accent} strokeWidth="0.6" opacity="0.5" />
    {[...Array(12)].map((_, i) => {
      const a = (i * 30 - 90) * (Math.PI / 180);
      return <line key={`skm-${i}`} x1={150 + Math.cos(a) * 62} y1={260 + Math.sin(a) * 62} x2={150 + Math.cos(a) * 70} y2={260 + Math.sin(a) * 70} stroke={accent} strokeWidth={i % 3 === 0 ? 2 : 1} />;
    })}
    <path d="M 150 260 L 147 230 L 150 214 L 153 230 Z" fill="none" stroke={accent} strokeWidth="1.4" />
    <path d="M 150 260 L 174 257 L 184 260 L 174 263 Z" fill="none" stroke={accent} strokeWidth="1.2" />
    <circle cx="150" cy="260" r="3" fill={accent} />
  </>
);

const renderTonneau = ({ metal, uid, accent }) => {
  const tonneau = 'M 78 184 Q 92 168 120 168 L 180 168 Q 208 168 222 184 Q 232 260 222 336 Q 208 352 180 352 L 120 352 Q 92 352 78 336 Q 68 260 78 184 Z';
  const inner = 'M 92 196 Q 104 184 124 184 L 176 184 Q 196 184 208 196 Q 216 260 208 324 Q 196 336 176 336 L 124 336 Q 104 336 92 324 Q 84 260 92 196 Z';
  const dialShape = 'M 102 208 Q 112 198 128 198 L 172 198 Q 188 198 198 208 Q 204 260 198 312 Q 188 322 172 322 L 128 322 Q 112 322 102 312 Q 96 260 102 208 Z';
  return (
    <>
      <path d={tonneau} fill={`url(#case-${uid})`} stroke={metal.dark} strokeWidth="0.8" />
      <path d={inner} fill={`url(#bezel-${uid})`} />
      <path d={dialShape} fill={`url(#dial-${uid})`} />
      {[{ num: '12', x: 150, y: 222 }, { num: '3', x: 188, y: 264 }, { num: '6', x: 150, y: 308 }, { num: '9', x: 112, y: 264 }].map((n) => (
        <text key={`tn-${n.num}`} x={n.x} y={n.y} textAnchor="middle" fontFamily="'Playfair Display', serif" fontSize="16" fontWeight="500" fill={accent}>
          {n.num}
        </text>
      ))}
      {[...Array(12)].map((_, i) => {
        if (i % 3 === 0) return null;
        const a = (i * 30 - 90) * (Math.PI / 180);
        return <circle key={`tdot-${i}`} cx={150 + Math.cos(a) * 52} cy={260 + Math.sin(a) * 52} r="1.6" fill={accent} />;
      })}
      <line x1="150" y1="260" x2="150" y2="228" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
      <line x1="150" y1="260" x2="180" y2="260" stroke={accent} strokeWidth="2" strokeLinecap="round" />
      <circle cx="150" cy="260" r="3" fill={accent} />
    </>
  );
};

const renderGMT = ({ metal, uid, accent }) => (
  <>
    <circle cx="150" cy="260" r="94" fill={metal.dark} />
    <circle cx="150" cy="260" r="92" fill={`url(#case-${uid})`} />
    {[...Array(24)].map((_, i) => {
      const a1 = (i * 15 - 90 - 7.5) * (Math.PI / 180);
      const a2 = (i * 15 - 90 + 7.5) * (Math.PI / 180);
      const isDay = i >= 6 && i < 18;
      const largeArc = 0;
      const ro = 90;
      const ri = 80;
      const x1o = 150 + Math.cos(a1) * ro;
      const y1o = 260 + Math.sin(a1) * ro;
      const x2o = 150 + Math.cos(a2) * ro;
      const y2o = 260 + Math.sin(a2) * ro;
      const x1i = 150 + Math.cos(a1) * ri;
      const y1i = 260 + Math.sin(a1) * ri;
      const x2i = 150 + Math.cos(a2) * ri;
      const y2i = 260 + Math.sin(a2) * ri;
      return (
        <path
          key={`gmt-${i}`}
          d={`M ${x1i} ${y1i} A ${ri} ${ri} 0 ${largeArc} 1 ${x2i} ${y2i} L ${x2o} ${y2o} A ${ro} ${ro} 0 ${largeArc} 0 ${x1o} ${y1o} Z`}
          fill={isDay ? accent : metal.dark}
          opacity={isDay ? 0.8 : 0.95}
        />
      );
    })}
    <circle cx="150" cy="260" r="76" fill={`url(#bezel-${uid})`} />
    <circle cx="150" cy="260" r="70" fill={`url(#dial-${uid})`} />
    {[...Array(12)].map((_, i) => (
      <rect key={`gmtm-${i}`} x={-2} y={-58} width="4" height="10" rx="1" fill={accent} transform={`translate(150 260) rotate(${i * 30})`} />
    ))}
    <line x1="150" y1="260" x2="178" y2="240" stroke="#C94A4A" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="178" cy="240" r="2" fill="#C94A4A" />
    <line x1="150" y1="260" x2="150" y2="218" stroke={accent} strokeWidth="3" strokeLinecap="round" />
    <line x1="150" y1="260" x2="182" y2="260" stroke={accent} strokeWidth="2" strokeLinecap="round" />
    <line x1="150" y1="260" x2="150" y2="296" stroke="#E54B4B" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="150" cy="260" r="3.5" fill={accent} />
  </>
);

const STYLE_RENDERERS = {
  classic: renderClassic,
  subseconds: renderSubSeconds,
  diver: renderDiver,
  cushion: renderCushion,
  chronograph: renderChronograph,
  octagon: renderOctagon,
  skeleton: renderSkeleton,
  tonneau: renderTonneau,
  gmt: renderGMT
};

const STYLE_CROWN = {
  octagon: { x: 218, y: 252, w: 10, h: 16 },
  tonneau: { x: 222, y: 252, w: 12, h: 16 }
};

function WatchPreview({ customization, styleId = 'classic' }) {
  const metal = CASE_METALS[customization.caseMetal] || CASE_METALS['Rose Gold'];
  const dial = DIALS[customization.dial] || DIALS['Obsidian Black'];
  const strap = STRAPS[customization.strap] || STRAPS['Italian Calfskin'];
  const scale = SIZE_SCALE[customization.size] || 1;
  const renderHead = STYLE_RENDERERS[styleId] || renderClassic;
  const accent = dial.accent;

  const strapFill = strap.type === 'bracelet' ? metal.mid : strap.color;
  const strapStroke = strap.type === 'bracelet' ? metal.dark : '#000';
  const uid = `${styleId}-${customization.caseMetal}-${customization.dial}-${customization.strap}`.replace(/\s+/g, '-');
  const crown = STYLE_CROWN[styleId] || { x: 212, y: 250, w: 16, h: 20 };

  return (
    <div className="watch-preview-stage">
      <svg viewBox="0 0 300 520" className="watch-svg" style={{ transform: `scale(${scale})` }}>
        <defs>
          <radialGradient id={`case-${uid}`} cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor={metal.light} />
            <stop offset="55%" stopColor={metal.mid} />
            <stop offset="100%" stopColor={metal.dark} />
          </radialGradient>
          <radialGradient id={`bezel-${uid}`} cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor={metal.light} stopOpacity="0.9" />
            <stop offset="100%" stopColor={metal.dark} />
          </radialGradient>
          <radialGradient id={`dial-${uid}`} cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor={dial.ring} />
            <stop offset="100%" stopColor={dial.bg} />
          </radialGradient>
          <linearGradient id={`strap-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strapFill} stopOpacity="0.75" />
            <stop offset="50%" stopColor={strapFill} />
            <stop offset="100%" stopColor={strapFill} stopOpacity="0.7" />
          </linearGradient>
          <linearGradient id={`mesh-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={metal.dark} />
            <stop offset="50%" stopColor={metal.light} />
            <stop offset="100%" stopColor={metal.dark} />
          </linearGradient>
          <pattern id={`gator-${uid}`} x="0" y="0" width="14" height="12" patternUnits="userSpaceOnUse">
            <rect width="14" height="12" fill={strap.color} />
            <path d="M 0 0 Q 7 6 14 0 M 0 12 Q 7 6 14 12" stroke="#000" strokeOpacity="0.45" strokeWidth="0.8" fill="none" />
          </pattern>
          <pattern id={`mesh-pat-${uid}`} x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill={metal.mid} />
            <path d="M 0 3 L 6 3 M 3 0 L 3 6" stroke={metal.dark} strokeWidth="0.6" />
          </pattern>
          <pattern id={`brac-${uid}`} x="0" y="0" width="24" height="16" patternUnits="userSpaceOnUse">
            <rect width="24" height="16" fill={`url(#mesh-${uid})`} />
            <rect x="0" y="0" width="24" height="1.2" fill={metal.dark} opacity="0.55" />
            <rect x="0" y="15" width="24" height="1" fill={metal.dark} opacity="0.4" />
          </pattern>
          <filter id={`sh-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="3" />
            <feOffset dx="0" dy="4" result="off" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.55" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {strap.type === 'bracelet' ? (
          <>
            <rect x="110" y="20" width="80" height="160" rx="6" fill={`url(#brac-${uid})`} stroke={metal.dark} strokeWidth="1" />
            <rect x="110" y="340" width="80" height="160" rx="6" fill={`url(#brac-${uid})`} stroke={metal.dark} strokeWidth="1" />
            {[...Array(8)].map((_, i) => (
              <line key={`bl-top-${i}`} x1="110" y1={30 + i * 20} x2="190" y2={30 + i * 20} stroke={metal.dark} strokeOpacity="0.5" strokeWidth="0.8" />
            ))}
            {[...Array(8)].map((_, i) => (
              <line key={`bl-bot-${i}`} x1="110" y1={350 + i * 20} x2="190" y2={350 + i * 20} stroke={metal.dark} strokeOpacity="0.5" strokeWidth="0.8" />
            ))}
          </>
        ) : strap.type === 'mesh' ? (
          <>
            <rect x="110" y="20" width="80" height="160" rx="8" fill={`url(#mesh-pat-${uid})`} stroke="#000" strokeOpacity="0.6" strokeWidth="1" />
            <rect x="110" y="340" width="80" height="160" rx="8" fill={`url(#mesh-pat-${uid})`} stroke="#000" strokeOpacity="0.6" strokeWidth="1" />
          </>
        ) : strap.type === 'gator' ? (
          <>
            <rect x="108" y="20" width="84" height="160" rx="12" fill={`url(#gator-${uid})`} stroke="#000" strokeWidth="1" />
            <rect x="108" y="340" width="84" height="160" rx="12" fill={`url(#gator-${uid})`} stroke="#000" strokeWidth="1" />
          </>
        ) : (
          <>
            <rect x="108" y="20" width="84" height="160" rx="12" fill={`url(#strap-${uid})`} stroke={strapStroke} strokeWidth="1" />
            <line x1="116" y1="30" x2="116" y2="175" stroke={strap.stitch} strokeWidth="1" strokeDasharray="3 3" />
            <line x1="184" y1="30" x2="184" y2="175" stroke={strap.stitch} strokeWidth="1" strokeDasharray="3 3" />
            <rect x="108" y="340" width="84" height="160" rx="12" fill={`url(#strap-${uid})`} stroke={strapStroke} strokeWidth="1" />
            <line x1="116" y1="345" x2="116" y2="490" stroke={strap.stitch} strokeWidth="1" strokeDasharray="3 3" />
            <line x1="184" y1="345" x2="184" y2="490" stroke={strap.stitch} strokeWidth="1" strokeDasharray="3 3" />
          </>
        )}

        {styleId !== 'tonneau' && styleId !== 'octagon' && (
          <g filter={`url(#sh-${uid})`}>
            <path d="M 88 185 L 88 230 Q 88 240 100 240 L 110 240 Q 105 210 110 180 Z" fill={`url(#case-${uid})`} />
            <path d="M 212 185 L 212 230 Q 212 240 200 240 L 190 240 Q 195 210 190 180 Z" fill={`url(#case-${uid})`} />
            <path d="M 88 335 L 88 290 Q 88 280 100 280 L 110 280 Q 105 310 110 340 Z" fill={`url(#case-${uid})`} />
            <path d="M 212 335 L 212 290 Q 212 280 200 280 L 190 280 Q 195 310 190 340 Z" fill={`url(#case-${uid})`} />
          </g>
        )}

        <rect x={crown.x} y={crown.y} width={crown.w} height={crown.h} rx="2" fill={`url(#case-${uid})`} stroke={metal.dark} strokeWidth="0.8" />
        {[...Array(4)].map((_, i) => (
          <rect key={`cr-${i}`} x={crown.x + 2} y={crown.y + 2 + i * 4} width={crown.w - 4} height="2" fill={metal.dark} opacity="0.6" />
        ))}

        <g filter={`url(#sh-${uid})`}>{renderHead({ metal, dial, uid, accent })}</g>

        {styleId !== 'skeleton' && styleId !== 'tonneau' && (
          <>
            <text x="150" y="240" textAnchor="middle" fontFamily="'Playfair Display', serif" fontSize="9" letterSpacing="3" fill={accent} opacity="0.9">
              LOOPX
            </text>
            <text x="150" y="250" textAnchor="middle" fontFamily="'Cormorant Garamond', serif" fontStyle="italic" fontSize="6" fill={accent} opacity="0.6">
              Genève
            </text>
          </>
        )}

        <ellipse cx="125" cy="230" rx="26" ry="14" fill="#FFFFFF" opacity="0.1" />
      </svg>
    </div>
  );
}

export default WatchPreview;
