import { Chess, type Color, type Square } from 'chess.js';
import type { GambitDefinition, OpeningDefinition, VfxIntensity } from '../types/chess';

interface Point {
  x: number;
  y: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  drag: number;
  shape: 'circle' | 'spark' | 'diamond' | 'smoke' | 'shard' | 'confetti' | 'wisp' | 'chevron';
  rotation: number;
  vRot: number;
  glow?: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
  dashed?: boolean;
  delay?: number;
}

interface Beam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  color: string;
  coreColor: string;
  width: number;
  delay?: number;
}

interface LightningBolt {
  points: Point[];
  life: number;
  maxLife: number;
  color: string;
  width: number;
  delay?: number;
}

interface CrackLine {
  points: Point[];
  life: number;
  maxLife: number;
  color: string;
  width: number;
}

interface SpeedLine {
  angle: number;
  length: number;
  width: number;
  color: string;
  life: number;
  maxLife: number;
  innerRadius: number;
}

interface FloatingGlyph {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
  secondary: string;
  kind: 'crown' | 'flame' | 'fang' | 'sun' | 'crosshair' | 'rune' | 'eclipse' | 'ghost' | 'gear' | 'slash';
  scale: number;
}

interface VignetteFlash {
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export function squareToXY(
  square: Square,
  orientation: Color,
  boardSize: number
): Point {
  const file = square.charCodeAt(0) - 97; // 0..7 (a..h)
  const rank = parseInt(square[1], 10) - 1; // 0..7 (1..8)
  const sqSize = boardSize / 8;

  const col = orientation === 'w' ? file : 7 - file;
  const row = orientation === 'w' ? 7 - rank : rank;

  return {
    x: (col + 0.5) * sqSize,
    y: (row + 0.5) * sqSize,
  };
}

function buildLightningPoints(from: Point, to: Point, jitter: number, segments = 8): Point[] {
  const pts: Point[] = [from];
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const offset = (Math.random() - 0.5) * 2 * jitter * (1 - Math.abs(t - 0.5) * 0.6);
    pts.push({
      x: from.x + dx * t + nx * offset,
      y: from.y + dy * t + ny * offset,
    });
  }
  pts.push(to);
  return pts;
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * 60fps HTML5 Canvas VFX engine layered cleanly above the chessboard.
 * All effects anchor accurately to chess squares regardless of orientation or screen size.
 */
export class GambitVFXEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private boardSize = 512;
  private orientation: Color = 'w';
  private intensity: VfxIntensity = 'full';

  private particles: Particle[] = [];
  private rings: ShockRing[] = [];
  private beams: Beam[] = [];
  private bolts: LightningBolt[] = [];
  private cracks: CrackLine[] = [];
  private speedLines: SpeedLine[] = [];
  private glyphs: FloatingGlyph[] = [];
  private vignettes: VignetteFlash[] = [];

