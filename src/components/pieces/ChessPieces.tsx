import type { Color, PieceSymbol } from 'chess.js';

interface PieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * Crisp Neo-Staunton vector SVG chess pieces designed for sharp legibility
 * across all board themes (green, wood, ice, slate).
 */
export function ChessPiece({ type, color, className = 'w-full h-full' }: PieceProps) {
  const isWhite = color === 'w';
  const fill = isWhite ? '#f8f9fa' : '#262523';
  const fillAccent = isWhite ? '#dfe3e8' : '#3a3835';
  const stroke = isWhite ? '#1e1d1b' : '#11100f';
  const detail = isWhite ? '#1e1d1b' : '#d4d4d8';
  const highlight = isWhite ? '#ffffff' : '#57534e';

  switch (type) {
    case 'p':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label={`${color} pawn`}>
          <g stroke={stroke} strokeWidth="4.2" strokeLinejoin="round" strokeLinecap="round">
            <path d="M26 84 H74 C74 75 68 70 62 67 L58 51 C61 48 63 44 63 40 C63 32 57 27 50 27 C43 27 37 32 37 40 C37 44 39 48 42 51 L38 67 C32 70 26 75 26 84 Z" fill={fill} />
            <circle cx="50" cy="28" r="12" fill={fill} />
            <ellipse cx="50" cy="45" rx="14" ry="4" fill={fillAccent} />
            <path d="M23 86 H77" strokeWidth="4.5" />
          </g>
          <path d="M44 22 C41 24 41 29 42 32" stroke={highlight} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.65" />
          <path d="M42 56 L39 69" stroke={highlight} strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.45" />
        </svg>
      );

    case 'r':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label={`${color} rook`}>
          <g stroke={stroke} strokeWidth="4.2" strokeLinejoin="round" strokeLinecap="round">
            <path d="M24 85 H76 L72 74 H28 Z" fill={fillAccent} />
            <path d="M31 74 L34 39 H66 L69 74 Z" fill={fill} />
            <path d="M25 20 H35 V28 H44 V20 H56 V28 H65 V20 H75 V34 L67 41 H33 L25 34 Z" fill={fill} />
            <path d="M33 41 H67" strokeWidth="3.5" />
            <path d="M29 74 H71" strokeWidth="3.5" />
            <path d="M22 86 H78" strokeWidth="4.5" />
          </g>
          <path d="M39 45 L38 69" stroke={highlight} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.48" />
          <rect x="44" y="50" width="12" height="14" rx="2" fill={fillAccent} opacity="0.45" />
        </svg>
      );

    case 'n':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label={`${color} knight`}>
          <g stroke={stroke} strokeWidth="4.2" strokeLinejoin="round" strokeLinecap="round">
            <path d="M24 85 H76 L73 74 H27 Z" fill={fillAccent} />
            <path
              d="M32 74 C31 61 39 54 44 47 C38 47 31 52 27 52 C22 52 19 46 21 41 C24 34 30 29 37 25 L35 16 L46 22 C49 21 53 20 57 20 C70 20 77 32 77 48 C77 59 73 67 69 74 Z"
              fill={fill}
            />
            <path d="M57 20 C67 27 71 42 66 74" fill="none" stroke={detail} strokeWidth="2.8" opacity="0.5" />
            <circle cx="38" cy="34" r="2.7" fill={detail} stroke="none" />
            <path d="M25 44 C26 43 27 43 28 44" stroke={detail} strokeWidth="2.5" fill="none" />
            <path d="M22 86 H78" strokeWidth="4.5" />
          </g>
          <path d="M52 26 C62 31 66 44 63 60" stroke={highlight} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.42" />
        </svg>
      );

    case 'b':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label={`${color} bishop`}>
          <g stroke={stroke} strokeWidth="4.2" strokeLinejoin="round" strokeLinecap="round">
            <path d="M24 85 H76 L72 74 H28 Z" fill={fillAccent} />
            <path d="M35 74 L38 56 C30 50 28 38 35 28 C41 21 46 18 50 18 C54 18 59 21 65 28 C72 38 70 50 62 56 L65 74 Z" fill={fill} />
            <circle cx="50" cy="14" r="5.5" fill={fill} />
            <path d="M41 56 H59" stroke={detail} strokeWidth="3.2" />
            <path d="M50 32 V46 M43 39 H57" stroke={detail} strokeWidth="3.2" />
            <path d="M56 26 L48 34" stroke={stroke} strokeWidth="3" />
            <path d="M22 86 H78" strokeWidth="4.5" />
          </g>
          <path d="M41 28 C36 35 36 44 40 49" stroke={highlight} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.52" />
        </svg>
      );

    case 'q':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label={`${color} queen`}>
          <g stroke={stroke} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
            <path d="M24 85 H76 L72 74 H28 Z" fill={fillAccent} />
            <path
              d="M29 74 L21 34 L36 51 L38 25 L50 48 L62 25 L64 51 L79 34 L71 74 Z"
              fill={fill}
            />
            <circle cx="19" cy="30" r="5.2" fill={fill} />
            <circle cx="37" cy="21" r="5.2" fill={fill} />
            <circle cx="50" cy="17" r="5.6" fill={fill} />
            <circle cx="63" cy="21" r="5.2" fill={fill} />
            <circle cx="81" cy="30" r="5.2" fill={fill} />
            <path d="M29 66 Q50 58 71 66" fill="none" stroke={detail} strokeWidth="3" />
            <path d="M22 86 H78" strokeWidth="4.5" />
          </g>
          <path d="M35 60 L31 44" stroke={highlight} strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.48" />
        </svg>
      );

    case 'k':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label={`${color} king`}>
          <g stroke={stroke} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
            <path d="M50 11 V28 M42 18 H58" strokeWidth="4.8" />
            <path d="M24 85 H76 L72 74 H28 Z" fill={fillAccent} />
            <path
              d="M31 74 L22 50 C19 39 27 30 37 32 C43 33 47 38 50 43 C53 38 57 33 63 32 C73 30 81 39 78 50 L69 74 Z"
              fill={fill}
            />
            <path d="M50 43 V31 C50 27 50 25 50 24" stroke={stroke} strokeWidth="3.8" />
            <path d="M30 66 Q50 58 70 66" fill="none" stroke={detail} strokeWidth="3" />
            <path d="M33 58 Q50 51 67 58" fill="none" stroke={detail} strokeWidth="2.4" opacity="0.6" />
            <path d="M22 86 H78" strokeWidth="4.5" />
          </g>
          <path d="M33 38 C28 40 27 48 30 56" stroke={highlight} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.5" />
        </svg>
      );
  }
}

export function MiniPieceIcon({ type, color }: { type: PieceSymbol; color: Color }) {
  return (
    <span className="inline-block h-4 w-4 -mr-1.5 opacity-90 drop-shadow-sm">
      <ChessPiece type={type} color={color} />
    </span>
  );
}
