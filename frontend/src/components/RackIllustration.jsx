// Line illustration of a pallet rack with tagged boxes, used on the login page.
const UPRIGHTS = [40, 190, 340, 490];
const BEAMS = [150, 280, 410, 540];
// boxes[level][bay] -> list of { w, h, tag }
const BOXES = [
  [[{ w: 60, h: 50 }, { w: 62, h: 38, tag: true }], [{ w: 100, h: 58, tag: true }], [{ w: 46, h: 44 }, { w: 70, h: 56 }]],
  [[{ w: 84, h: 76, tag: true }, { w: 44, h: 46 }], [{ w: 58, h: 60 }, { w: 64, h: 80 }], [{ w: 112, h: 62, tag: true }]],
  [[{ w: 48, h: 56 }, { w: 76, h: 70 }], [{ w: 120, h: 84, tag: true }], [{ w: 60, h: 50, tag: true }, { w: 56, h: 64 }]],
  [[{ w: 130, h: 92 }], [{ w: 62, h: 70 }, { w: 60, h: 50, tag: true }], [{ w: 86, h: 96, tag: true }, { w: 44, h: 40 }]],
];

export default function RackIllustration({ className = "" }) {
  const steel = "#2E6472";
  const line = "#4FB3BD";

  return (
    <svg viewBox="0 0 530 580" className={className} role="img" aria-label="Warehouse shelving with labelled boxes">
      {UPRIGHTS.map((x) => (
        <rect key={x} x={x - 3} y="60" width="6" height="490" rx="2" fill={steel} />
      ))}
      {BEAMS.map((y) => (
        <rect key={y} x="37" y={y} width="456" height="7" rx="2" fill={steel} />
      ))}

      {BOXES.map((bays, level) =>
        bays.map((boxes, bay) => {
          let x = UPRIGHTS[bay] + 11;
          return boxes.map((b, i) => {
            const bx = x;
            const by = BEAMS[level] - 3 - b.h;
            x += b.w + 8;
            return (
              <g key={`${level}-${bay}-${i}`}>
                <rect x={bx} y={by} width={b.w} height={b.h} rx="4" fill="#173F4A" stroke={line} strokeWidth="1.5" />
                <path d={`M${bx} ${by + b.h * 0.26}H${bx + b.w}`} stroke={line} strokeOpacity="0.45" strokeWidth="1.5" />
                {b.tag && (
                  <g>
                    <circle cx={bx + 12} cy={by + b.h - 12} r="4.5" fill="none" stroke="#F2A900" strokeWidth="2.5" />
                    <path
                      d={`M${bx + 24} ${by + b.h - 12}H${bx + Math.max(34, b.w - 12)}`}
                      stroke={line}
                      strokeOpacity="0.55"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </g>
            );
          });
        })
      )}
      <path d="M20 556H510" stroke={line} strokeOpacity="0.35" strokeWidth="1.5" />
    </svg>
  );
}
