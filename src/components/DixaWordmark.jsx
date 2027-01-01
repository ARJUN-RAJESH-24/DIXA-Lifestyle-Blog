import React, { useId } from "react";

/**
 * Arched 3D retro-glam white wordmark with bubblegum pink shadow inspired by DIXA Page 1 moodboard.
 */
export default function DixaWordmark({ text = "DIXA", pink = "#ef92ba", deepPink = "#db5c9d", className = "" }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const archId = `dixa-arch-${uid}`;
  const glowId = `dixa-glow-${uid}`;
  const clean = (text || "DIXA").toUpperCase();
  const isShort = clean.length <= 6;
  const vbWidth = isShort ? 520 : Math.max(600, clean.length * 76);

  return (
    <svg
      viewBox={`0 0 ${vbWidth} 150`}
      className={`w-full max-w-[260px] sm:max-w-[380px] md:max-w-[440px] 2xl:max-w-[520px] h-auto mx-auto select-none ${className}`}
      role="img"
      aria-label={clean}
    >
      <defs>
        <path
          id={archId}
          d={`M 30 112 Q ${vbWidth / 2} 66 ${vbWidth - 30} 112`}
          fill="none"
        />
        <filter id={glowId} x="-10%" y="-20%" width="120%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor={deepPink} floodOpacity="0.22" />
        </filter>
      </defs>

      <g filter={`url(#${glowId})`}>
        {/* Thick 3D pink extrusion layers */}
        {[12, 10, 8, 6, 4].map((offset) => (
          <g key={offset} transform={`translate(0, ${offset})`}>
            <text
              fontFamily="'Bodoni Moda', Georgia, serif"
              fontWeight="900"
              fontStyle="italic"
              fontSize={isShort ? "104" : "80"}
              letterSpacing={isShort ? "10" : "5"}
              fill={pink}
              stroke={pink}
              strokeWidth="12"
              strokeLinejoin="round"
              textAnchor="middle"
            >
              <textPath href={`#${archId}`} startOffset="50%" method="align" spacing="auto">
                {clean}
              </textPath>
            </text>
          </g>
        ))}

        {/* Front crisp pink outline */}
        <text
          fontFamily="'Bodoni Moda', Georgia, serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize={isShort ? "104" : "80"}
          letterSpacing={isShort ? "10" : "5"}
          fill={pink}
          stroke={pink}
          strokeWidth="10"
          strokeLinejoin="round"
          textAnchor="middle"
        >
          <textPath href={`#${archId}`} startOffset="50%">
            {clean}
          </textPath>
        </text>

        {/* Crisp white letterface */}
        <text
          fontFamily="'Bodoni Moda', Georgia, serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize={isShort ? "104" : "80"}
          letterSpacing={isShort ? "10" : "5"}
          fill="#ffffff"
          textAnchor="middle"
        >
          <textPath href={`#${archId}`} startOffset="50%">
            {clean}
          </textPath>
        </text>
      </g>
    </svg>
  );
}