  private rafId: number | null = null;
  private lastTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D context for GambitVFXEngine');
    }
    this.ctx = context;
  }

  configure(boardSize: number, orientation: Color, intensity: VfxIntensity): void {
    this.orientation = orientation;
    this.intensity = intensity;
    if (boardSize > 0 && boardSize !== this.boardSize) {
      this.resize(boardSize);
    }
  }

  resize(boardSize: number): void {
    this.boardSize = boardSize;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(boardSize * dpr);
    this.canvas.height = Math.round(boardSize * dpr);
    this.canvas.style.width = `${boardSize}px`;
    this.canvas.style.height = '100%';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private ensureRunning(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  clear(): void {
    this.particles = [];
    this.rings = [];
    this.beams = [];
    this.bolts = [];
    this.cracks = [];
    this.speedLines = [];
    this.glyphs = [];
    this.vignettes = [];
    this.ctx.clearRect(0, 0, this.boardSize, this.boardSize);
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.clear();
  }

  project?: (square:Square,size:number)=>Point|undefined

  private pt(square: Square): Point {
    const projected=this.project?.(square,this.boardSize)
    if(projected)return projected
    return squareToXY(square, this.orientation, this.boardSize);
  }

  private get scaleFactor(): number {
    return this.intensity === 'subtle' ? 0.42 : 1;
  }

  // ===================== STANDARD TACTICAL EFFECTS =====================

  triggerCapture(square: Square, capturedColor: Color, isHeavy = false): void {
    if (this.intensity === 'off') return;
    const p = this.pt(square);
    const sq = this.boardSize / 8;
    const primary = capturedColor === 'w' ? '#f8fafc' : '#334155';
    const accent = isHeavy ? '#facc15' : capturedColor === 'w' ? '#fde68a' : '#f97316';
    const count = Math.round(
      this.intensity === 'subtle' ? 8 : isHeavy ? 38 : 20
    );

    this.rings.push({
      x: p.x,
      y: p.y,
      radius: sq * 0.12,
      maxRadius: sq * (isHeavy ? 1.55 : 0.78),
      life: 0,
      maxLife: isHeavy ? 0.52 : 0.34,
      color: accent,
      lineWidth: isHeavy ? 4.5 : 2.5,
    });

    if (isHeavy && this.intensity === 'full') {
      this.rings.push({
        x: p.x,
        y: p.y,
        radius: sq * 0.2,
        maxRadius: sq * 2.2,
        life: 0,
        maxLife: 0.65,
        color: '#f97316',
        lineWidth: 2.5,
        dashed: true,
        delay: 0.08,
      });
      this.vignettes.push({ color: '#f97316', alpha: 0.22, life: 0, maxLife: 0.45 });
      this.spawnSpeedLines('#fef08a', 14, 0.38);
    }

    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(sq * 1.2, sq * (isHeavy ? 5.6 : 3.9));
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: rand(isHeavy ? 3.5 : 2.5, isHeavy ? 7.5 : 5.5),
        alpha: 1,
        life: 0,
        maxLife: rand(0.3, isHeavy ? 0.85 : 0.58),
        color: i % 3 === 0 ? accent : primary,
        gravity: sq * 4.2,
        drag: 0.94,
        shape: i % 2 === 0 ? 'diamond' : 'spark',
        rotation: rand(0, Math.PI * 2),
        vRot: rand(-7, 7),
        glow: isHeavy ? 12 : 6,
      });
    }

    this.ensureRunning();
  }

  triggerCheck(kingSquare: Square): void {
    if (this.intensity === 'off') return;
    const p = this.pt(kingSquare);
    const sq = this.boardSize / 8;
    this.rings.push({
      x: p.x,
      y: p.y,
      radius: sq * 0.2,
      maxRadius: sq * 1.25,
      life: 0,
      maxLife: 0.55,
      color: '#ef4444',
      lineWidth: 4,
    });
    if (this.intensity === 'full') {
      this.vignettes.push({ color: 'rgba(220,38,38,1)', alpha: 0.22, life: 0, maxLife: 0.42 });
    }
    this.ensureRunning();
  }

  triggerCastle(from: Square, to: Square): void {
    if (this.intensity === 'off') return;
    const a = this.pt(from);
    const b = this.pt(to);
    const sq = this.boardSize / 8;
    this.beams.push({
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      life: 0,
      maxLife: 0.42,
      color: 'rgba(129,182,76,0.65)',
      coreColor: '#ffffff',
      width: sq * 0.16,
    });
    const count = Math.round(12 * this.scaleFactor);
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      this.particles.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        vx: rand(-sq * 0.6, sq * 0.6),
        vy: rand(-sq * 0.9, sq * 0.3),
        size: rand(3, 6),
        alpha: 0.9,
        life: 0,
        maxLife: rand(0.35, 0.65),
        color: i % 2 === 0 ? '#a3e635' : '#fef08a',
        gravity: 0,
        drag: 0.95,
        shape: 'spark',
        rotation: 0,
        vRot: 0,
        glow: 8,
      });
    }
    this.ensureRunning();
  }

  triggerPromotion(square: Square): void {
    if (this.intensity === 'off') return;
    const p = this.pt(square);
    const sq = this.boardSize / 8;
    this.beams.push({
      x1: p.x,
      y1: this.boardSize,
      x2: p.x,
      y2: 0,
      life: 0,
      maxLife: 0.72,
      color: 'rgba(250, 204, 21, 0.6)',
      coreColor: '#fffbeb',
      width: sq * 0.36,
    });
    this.glyphs.push({
      x: p.x,
      y: p.y - sq * 0.15,
      life: 0,
      maxLife: 1.1,
      color: '#facc15',
      secondary: '#ffffff',
      kind: 'crown',
      scale: sq / 46,
    });
    const count = Math.round(28 * this.scaleFactor);
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(sq * 0.8, sq * 3.5);
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - sq * 0.8,
        size: rand(3, 6),
        alpha: 1,
        life: 0,
        maxLife: rand(0.55, 1.0),
        color: i % 2 === 0 ? '#facc15' : '#fef9c3',
        gravity: sq * 2.2,
        drag: 0.96,
        shape: 'diamond',
        rotation: rand(0, Math.PI),
        vRot: rand(-5, 5),
        glow: 10,
      });
    }
    this.ensureRunning();
  }

  triggerCheckmate(winnerColor: Color | 'draw'): void {
    if (this.intensity === 'off') return;
    if (winnerColor === 'draw') {
      this.rings.push({
        x: this.boardSize / 2,
        y: this.boardSize / 2,
        radius: this.boardSize * 0.05,
        maxRadius: this.boardSize * 0.55,
        life: 0,
        maxLife: 0.9,
        color: '#94a3b8',
        lineWidth: 4,
      });
      this.ensureRunning();
      return;
    }

    const palette =
      winnerColor === 'w'
        ? ['#facc15', '#81b64c', '#ffffff', '#38bdf8', '#fb923c']
        : ['#a855f7', '#e11d48', '#facc15', '#67e8f9', '#81b64c'];

    const count = this.intensity === 'subtle' ? 28 : 120;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: rand(this.boardSize * 0.05, this.boardSize * 0.95),
        y: rand(-30, this.boardSize * 0.18),
        vx: rand(-120, 120),
        vy: rand(40, 260),
        size: rand(5, 11),
        alpha: 1,
        life: 0,
        maxLife: rand(1.8, 3.2),
        color: palette[i % palette.length],
        gravity: 165,
        drag: 0.985,
        shape: i % 4 === 0 ? 'diamond' : 'confetti',
        rotation: rand(0, Math.PI * 2),
        vRot: rand(-9, 9),
      });
    }
    if (this.intensity === 'full') {
      this.spawnSpeedLines(winnerColor === 'w' ? '#fde047' : '#e879f9', 26, 0.72);
      this.glyphs.push({
        x: this.boardSize / 2,
        y: this.boardSize / 2,
        life: 0,
        maxLife: 1.75,
        color: '#facc15',
        secondary: '#ffffff',
        kind: 'crown',
        scale: (this.boardSize / 240) * 1.15,
      });
      this.rings.push({
        x: this.boardSize / 2,
        y: this.boardSize / 2,
        radius: this.boardSize * 0.05,
        maxRadius: this.boardSize * 0.72,
        life: 0,
        maxLife: 0.9,
        color: '#facc15',
        lineWidth: 6,
      });
    }
    this.vignettes.push({
      color: winnerColor === 'w' ? '#facc15' : '#a855f7',
      alpha: 0.26,
      life: 0,
      maxLife: 1.25,
    });
    this.ensureRunning();
  }

  private spawnSpeedLines(color: string, count = 22, maxLife = 0.6): void {
    for (let i = 0; i < count; i++) {
      this.speedLines.push({
        angle: (i / count) * Math.PI * 2 + rand(-0.08, 0.08),
        length: rand(this.boardSize * 0.24, this.boardSize * 0.45),
        width: rand(1.8, 5.2),
        color,
        life: 0,
        maxLife: rand(maxLife * 0.75, maxLife * 1.15),
        innerRadius: rand(this.boardSize * 0.28, this.boardSize * 0.42),
      });
    }
  }

  // ===================== SUBTLE NON-GAMBIT OPENING EFFECTS =====================

  triggerOpening(opening: OpeningDefinition): void {
    if (this.intensity === 'off') return;
    const sq = this.boardSize / 8;
    const isMeme = opening.family === 'meme';

    for (const square of opening.focusSquares.slice(0, 2)) {
      const p = this.pt(square);
      this.rings.push({
        x: p.x,
        y: p.y,
        radius: sq * 0.14,
        maxRadius: sq * (isMeme ? 1.85 : 1.15),
        life: 0,
        maxLife: isMeme ? 0.8 : 0.56,
        color: opening.accentColor,
        lineWidth: isMeme ? 3.5 : 2.5,
      });

      const count = this.intensity === 'subtle' ? 6 : isMeme ? 22 : 12;
      for (let i = 0; i < count; i++) {
        const a = rand(0, Math.PI * 2);
        const sp = rand(sq * 0.65, sq * (isMeme ? 2.8 : 1.9));
        this.particles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - (isMeme ? sq * 0.6 : 0),
          size: rand(2, 4.5),
          alpha: 0.9,
          life: 0,
          maxLife: rand(0.35, 0.72),
          color: i % 3 === 0 ? '#ffffff' : opening.accentColor,
          gravity: isMeme ? sq * 1.4 : 0,
          drag: 0.95,
          shape: isMeme ? 'diamond' : 'circle',
          rotation: a,
          vRot: rand(-4, 4),
          glow: 8,
        });
      }
    }

    if (isMeme && this.intensity === 'full') {
      const p = this.pt(opening.focusSquares[0] ?? 'e2');
      this.glyphs.push({
        x: p.x,
        y: p.y - sq * 0.15,
        life: 0,
        maxLife: 1.25,
        color: '#facc15',
        secondary: '#ffffff',
        kind: 'crown',
        scale: sq / 46,
      });
    }

    this.ensureRunning();
  }

  // ===================== BESPOKE GAMBIT ANIMATIONS (ALL 15) =====================

  triggerGambit(gambit: GambitDefinition, isAcceptedFollowUp = false): void {
    if (this.intensity === 'off') return;
    const sq = this.boardSize / 8;
    const focus = gambit.focusSquares.map((s) => this.pt(s));
    const anchor = focus[0] ?? { x: this.boardSize / 2, y: this.boardSize / 2 };
    const k = isAcceptedFollowUp ? 0.55 * this.scaleFactor : this.scaleFactor;

    if (this.intensity === 'subtle') {
      // Clean subtle ripple + color halo for low-distraction preference
      this.rings.push({
        x: anchor.x,
        y: anchor.y,
        radius: sq * 0.15,
        maxRadius: sq * 2.2,
        life: 0,
        maxLife: 0.72,
        color: gambit.accentPrimary,
        lineWidth: 3.5,
      });
      this.rings.push({
        x: anchor.x,
        y: anchor.y,
        radius: sq * 0.1,
        maxRadius: sq * 1.4,
        life: 0,
        maxLife: 0.55,
        color: gambit.accentSecondary,
        lineWidth: 2,
        delay: 0.1,
      });
      this.ensureRunning();
      return;
    }

    switch (gambit.id) {
      case 'queens-gambit':
        this.playQueensGambit(anchor, sq, gambit, k);
        break;
      case 'kings-gambit':
        this.playKingsGambit(anchor, sq, gambit, k);
        break;
      case 'stafford-gambit':
        this.playStaffordGambit(anchor, focus[1] ?? anchor, sq, gambit, k);
        break;
      case 'fried-liver':
        this.playFriedLiver(anchor, sq, gambit, k);
        break;
      case 'englund-gambit':
        this.playEnglundGambit(anchor, focus[1] ?? anchor, sq, gambit, k);
        break;
      case 'evans-gambit':
        this.playEvansGambit(anchor, sq, gambit, k);
        break;
      case 'danish-gambit':
        this.playDanishGambit(anchor, sq, gambit, k);
        break;
      case 'budapest-gambit':
        this.playBudapestGambit(anchor, focus[1] ?? anchor, sq, gambit, k);
        break;
      case 'benko-gambit':
        this.playBenkoGambit(anchor, sq, gambit, k);
        break;
      case 'scotch-gambit':
        this.playScotchGambit(anchor, sq, gambit, k);
        break;
      case 'traxler-counterattack':
        this.playTraxler(sq, gambit, k);
        break;
      case 'halloween-gambit':
        this.playHalloweenGambit(anchor, sq, gambit, k);
        break;
      case 'smith-morra':
        this.playSmithMorra(anchor, focus[1] ?? anchor, sq, gambit, k);
        break;
      case 'blackmar-diemer':
        this.playBlackmarDiemer(anchor, sq, gambit, k);
        break;
      case 'elephant-gambit':
        this.playElephantGambit(anchor, sq, gambit, k);
        break;
      default: {
        // Trace the offering side's actual last three moves. Captures land
        // with a double ring and knights leave a two-segment trail.
        const replay=new Chess()
        const line=gambit.moves.map(san=>replay.move(san)).filter(m=>m.color===gambit.color).slice(-3)
        line.forEach((move,index)=>{
          const from=this.pt(move.from),to=this.pt(move.to)
          const delay=index*(gambit.color==='w'?.14:.18)
          const path=move.piece==='n'?[from,this.pt((move.from[0]+move.to[1]) as Square),to]:[from,to]
          path.slice(1).forEach((end,n)=>{
            const start=path[n]
            this.beams.push({x1:start.x,y1:start.y,x2:end.x,y2:end.y,life:0,maxLife:.62,
              color:gambit.accentPrimary,coreColor:gambit.accentSecondary,width:sq*(move.captured?.19:.11)*k,delay:delay+n*.07})
          })
          for(let r=0;r<(move.captured?2:1);r++){
            this.rings.push({x:to.x,y:to.y,radius:.12*sq,maxRadius:sq*(index===line.length-1?1.7:.7),
              color:r?gambit.accentSecondary:gambit.accentPrimary,lineWidth:3,life:0,maxLife:.68,dashed:move.piece==='n',delay:delay+r*.16})
          }
        })
        break
      }
    }

    // Add dramatic anime speed lines + delayed secondary shockwave on full intensity!
    if (!isAcceptedFollowUp) {
      const lineCount = gambit.shake === 'heavy' ? 30 : gambit.shake === 'medium' ? 22 : 16;
      this.spawnSpeedLines(gambit.accentPrimary, lineCount, 0.72);
      this.rings.push({
        x: anchor.x,
        y: anchor.y,
        radius: sq * 0.25,
        maxRadius: sq * 4.4,
        life: 0,
        maxLife: 0.95,
        color: gambit.accentSecondary,
        lineWidth: 3.5,
        dashed: true,
        delay: 0.26,
      });
      this.rings.push({
        x: anchor.x,
        y: anchor.y,
        radius: sq * 0.1,
        maxRadius: sq * 5.2,
        life: 0,
        maxLife: 1.05,
        color: gambit.accentPrimary,
        lineWidth: 2.5,
        delay: 0.48,
      });
    } else {
      this.spawnSpeedLines(gambit.accentSecondary, 14, 0.45);
    }

    this.ensureRunning();
  }

  private playQueensGambit(p: Point, sq: number, g: GambitDefinition, k: number): void {
    // Royal Gold crown crest + marble shimmer rings
    this.vignettes.push({ color: g.accentPrimary, alpha: 0.22, life: 0, maxLife: 0.85 });
    this.glyphs.push({
      x: p.x,
      y: p.y - sq * 0.2,
      life: 0,
      maxLife: 1.5,
      color: g.accentPrimary,
      secondary: g.accentSecondary,
      kind: 'crown',
      scale: (sq / 42) * 1.15,
    });
    for (let i = 0; i < 3; i++) {
      this.rings.push({
        x: p.x,
        y: p.y,
        radius: sq * 0.15,
        maxRadius: sq * (2.6 + i * 0.9),
        life: 0,
        maxLife: 0.78 + i * 0.2,
        color: i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        lineWidth: 4 - i,
        delay: i * 0.1,
        dashed: i === 2,
      });
    }
    const n = Math.round(48 * k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(sq * 0.8, sq * 4.2);
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - sq * 0.5,
        size: rand(3, 7),
        alpha: 1,
        life: 0,
        maxLife: rand(0.7, 1.4),
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        gravity: sq * 1.2,
        drag: 0.96,
        shape: 'diamond',
        rotation: rand(0, Math.PI),
        vRot: rand(-4, 4),
        glow: 12,
      });
    }
  }

  private playKingsGambit(p: Point, sq: number, g: GambitDefinition, k: number): void {
    // Blazing crimson fire eruption from f4 + rising embers
    this.vignettes.push({ color: '#ea580c', alpha: 0.28, life: 0, maxLife: 0.95 });
    this.glyphs.push({
      x: p.x,
      y: p.y,
      life: 0,
      maxLife: 1.35,
      color: g.accentPrimary,
      secondary: g.accentSecondary,
      kind: 'flame',
      scale: (sq / 42) * 1.2,
    });
    // Vertical flame shaft along the f-file
    this.beams.push({
      x1: p.x,
      y1: this.boardSize,
      x2: p.x,
      y2: 0,
      life: 0,
      maxLife: 0.65,
      color: 'rgba(255, 90, 31, 0.58)',
      coreColor: '#fef08a',
      width: sq * 0.48,
    });
    for (let i = 0; i < 3; i++) {
      this.rings.push({
        x: p.x,
        y: p.y,
        radius: sq * 0.12,
        maxRadius: sq * (2.4 + i * 0.75),
        life: 0,
        maxLife: 0.65 + i * 0.14,
        color: i === 0 ? '#fef08a' : g.accentPrimary,
        lineWidth: 5 - i * 1.3,
        delay: i * 0.08,
      });
    }
    const n = Math.round(68 * k);
    for (let i = 0; i < n; i++) {
      const spread = rand(-sq * 1.8, sq * 1.8);
      this.particles.push({
        x: p.x + rand(-sq * 0.35, sq * 0.35),
        y: p.y + rand(-sq * 0.2, sq * 0.3),
        vx: spread,
        vy: rand(-sq * 5.2, -sq * 1.2),
        size: rand(3.5, 9),
        alpha: 1,
        life: 0,
        maxLife: rand(0.55, 1.3),
        color: ['#fff7ed', '#fde047', '#fb923c', '#ef4444'][i % 4],
        gravity: -sq * 0.8,
        drag: 0.96,
        shape: i % 5 === 0 ? 'smoke' : 'circle',
        rotation: 0,
        vRot: 0,
        glow: 14,
      });
    }
  }

  private playStaffordGambit(p1: Point, p2: Point, sq: number, g: GambitDefinition, k: number): void {
    // Venomous emerald + violet fang slash and coiled poison rings
    this.vignettes.push({ color: '#10b981', alpha: 0.22, life: 0, maxLife: 0.95 });
    this.glyphs.push({
      x: p1.x,
      y: p1.y,
      life: 0,
      maxLife: 1.4,
      color: g.accentPrimary,
      secondary: g.accentSecondary,
      kind: 'fang',
      scale: sq / 40,
    });
    this.beams.push({
      x1: p1.x,
      y1: p1.y,
      x2: p2.x,
      y2: p2.y,
      life: 0,
      maxLife: 0.58,
      color: g.accentPrimary,
      coreColor: '#d1fae5',
      width: sq * 0.28,
    });
    for (let i = 0; i < 4; i++) {
      this.rings.push({
        x: p2.x,
        y: p2.y,
        radius: sq * 0.15,
        maxRadius: sq * (1.8 + i * 0.55),
        life: 0,
        maxLife: 0.8 + i * 0.15,
        color: i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        lineWidth: 3,
        dashed: true,
        delay: i * 0.08,
      });
    }
    const n = Math.round(52 * k);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 4;
      const sp = rand(sq * 1.0, sq * 3.5);
      this.particles.push({
        x: p2.x,
        y: p2.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: rand(3, 8),
        alpha: 0.95,
        life: 0,
        maxLife: rand(0.65, 1.35),
        color: i % 3 === 0 ? g.accentSecondary : g.accentPrimary,
        gravity: -sq * 0.3,
        drag: 0.95,
        shape: i % 4 === 0 ? 'smoke' : 'wisp',
        rotation: a,
        vRot: 3,
        glow: 12,
      });
    }
  }

  private playFriedLiver(p: Point, sq: number, g: GambitDefinition, k: number): void {
    // Solar supernova impact on f7!
    this.vignettes.push({ color: '#ff6a00', alpha: 0.42, life: 0, maxLife: 1.05 });
    this.glyphs.push({
      x: p.x,
      y: p.y,
      life: 0,
      maxLife: 1.45,
      color: g.accentPrimary,
      secondary: g.accentSecondary,
      kind: 'sun',
      scale: (sq / 38) * 1.3,
    });
    for (let i = 0; i < 4; i++) {
      this.rings.push({
        x: p.x,
        y: p.y,
        radius: sq * 0.1,
        maxRadius: sq * (2.5 + i * 1.15),
        life: 0,
        maxLife: 0.6 + i * 0.15,
        color: i === 0 ? '#ffffff' : i === 1 ? '#fef08a' : g.accentPrimary,
        lineWidth: 6 - i * 1.2,
        delay: i * 0.06,
      });
    }
    // Solar rays bursting in 12 directions
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.beams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + Math.cos(a) * sq * 3.8,
        y2: p.y + Math.sin(a) * sq * 3.8,
        life: 0,
        maxLife: 0.48,
        color: 'rgba(255, 130, 0, 0.72)',
        coreColor: '#ffffff',
        width: sq * 0.12,
        delay: (i % 3) * 0.03,
      });
    }
    const n = Math.round(90 * k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(sq * 1.4, sq * 6.5);
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: rand(3, 8),
        alpha: 1,
        life: 0,
        maxLife: rand(0.45, 1.25),
        color: ['#ffffff', '#fef08a', '#fb923c', '#dc2626'][i % 4],
        gravity: sq * 1.8,
        drag: 0.94,
        shape: 'spark',
        rotation: a,
        vRot: 0,
        glow: 16,
      });
    }
  }

  private playEnglundGambit(p1: Point, p2: Point, sq: number, g: GambitDefinition, k: number): void {
    // Midnight-violet trapdoor crosshair snapping onto e5/d4
    this.vignettes.push({ color: '#7c3aed', alpha: 0.24, life: 0, maxLife: 0.85 });
    this.glyphs.push({
      x: p1.x,
      y: p1.y,
      life: 0,
      maxLife: 1.4,
      color: g.accentPrimary,
      secondary: g.accentSecondary,
      kind: 'crosshair',
      scale: sq / 40,
    });
    this.beams.push({
      x1: p1.x,
      y1: p1.y,
      x2: p2.x,
      y2: p2.y,
      life: 0,
      maxLife: 0.52,
      color: g.accentSecondary,
      coreColor: '#ffffff',
      width: sq * 0.14,
    });
    this.rings.push({
      x: p1.x,
      y: p1.y,
      radius: sq * 3.0,
      maxRadius: sq * 0.55,
      life: 0,
      maxLife: 0.45,
      color: g.accentSecondary,
      lineWidth: 4,
      dashed: true,
    });
    this.rings.push({
      x: p1.x,
      y: p1.y,
      radius: sq * 0.2,
      maxRadius: sq * 2.4,
      life: 0,
      maxLife: 0.65,
      color: g.accentPrimary,
      lineWidth: 3,
      delay: 0.28,
    });
    const n = Math.round(44 * k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(sq * 1.1, sq * 3.8);
      this.particles.push({
        x: p1.x,
        y: p1.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: rand(3, 6),
        alpha: 1,
        life: 0,
        maxLife: rand(0.5, 1.05),
        color: i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        gravity: 0,
        drag: 0.94,
        shape: 'diamond',
        rotation: a,
        vRot: rand(-6, 6),
        glow: 10,
      });
    }
  }

  private playEvansGambit(p: Point, sq: number, g: GambitDefinition, k: number): void {
    // Broadside cannon wave sweeping from b4 to the right
    this.vignettes.push({ color: '#0284c7', alpha: 0.24, life: 0, maxLife: 0.85 });
    for (let i = 0; i < 3; i++) {
      this.rings.push({
        x: p.x,
        y: p.y,
        radius: sq * 0.2,
        maxRadius: sq * (2.6 + i * 0.9),
        life: 0,
        maxLife: 0.72 + i * 0.14,
        color: i === 1 ? g.accentSecondary : g.accentPrimary,
        lineWidth: 4.5 - i,
        delay: i * 0.08,
      });
    }
    const target = this.pt('f7');
    this.beams.push({
      x1: p.x,
      y1: p.y,
      x2: target.x,
      y2: target.y,
      life: 0,
      maxLife: 0.55,
      color: 'rgba(56, 189, 248, 0.65)',
      coreColor: '#fef08a',
      width: sq * 0.22,
    });
    const n = Math.round(58 * k);
    for (let i = 0; i < n; i++) {
      const angle = rand(-0.65, 0.65);
      const speed = rand(sq * 1.4, sq * 5.2);
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(angle) * speed * (this.orientation === 'w' ? 1 : -1),
        vy: Math.sin(angle) * speed - sq * 0.6,
        size: i % 3 === 0 ? rand(8, 16) : rand(3, 6.5),
        alpha: 0.95,
        life: 0,
        maxLife: rand(0.55, 1.25),
        color: i % 3 === 0 ? 'rgba(226,232,240,0.85)' : i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        gravity: sq * 0.8,
        drag: 0.95,
        shape: i % 3 === 0 ? 'smoke' : 'circle',
        rotation: 0,
        vRot: 0,
        glow: i % 3 === 0 ? 0 : 12,
      });
    }
  }

  private playDanishGambit(p: Point, sq: number, g: GambitDefinition, k: number): void {
    // Nordic Frost: twin glacial beams across both main diagonals!
    this.vignettes.push({ color: '#06b6d4', alpha: 0.28, life: 0, maxLife: 0.95 });
    const a1 = this.pt('a1');
    const h8 = this.pt('h8');
    const a2 = this.pt('a2');
    const g8 = this.pt('g8');
    this.beams.push({
      x1: a1.x,
      y1: a1.y,
      x2: h8.x,
      y2: h8.y,
      life: 0,
      maxLife: 0.85,
      color: 'rgba(103, 232, 249, 0.72)',
      coreColor: '#ffffff',
      width: sq * 0.28,
    });
    this.beams.push({
      x1: a2.x,
      y1: a2.y,
      x2: g8.x,
      y2: g8.y,
      life: 0,
      maxLife: 0.85,
      color: 'rgba(56, 189, 248, 0.65)',
      coreColor: '#e0f2fe',
      width: sq * 0.22,
      delay: 0.12,
    });
    this.glyphs.push({
      x: p.x,
      y: p.y,
      life: 0,
      maxLife: 1.45,
      color: g.accentPrimary,
      secondary: '#ffffff',
      kind: 'rune',
      scale: (sq / 42) * 1.15,
    });
    const n = Math.round(62 * k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(sq * 0.8, sq * 4.5);
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: rand(3.5, 8.5),
        alpha: 1,
        life: 0,
        maxLife: rand(0.65, 1.45),
        color: i % 2 === 0 ? '#67e8f9' : '#f0f9ff',
        gravity: sq * 0.4,
        drag: 0.96,
        shape: 'shard',
        rotation: a,
        vRot: rand(-5, 5),
        glow: 14,
      });
    }
  }

  private playBudapestGambit(p1: Point, p2: Point, sq: number, g: GambitDefinition, k: number): void {
    // Cavalry charge chevrons surging e5 -> d4 with amber dust
    this.vignettes.push({ color: '#d97706', alpha: 0.22, life: 0, maxLife: 0.85 });
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const angle = Math.atan2(dy, dx);
    for (let i = 0; i < 4; i++) {
      this.rings.push({
        x: p1.x,
        y: p1.y,
        radius: sq * 0.2,
        maxRadius: sq * (1.8 + i * 0.65),
        life: 0,
        maxLife: 0.6 + i * 0.14,
        color: i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        lineWidth: 3.5,
        delay: i * 0.08,
      });
    }
    const chevrons = Math.round(14 * k);
    for (let i = 0; i < chevrons; i++) {
      this.particles.push({
        x: p1.x + rand(-sq * 0.7, sq * 0.7),
        y: p1.y + rand(-sq * 0.7, sq * 0.7),
        vx: Math.cos(angle) * rand(sq * 2.5, sq * 5),
        vy: Math.sin(angle) * rand(sq * 2.5, sq * 5),
        size: rand(8, 15),
        alpha: 1,
        life: 0,
        maxLife: rand(0.55, 0.95),
        color: i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        gravity: 0,
        drag: 0.96,
        shape: 'chevron',
        rotation: angle,
        vRot: 0,
        glow: 10,
      });
    }
    const dust = Math.round(36 * k);
    for (let i = 0; i < dust; i++) {
      this.particles.push({
        x: p1.x + rand(-sq * 0.5, sq * 0.5),
        y: p1.y + rand(-sq * 0.5, sq * 0.5),
        vx: Math.cos(angle + rand(-0.6, 0.6)) * rand(sq * 1.0, sq * 3.5),
        vy: Math.sin(angle + rand(-0.6, 0.6)) * rand(sq * 1.0, sq * 3.5),
        size: rand(6, 14),
        alpha: 0.65,
        life: 0,
        maxLife: rand(0.6, 1.2),
        color: '#fde68a',
        gravity: -sq * 0.2,
        drag: 0.94,
        shape: 'smoke',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  private playBenkoGambit(p: Point, sq: number, g: GambitDefinition, k: number): void {
    // Siege avalanche cascading down the a- and b-files
    this.vignettes.push({ color: '#b45309', alpha: 0.22, life: 0, maxLife: 0.9 });
    const a1 = this.pt('a1');
    const a8 = this.pt('a8');
    const b1 = this.pt('b1');
    const b8 = this.pt('b8');
    this.beams.push({
      x1: a8.x,
      y1: a8.y,
      x2: a1.x,
      y2: a1.y,
      life: 0,
      maxLife: 0.85,
      color: 'rgba(217, 119, 6, 0.58)',
      coreColor: '#fef3c7',
      width: sq * 0.35,
    });
    this.beams.push({
      x1: b8.x,
      y1: b8.y,
      x2: b1.x,
      y2: b1.y,
      life: 0,
      maxLife: 0.85,
      color: 'rgba(148, 163, 184, 0.52)',
      coreColor: '#ffffff',
      width: sq * 0.28,
      delay: 0.14,
    });
    for (let i = 0; i < 4; i++) {
      this.rings.push({
        x: p.x,
        y: p.y + (this.orientation === 'w' ? i * sq * 0.8 : -i * sq * 0.8),
        radius: sq * 0.15,
        maxRadius: sq * 1.4,
        life: 0,
        maxLife: 0.58,
        color: g.accentPrimary,
        lineWidth: 3.5,
        delay: i * 0.1,
      });
    }
    const n = Math.round(48 * k);
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: rand(a8.x - sq * 0.3, b8.x + sq * 0.4),
        y: rand(0, this.boardSize * 0.35),
        vx: rand(-sq * 0.5, sq * 0.5),
        vy: rand(sq * 2.2, sq * 5.0) * (this.orientation === 'w' ? 1 : -1),
        size: rand(4, 9),
        alpha: 0.9,
        life: 0,
        maxLife: rand(0.65, 1.3),
        color: i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        gravity: sq * 2.5,
        drag: 0.98,
        shape: 'shard',
        rotation: rand(0, Math.PI * 2),
        vRot: rand(-6, 6),
        glow: 6,
      });
    }
  }

  private playScotchGambit(p: Point, sq: number, g: GambitDefinition, k: number): void {
    // Highland Storm: jagged lightning bolts striking c4 and f7
    this.vignettes.push({ color: '#60a5fa', alpha: 0.28, life: 0, maxLife: 0.72 });
    const f7 = this.pt('f7');
    this.bolts.push({
      points: buildLightningPoints({ x: p.x - sq * 0.8, y: 0 }, p, sq * 0.45, 9),
      life: 0,
      maxLife: 0.42,
      color: '#e0f2fe',
      width: 4.5,
    });
    this.bolts.push({
      points: buildLightningPoints(p, f7, sq * 0.35, 7),
      life: 0,
      maxLife: 0.38,
      color: '#93c5fd',
      width: 3.5,
      delay: 0.1,
    });
    this.rings.push({
      x: p.x,
      y: p.y,
      radius: sq * 0.15,
      maxRadius: sq * 2.7,
      life: 0,
      maxLife: 0.6,
      color: g.accentPrimary,
      lineWidth: 4,
    });
    const n = Math.round(54 * k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(sq * 1.4, sq * 4.8);
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: rand(2.5, 5.5),
        alpha: 1,
        life: 0,
        maxLife: rand(0.35, 0.85),
        color: i % 2 === 0 ? '#ffffff' : '#93c5fd',
        gravity: sq * 1.2,
        drag: 0.94,
        shape: 'spark',
        rotation: a,
        vRot: 0,
        glow: 14,
      });
    }
  }

  private playTraxler(sq: number, g: GambitDefinition, k: number): void {
    // Blood Moon Eclipse linking f2 and f7
    this.vignettes.push({ color: '#9f1239', alpha: 0.34, life: 0, maxLife: 1.15 });
    const f2 = this.pt('f2');
    const f7 = this.pt('f7');
    this.beams.push({
      x1: f2.x,
      y1: f2.y,
      x2: f7.x,
      y2: f7.y,
      life: 0,
      maxLife: 0.9,
      color: g.accentPrimary,
      coreColor: '#ffe4e6',
      width: sq * 0.25,
    });
    for (const pt of [f2, f7]) {
      this.glyphs.push({
        x: pt.x,
        y: pt.y,
        life: 0,
        maxLife: 1.5,
        color: g.accentPrimary,
        secondary: g.accentSecondary,
        kind: 'eclipse',
        scale: sq / 42,
      });
      this.rings.push({
        x: pt.x,
        y: pt.y,
        radius: sq * 0.2,
        maxRadius: sq * 2.5,
        life: 0,
        maxLife: 0.85,
        color: g.accentPrimary,
        lineWidth: 4,
      });
      this.rings.push({
        x: pt.x,
        y: pt.y,
        radius: sq * 0.1,
        maxRadius: sq * 1.7,
        life: 0,
        maxLife: 0.72,
        color: g.accentSecondary,
        lineWidth: 2.5,
        dashed: true,
        delay: 0.16,
      });
    }
    const n = Math.round(64 * k);
    for (let i = 0; i < n; i++) {
      const origin = i % 2 === 0 ? f2 : f7;
      const a = rand(0, Math.PI * 2);
      const sp = rand(sq * 0.9, sq * 3.8);
      this.particles.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: rand(3.5, 7),
        alpha: 1,
        life: 0,
        maxLife: rand(0.65, 1.35),
        color: i % 3 === 0 ? '#818cf8' : '#fb7185',
        gravity: 0,
        drag: 0.95,
        shape: 'diamond',
        rotation: a,
        vRot: rand(-5, 5),
        glow: 14,
      });
    }
  }

  private playHalloweenGambit(p: Point, sq: number, g: GambitDefinition, k: number): void {
    // Phantom Burst: jack-o'-lantern orange sparks & purple spectral wisps
    this.vignettes.push({ color: '#581c87', alpha: 0.34, life: 0, maxLife: 1.15 });
    this.glyphs.push({
      x: p.x,
      y: p.y - sq * 0.1,
      life: 0,
      maxLife: 1.65,
      color: g.accentPrimary,
      secondary: g.accentSecondary,
      kind: 'ghost',
      scale: (sq / 42) * 1.25,
    });
    for (let i = 0; i < 3; i++) {
      this.rings.push({
        x: p.x,
        y: p.y,
        radius: sq * 0.15,
        maxRadius: sq * (2.2 + i * 0.85),
        life: 0,
        maxLife: 0.8 + i * 0.2,
        color: i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        lineWidth: 3.5,
        delay: i * 0.12,
      });
    }
    const n = Math.round(70 * k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(sq * 0.8, sq * 4.5);
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - sq * 0.7,
        size: i % 4 === 0 ? rand(10, 18) : rand(3.5, 7.5),
        alpha: 0.95,
        life: 0,
        maxLife: rand(0.75, 1.55),
        color: i % 3 === 0 ? '#a855f7' : i % 2 === 0 ? '#fb923c' : '#fde047',
        gravity: -sq * 0.6,
        drag: 0.96,
        shape: i % 4 === 0 ? 'smoke' : 'wisp',
        rotation: a,
        vRot: rand(-4, 4),
        glow: 12,
      });
    }
  }

  private playSmithMorra(p1: Point, p2: Point, sq: number, g: GambitDefinition, k: number): void {
    // Dual Blade: rapid cyan-white cross slashes
    this.vignettes.push({ color: '#0891b2', alpha: 0.2, life: 0, maxLife: 0.7 });
    this.glyphs.push({
      x: p1.x,
      y: p1.y,
      life: 0,
      maxLife: 0.95,
      color: g.accentPrimary,
      secondary: '#ffffff',
      kind: 'slash',
      scale: (sq / 42) * 1.25,
    });
    const d = sq * 2.1;
    this.beams.push({
      x1: p1.x - d,
      y1: p1.y + d,
      x2: p2.x + d,
      y2: p2.y - d,
      life: 0,
      maxLife: 0.42,
      color: g.accentPrimary,
      coreColor: '#ffffff',
      width: sq * 0.16,
    });
    this.beams.push({
      x1: p1.x - d,
      y1: p1.y - d,
      x2: p2.x + d,
      y2: p2.y + d,
      life: 0,
      maxLife: 0.42,
      color: g.accentPrimary,
      coreColor: '#ffffff',
      width: sq * 0.16,
      delay: 0.12,
    });
    const n = Math.round(42 * k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(sq * 1.8, sq * 4.8);
      this.particles.push({
        x: p1.x,
        y: p1.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: rand(2.5, 5.5),
        alpha: 1,
        life: 0,
        maxLife: rand(0.35, 0.75),
        color: i % 2 === 0 ? '#ffffff' : g.accentPrimary,
        gravity: 0,
        drag: 0.93,
        shape: 'spark',
        rotation: a,
        vRot: 0,
        glow: 14,
      });
    }
  }

  private playBlackmarDiemer(p: Point, sq: number, g: GambitDefinition, k: number): void {
    // Brass Piston: rotating gear emblem + concentric shock rings + steam
    this.vignettes.push({ color: '#b45309', alpha: 0.24, life: 0, maxLife: 0.85 });
    this.glyphs.push({
      x: p.x,
      y: p.y,
      life: 0,
      maxLife: 1.5,
      color: g.accentPrimary,
      secondary: g.accentSecondary,
      kind: 'gear',
      scale: (sq / 42) * 1.15,
    });
    for (let i = 0; i < 3; i++) {
      this.rings.push({
        x: p.x,
        y: p.y,
        radius: sq * 0.18,
        maxRadius: sq * (2.2 + i * 0.8),
        life: 0,
        maxLife: 0.65 + i * 0.16,
        color: i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        lineWidth: 4,
        dashed: i === 1,
        delay: i * 0.09,
      });
    }
    const n = Math.round(52 * k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(sq * 0.9, sq * 3.8);
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: i % 3 === 0 ? rand(8, 15) : rand(3, 6),
        alpha: 0.9,
        life: 0,
        maxLife: rand(0.55, 1.2),
        color: i % 3 === 0 ? '#e2e8f0' : g.accentPrimary,
        gravity: -sq * 0.5,
        drag: 0.95,
        shape: i % 3 === 0 ? 'smoke' : 'spark',
        rotation: a,
        vRot: 0,
        glow: i % 3 === 0 ? 0 : 10,
      });
    }
  }

  private playElephantGambit(p: Point, sq: number, g: GambitDefinition, k: number): void {
    // Seismic Stomp: radiating ground cracks + heavy dust wave
    this.vignettes.push({ color: '#854d0e', alpha: 0.28, life: 0, maxLife: 0.95 });
    for (let i = 0; i < 8; i++) {
      const baseAngle = (i / 8) * Math.PI * 2 + rand(-0.2, 0.2);
      const pts: Point[] = [p];
      let cx = p.x;
      let cy = p.y;
      for (let s = 1; s <= 4; s++) {
        const len = sq * rand(0.45, 0.9);
        const a = baseAngle + rand(-0.35, 0.35);
        cx += Math.cos(a) * len;
        cy += Math.sin(a) * len;
        pts.push({ x: cx, y: cy });
      }
      this.cracks.push({
        points: pts,
        life: 0,
        maxLife: 1.25,
        color: g.accentPrimary,
        width: 3,
      });
    }
    for (let i = 0; i < 3; i++) {
      this.rings.push({
        x: p.x,
        y: p.y,
        radius: sq * 0.2,
        maxRadius: sq * (2.6 + i * 0.95),
        life: 0,
        maxLife: 0.7 + i * 0.16,
        color: i === 0 ? '#fef08a' : g.accentPrimary,
        lineWidth: 5 - i,
        delay: i * 0.08,
      });
    }
    const n = Math.round(54 * k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(sq * 1.1, sq * 4.2);
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: i % 3 === 0 ? rand(9, 16) : rand(3, 7),
        alpha: 0.88,
        life: 0,
        maxLife: rand(0.6, 1.25),
        color: i % 3 === 0 ? '#fef3c7' : i % 2 === 0 ? g.accentPrimary : g.accentSecondary,
        gravity: sq * 1.6,
        drag: 0.94,
        shape: i % 3 === 0 ? 'smoke' : 'shard',
        rotation: a,
        vRot: rand(-6, 6),
      });
    }
  }

  // ===================== RENDER LOOP =====================

  private tick = (now: number): void => {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.boardSize, this.boardSize);

    // 1. Vignettes
    this.vignettes = this.vignettes.filter((v) => {
      v.life += dt;
      if (v.life >= v.maxLife) return false;
      const t = v.life / v.maxLife;
      const alpha = v.alpha * Math.sin(t * Math.PI);
      const grad = ctx.createRadialGradient(
        this.boardSize / 2,
        this.boardSize / 2,
        this.boardSize * 0.16,
        this.boardSize / 2,
        this.boardSize / 2,
        this.boardSize * 0.72
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, this.withAlpha(v.color, alpha));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.boardSize, this.boardSize);
      return true;
    });

    // 1.5 Anime radial speed lines converging toward center drama
    const cx = this.boardSize / 2;
    const cy = this.boardSize / 2;
    this.speedLines = this.speedLines.filter((sl) => {
      sl.life += dt;
      if (sl.life >= sl.maxLife) return false;
      const t = sl.life / sl.maxLife;
      const alpha = Math.sin(t * Math.PI) * 0.72;
      const r1 = sl.innerRadius + t * this.boardSize * 0.14;
      const r2 = r1 + sl.length;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = sl.width * (1 - t * 0.4);
      ctx.lineCap = 'round';
      ctx.shadowColor = sl.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(sl.angle) * r1, cy + Math.sin(sl.angle) * r1);
      ctx.lineTo(cx + Math.cos(sl.angle) * r2, cy + Math.sin(sl.angle) * r2);
      ctx.stroke();
      ctx.restore();
      return true;
    });

    // 2. Cracks
    this.cracks = this.cracks.filter((c) => {
      c.life += dt;
      if (c.life >= c.maxLife) return false;
      const t = c.life / c.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t * t);
      ctx.strokeStyle = c.color;
      ctx.lineWidth = c.width * (1 - t * 0.4);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      c.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.restore();
      return true;
    });

    // 3. Shockwave rings
    this.rings = this.rings.filter((r) => {
      if (r.delay && r.delay > 0) {
        r.delay -= dt;
        return true;
      }
      r.life += dt;
      if (r.life >= r.maxLife) return false;
      const t = r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - t, 3);
      const rad = r.radius + (r.maxRadius - r.radius) * eased;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.9);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(0.8, r.lineWidth * (1 - t * 0.65));
      if (r.dashed) ctx.setLineDash([8, 8]);
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return true;
    });

    // 4. Beams
    this.beams = this.beams.filter((b) => {
      if (b.delay && b.delay > 0) {
        b.delay -= dt;
        return true;
      }
      b.life += dt;
      if (b.life >= b.maxLife) return false;
      const t = b.life / b.maxLife;
      const alpha = Math.sin((1 - t) * (Math.PI / 2));
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * (1 - t * 0.55);
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.coreColor;
      ctx.lineWidth = Math.max(1.5, b.width * 0.32 * (1 - t * 0.6));
      ctx.stroke();
      ctx.restore();
      return true;
    });

    // 5. Lightning bolts
    this.bolts = this.bolts.filter((bolt) => {
      if (bolt.delay && bolt.delay > 0) {
        bolt.delay -= dt;
        return true;
      }
      bolt.life += dt;
      if (bolt.life >= bolt.maxLife) return false;
      const t = bolt.life / bolt.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = bolt.color;
      ctx.lineWidth = bolt.width * (1 - t * 0.5);
      ctx.lineJoin = 'round';
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      bolt.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.restore();
      return true;
    });

    // 6. Particles
    this.particles = this.particles.filter((p) => {
      p.life += dt;
      if (p.life >= p.maxLife) return false;
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;

      const t = p.life / p.maxLife;
      const alpha = p.alpha * (1 - Math.pow(t, 1.5));

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.glow;
      }

      switch (p.shape) {
        case 'circle':
          ctx.beginPath();
          ctx.arc(0, 0, p.size * (1 - t * 0.3), 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'smoke':
          ctx.globalAlpha = alpha * 0.42;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * (1 + t * 0.9), 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'spark':
          ctx.fillRect(-p.size * 1.4, -p.size * 0.28, p.size * 2.8, p.size * 0.56);
          break;
        case 'diamond':
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.72, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.72, 0);
          ctx.closePath();
          ctx.fill();
          break;
        case 'shard':
          ctx.beginPath();
          ctx.moveTo(p.size * 1.2, 0);
          ctx.lineTo(-p.size * 0.6, p.size * 0.55);
          ctx.lineTo(-p.size * 0.9, -p.size * 0.45);
          ctx.closePath();
          ctx.fill();
          break;
        case 'confetti':
          ctx.fillRect(-p.size * 0.6, -p.size * 0.32, p.size * 1.2, p.size * 0.64);
          break;
        case 'wisp':
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.75, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha * 0.45;
          ctx.beginPath();
          ctx.arc(-p.size * 1.1, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'chevron':
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(-p.size * 0.55, -p.size * 0.55);
          ctx.lineTo(p.size * 0.4, 0);
          ctx.lineTo(-p.size * 0.55, p.size * 0.55);
          ctx.stroke();
          break;
      }

      ctx.restore();
      return true;
    });

    // 7. Floating vector emblems
    this.glyphs = this.glyphs.filter((gl) => {
      gl.life += dt;
      if (gl.life >= gl.maxLife) return false;
      const t = gl.life / gl.maxLife;
      const pop = t < 0.16 ? 0.4 + (t / 0.16) * 0.72 : 1.12 - (t - 0.16) * 0.18;
      const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      const rise = t * (this.boardSize / 8) * 0.65;

      ctx.save();
      ctx.translate(gl.x, gl.y - rise);
      ctx.scale(gl.scale * pop, gl.scale * pop);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.shadowColor = gl.color;
      ctx.shadowBlur = 18;
      this.drawGlyph(ctx, gl, t);
      ctx.restore();
      return true;
    });

    const active =
      this.particles.length > 0 ||
      this.rings.length > 0 ||
      this.beams.length > 0 ||
      this.bolts.length > 0 ||
      this.cracks.length > 0 ||
      this.speedLines.length > 0 ||
      this.glyphs.length > 0 ||
      this.vignettes.length > 0;

    if (active) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.rafId = null;
    }
  };

  private drawGlyph(ctx: CanvasRenderingContext2D, gl: FloatingGlyph, t: number): void {
    switch (gl.kind) {
      case 'crown':
        ctx.fillStyle = gl.color;
        ctx.strokeStyle = gl.secondary;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-20, 12);
        ctx.lineTo(-22, -10);
        ctx.lineTo(-8, 1);
        ctx.lineTo(0, -18);
        ctx.lineTo(8, 1);
        ctx.lineTo(22, -10);
        ctx.lineTo(20, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      case 'flame':
        ctx.fillStyle = gl.color;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.bezierCurveTo(18, -4, 16, 18, 0, 20);
        ctx.bezierCurveTo(-16, 18, -18, -4, 0, -24);
        ctx.fill();
        ctx.fillStyle = gl.secondary;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.bezierCurveTo(9, 2, 8, 14, 0, 15);
        ctx.bezierCurveTo(-8, 14, -9, 2, 0, -10);
        ctx.fill();
        break;
      case 'sun':
        ctx.rotate(t * 2.8);
        ctx.fillStyle = gl.secondary;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = gl.color;
        ctx.lineWidth = 4;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
          ctx.lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
          ctx.stroke();
        }
        break;
      case 'fang':
        ctx.fillStyle = gl.secondary;
        ctx.strokeStyle = gl.color;
        ctx.lineWidth = 2;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * 16, -14);
          ctx.lineTo(side * 4, -14);
          ctx.lineTo(side * 10, 18);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        break;
      case 'crosshair':
        ctx.strokeStyle = gl.color;
        ctx.lineWidth = 3;
        ctx.rotate(t * 1.4);
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = gl.secondary;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
          ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
          ctx.stroke();
        }
        break;
      case 'rune':
        ctx.strokeStyle = gl.color;
        ctx.lineWidth = 2.8;
        ctx.rotate(t * 1.2);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
          ctx.stroke();
        }
        ctx.strokeStyle = gl.secondary;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'eclipse':
        ctx.fillStyle = gl.color;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(5, -2, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = gl.secondary;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'ghost':
        ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
        ctx.beginPath();
        ctx.arc(0, -4, 16, Math.PI, 0);
        ctx.lineTo(16, 16);
        ctx.lineTo(8, 10);
        ctx.lineTo(0, 16);
        ctx.lineTo(-8, 10);
        ctx.lineTo(-16, 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = gl.color;
        ctx.beginPath();
        ctx.arc(-6, -4, 3.5, 0, Math.PI * 2);
        ctx.arc(6, -4, 3.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'gear':
        ctx.rotate(t * 2.5);
        ctx.strokeStyle = gl.color;
        ctx.fillStyle = '#1e293b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
          ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23);
          ctx.stroke();
        }
        ctx.fillStyle = gl.secondary;
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'slash':
        ctx.strokeStyle = gl.secondary;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-22, 18);
        ctx.lineTo(22, -18);
        ctx.moveTo(-18, -18);
        ctx.lineTo(18, 18);
        ctx.stroke();
        break;
    }
  }

  private withAlpha(color: string, alpha: number): string {
    if (color.startsWith('#')) {
      const hex = color.slice(1);
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
    }
    return color.replace(/[\d.]+\)$/, `${Math.max(0, Math.min(1, alpha))})`);
  }
}

