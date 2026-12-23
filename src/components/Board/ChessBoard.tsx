import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import type { BoardTheme, MoveRecord, TriggeredGambit, VfxIntensity } from '../../types/chess';
import {targets,validReply,type Intent} from '../../strategy'
import {BoardView,type View} from '../../graphics/BoardView'
import type {Finish,Quality} from '../../graphics/table'
import { ChessPiece } from '../pieces/ChessPieces';
import { GambitBanner } from './GambitBanner';
import { GambitVFXEngine, squareToXY } from '../../vfx/gambitEffects';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface ChessBoardProps {
  angle:number;
  quality?:Quality;
  finish?:Finish;
  theme:string;
  premoves:boolean;
  fen: string;
  orientation: Color;
  boardTheme: BoardTheme;
  vfxIntensity: VfxIntensity;
  animationSpeed: 'fast' | 'normal' | 'cinematic';
  showCoordinates: boolean;
  showLegalMoves: boolean;
  interactive: boolean;
  allowedColor?: Color | 'both';
  lastMove: MoveRecord | null;
  activeBanner: TriggeredGambit | null;
  showCompactBanner?: boolean;
  slamSquare?: Square | null;
  hintArrow?: { from: Square; to: Square; color?: string } | null;
  onMove: (from: Square, to: Square, promotion?: PieceSymbol) => void;
  vfxRef?: React.MutableRefObject<GambitVFXEngine | null>;
  shakeClass?: string;
}

interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

interface DragState {
  from: Square;
  piece: { type: PieceSymbol; color: Color };
  clientX: number;
  clientY: number;
}

export function ChessBoard({
  fen, angle,theme,premoves,quality='medium',finish='ivory',
  orientation,
  boardTheme,
  vfxIntensity,
  animationSpeed,
  showCoordinates,
  showLegalMoves,
  interactive,
  allowedColor = 'both',
  lastMove,
  activeBanner,
  showCompactBanner = true,
  slamSquare = null,
  hintArrow,
  onMove,
  vfxRef,
  shakeClass = '',
}: ChessBoardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const internalVfxRef = useRef<GambitVFXEngine | null>(null);
  const [boardSize, setBoardSize] = useState(520);

  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [promotion, setPromotion] = useState<PendingPromotion | null>(null);
  const justSelectedByPointerRef = useRef<Square | null>(null);

  const chess = useMemo(() => new Chess(fen), [fen]);

  const waiting=allowedColor!=='both' && allowedColor!==chess.turn();

  const view=useRef<View|null>(null)
  const [failed,setFailed]=useState(false)
  const spatial=angle>0&&!failed
  const [queued,queue]=useState<(Intent & {ply:number})[]>([])
  const ply=lastMove?.ply??-1
  const queuedSquares=queued.flatMap(move=>[move.from,move.to])
  const preview=useMemo(()=>{
    if(!waiting||!queued.length)return chess
    // Preview chained intentions. The authoritative position is never modified.
    const game=new Chess(fen)
    for(const move of queued){
      const p=game.get(move.from)
      if(!p)break
      game.remove(move.from)
      game.remove(move.to)
      game.put({color:p.color,type:move.promotion??p.type},move.to)
      if(p.type==='k'&&Math.abs(move.to.charCodeAt(0)-move.from.charCodeAt(0))===2){
        const short=move.to[0]==='g'
        const rook=game.remove(((short?'h':'a')+move.from[1]) as Square)
        if(rook)game.put(rook,((short?'f':'d')+move.from[1]) as Square)
      }
    }
    return game
  },[waiting,queued,chess,fen])
  const submit:typeof onMove=(from,to,promotion)=>{
    if(waiting && premoves)queue(q=>[...q,{from,to,promotion,ply:ply+2*q.length+1}])
    else if(!waiting)onMove(from,to,promotion)
  }
  const executed=useRef<Intent|null>(null)
  useEffect(()=>{
    const first=queued[0]
    if(!first)return
    if(!interactive||!premoves||allowedColor==='both'||ply>first.ply||ply<first.ply-2){queue([]);return}
    if(waiting||ply<first.ply||executed.current===first)return
    if(!validReply(chess,allowedColor,first)){queue([]);return}
    executed.current=first
    queue(queued.slice(1))
    onMove(first.from,first.to,first.promotion)
  },[queued,interactive,premoves,allowedColor,chess,ply,waiting,onMove])
  function clearQueue(){
    queue([]);setSelectedSquare(null);setPromotion(null);setDragState(null)
  }
  useEffect(()=>{
    const cancel=(e:KeyboardEvent)=>{if(e.key==='Escape')clearQueue()}
    window.addEventListener('keydown',cancel)
    window.addEventListener('chess-reconnect',clearQueue)
    window.addEventListener('pointercancel',clearQueue)
    return ()=>{
      window.removeEventListener('keydown',cancel)
      window.removeEventListener('chess-reconnect',clearQueue)
      window.removeEventListener('pointercancel',clearQueue)
    }
  },[])
  // Clear selection/promotion when FEN changes externally
  useEffect(() => {
    setSelectedSquare(null);
    setPromotion(null); setDragState(null);justSelectedByPointerRef.current=null;
  }, [fen]);

  // Initialize Canvas VFX Engine and track container size
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;
    const engine = new GambitVFXEngine(canvasRef.current);
    engine.project=(square,size)=>view.current?.project(square,size)
    internalVfxRef.current = engine;
    if (vfxRef) vfxRef.current = engine;

    const updateSize = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const size = Math.max(200, Math.round(rect.width));
      setBoardSize(size);
      engine.resize(size);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      engine.destroy();
      internalVfxRef.current = null;
      if (vfxRef) vfxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    internalVfxRef.current?.configure(boardSize, orientation, vfxIntensity);
  }, [boardSize, orientation, vfxIntensity]);

  // Legal moves for the currently selected / dragged square
  const activeFromSquare = dragState?.from ?? selectedSquare;
  const legalTargets = useMemo(() => {
    if (!activeFromSquare || !interactive) return new Map<Square, boolean>();
    return targets(preview,activeFromSquare,waiting);
  }, [activeFromSquare, preview, interactive,waiting]);

  // Locate king square if currently in check
  const kingInCheckSquare = useMemo<Square | null>(() => {
    if (!chess.inCheck()) return null;
    const turn = chess.turn();
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = board[r][c];
        if (sq && sq.type === 'k' && sq.color === turn) {
          return `${FILES[c]}${8 - r}` as Square;
        }
      }
    }
    return null;
  }, [chess]);

  const canSelectPiece = (square: Square): boolean => {
    if (!interactive) return false;
    const piece = preview.get(square);
    if (!piece) return false;
    if ((!waiting || !premoves) && piece.color !== chess.turn()) return false;
    if (allowedColor !== 'both' && piece.color !== allowedColor) return false;
    return true;
  };

  const tryMove = (from: Square, to: Square): boolean => {
    const piece = preview.get(from);
    if (!piece) return false;
    if (!targets(preview,from,waiting).has(to)) return false;
    const isPromotion = piece.type==='p' && (to[1]==='1'||to[1]==='8');
    if (isPromotion) {
      setPromotion({ from, to, color: piece.color });
      setSelectedSquare(null);
      return true;
    }

    submit(from, to);
    setSelectedSquare(null);
    return true;
  };

  const handleSquareClick = (square: Square) => {
    if (!interactive || promotion) return;
    if (justSelectedByPointerRef.current === square) {
      justSelectedByPointerRef.current = null;
      return;
    }
    justSelectedByPointerRef.current = null;
    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }
    if (selectedSquare && legalTargets.has(square)) {
      tryMove(selectedSquare, square);
      return;
    }
    if (canSelectPiece(square)) {
      setSelectedSquare(square);
    } else {
      setSelectedSquare(null);
    }
  };

  const pixelToSquare = (clientX: number, clientY: number): Square | null => {
    if(spatial)return view.current?.pick(clientX,clientY,true)??null
    if (!containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;

    const col = Math.floor((x / rect.width) * 8);
    const row = Math.floor((y / rect.height) * 8);
    const file = orientation === 'w' ? FILES[col] : FILES[7 - col];
    const rank = orientation === 'w' ? RANKS[row] : RANKS[7 - row];
    return `${file}${rank}` as Square;
  };

  const startPointer=useRef({x:0,y:0})
  const handlePointerDown = (e: React.PointerEvent, square: Square) => {
    if (e.button !== 0 || !interactive || promotion) return;
    if (!canSelectPiece(square)) return;
    if(waiting && selectedSquare && legalTargets.has(square))return;
    const piece = preview.get(square);
    if (!piece) return;

    // If this piece was already selected, let the click handler toggle it off cleanly
    if (selectedSquare !== square) {
      setSelectedSquare(square);
      justSelectedByPointerRef.current = square;
    } else {
      justSelectedByPointerRef.current = null;
    }
    startPointer.current={x:e.clientX,y:e.clientY}
    setDragState({
      from: square,
      piece: { type: piece.type, color: piece.color },
      clientX: e.clientX,
      clientY: e.clientY,
    });
  };

  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      setDragState((prev) => (prev ? { ...prev, clientX: e.clientX, clientY: e.clientY } : null));
    };

    const handleUp = (e: PointerEvent) => {
      const target = pixelToSquare(e.clientX, e.clientY);
      if (target && target !== dragState.from && Math.hypot(startPointer.current.x-e.clientX,startPointer.current.y-e.clientY)>=6) {
        tryMove(dragState.from, target);
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragState,fen,interactive,waiting]);

  const orderedRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();
  const orderedFiles = orientation === 'w' ? FILES : [...FILES].reverse();

  const slideMs = animationSpeed === 'fast' ? 120 : animationSpeed === 'cinematic' ? 320 : 190;

  // Persistent piece ID map so moving pieces smoothly glide via CSS transform
  const pieceIdMapRef = useRef<Map<Square, string>>(new Map());
  const nextPieceIdRef = useRef(1);
  const prevFenRef = useRef<string>('');

  const renderedPieces = useMemo(() => {
    const board = preview.board();
    const occupied = new Map<Square, { type: PieceSymbol; color: Color; col: number; row: number }>();

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (!piece) continue;
        const square = `${FILES[c]}${8 - r}` as Square;
        occupied.set(square, {
          type: piece.type,
          color: piece.color,
          col: orientation === 'w' ? c : 7 - c,
          row: orientation === 'w' ? r : 7 - r,
        });
      }
    }

    const idMap = pieceIdMapRef.current;
    const isSameFen = prevFenRef.current === fen;

    if (!isSameFen) {
      if (lastMove && idMap.has(lastMove.from) && occupied.has(lastMove.to)) {
        // Carry piece identity from source -> destination so CSS glides it!
        const movingId = idMap.get(lastMove.from)!;
        idMap.delete(lastMove.from);
        idMap.set(lastMove.to, movingId);

        // Handle castling rook slide
        if (lastMove.flags.includes('k')) {
          const rFrom = (lastMove.color === 'w' ? 'h1' : 'h8') as Square;
          const rTo = (lastMove.color === 'w' ? 'f1' : 'f8') as Square;
          if (idMap.has(rFrom)) {
            idMap.set(rTo, idMap.get(rFrom)!);
            idMap.delete(rFrom);
          }
        } else if (lastMove.flags.includes('q')) {
          const rFrom = (lastMove.color === 'w' ? 'a1' : 'a8') as Square;
          const rTo = (lastMove.color === 'w' ? 'd1' : 'd8') as Square;
          if (idMap.has(rFrom)) {
            idMap.set(rTo, idMap.get(rFrom)!);
            idMap.delete(rFrom);
          }
        }

        // Remove any squares no longer occupied
        for (const sq of Array.from(idMap.keys())) {
          if (!occupied.has(sq)) idMap.delete(sq);
        }
        // Assign IDs to any unexpected occupied squares (e.g., undo/jump)
        for (const sq of occupied.keys()) {
          if (!idMap.has(sq)) {
            idMap.set(sq, `p-${nextPieceIdRef.current++}`);
          }
        }
      } else {
        // Full rebuild on reset / jump
        idMap.clear();
        for (const sq of occupied.keys()) {
          idMap.set(sq, `p-${nextPieceIdRef.current++}`);
        }
      }
      prevFenRef.current = fen;
    }

    const list: { key: string; square: Square; type: PieceSymbol; color: Color; col: number; row: number }[] = [];
    for (const [square, info] of occupied.entries()) {
      const key = idMap.get(square) ?? `fallback-${square}`;
      list.push({ key, square, ...info });
    }
    return list;
  }, [preview, fen, lastMove, orientation]);

  // Compute hint arrow coordinates if present
  const hintCoords = useMemo(() => {
    if (!hintArrow) return null;
    const from = squareToXY(hintArrow.from, orientation, 100);
    const to = squareToXY(hintArrow.to, orientation, 100);
    return { from, to, color: hintArrow.color ?? 'rgba(250, 173, 20, 0.85)' };
  }, [hintArrow, orientation]);

  return (
    <div
      ref={containerRef}
      data-board-theme={boardTheme}
      className={`relative aspect-square w-full select-none overflow-hidden rounded-md shadow-[0_12px_36px_rgba(0,0,0,0.48)] ${shakeClass}`}

      style={{touchAction:'none',aspectRatio:spatial?'1.055':'1',overflow:spatial?'visible':'hidden',boxShadow:spatial?'none':undefined}}
      data-arena={spatial?theme:undefined}
      onContextMenu={(e) => {e.preventDefault();clearQueue()}}
    >
      {failed&&angle>0&&<span className="absolute top-0 inset-x-0 bg-black/80 text-center text-xs z-30 pointer-events-none">WebGL unavailable · 2D mode</span>}
      {spatial?<BoardView theme={theme} finish={finish} quality={quality} board={boardTheme} view={view}
        onFailed={()=>setFailed(true)} onSelect={handlePointerDown} onClick={handleSquareClick}
        frame={{intensity:vfxIntensity,pieces:renderedPieces,turn:orientation,angle,selected:selectedSquare,targets:showLegalMoves?legalTargets:new Map(),
          check:kingInCheckSquare,queued:queuedSquares,last:lastMove,drag:dragState,arrow:hintArrow,slide:slideMs,coords:showCoordinates}}/>:<>
      {/* 1. Board squares grid */}
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {orderedRanks.map((rank, rowIdx) =>
          orderedFiles.map((file, colIdx) => {
            const square = `${file}${rank}` as Square;
            const fileIdx = FILES.indexOf(file);
            const rankNum = parseInt(rank, 10);
            const isLight = (fileIdx + rankNum) % 2 === 1;
            const isLastMoveSq = lastMove?.from === square || lastMove?.to === square;
            const isSelectedSq = selectedSquare === square;
            const isKingCheck = kingInCheckSquare === square;
            const isTarget = showLegalMoves && legalTargets.has(square);
            const isCaptureTarget = showLegalMoves && legalTargets.get(square) === true;

            let bg = isLight ? 'var(--sq-light)' : 'var(--sq-dark)';
            if (isLastMoveSq) {
              bg = isLight ? 'var(--sq-highlight-light)' : 'var(--sq-highlight-dark)';
            }
            if (isSelectedSq) {
              bg = isLight ? 'var(--sq-selected-light)' : 'var(--sq-selected-dark)';
            }

            const coordColor = isLight ? 'var(--sq-dark)' : 'var(--sq-light)';

            return (
              <div
                key={square}
                data-square={square}
                className={`relative flex items-center justify-center transition-colors duration-100 ${
                  isKingCheck ? 'check-square-pulse' : ''
                }`}
                style={{ backgroundColor: queuedSquares.includes(square)?'#cc5778':bg }}
                onClick={() => handleSquareClick(square)}
              >
                {/* Check crimson radial gradient */}
                {isKingCheck && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255,60,60,0.92) 0%, rgba(200,0,0,0.55) 55%, rgba(160,0,0,0) 90%)',
                    }}
                  />
                )}

                {/* Rank coordinate on left file */}
                {showCoordinates && colIdx === 0 && (
                  <span
                    className="pointer-events-none absolute left-1 top-0.5 text-[10px] sm:text-xs font-bold leading-none"
                    style={{ color: coordColor }}
                  >
                    {rank}
                  </span>
                )}

                {/* File coordinate on bottom rank */}
                {showCoordinates && rowIdx === 7 && (
                  <span
                    className="pointer-events-none absolute bottom-0.5 right-1 text-[10px] sm:text-xs font-bold leading-none"
                    style={{ color: coordColor }}
                  >
                    {file}
                  </span>
                )}

                {/* Legal move dot / capture ring */}
                {isTarget && !isCaptureTarget && (
                  <span className="pointer-events-none h-[30%] w-[30%] rounded-full bg-black/20" />
                )}
                {isCaptureTarget && (
                  <span className="pointer-events-none h-[88%] w-[88%] rounded-full border-[5px] sm:border-[6px] border-black/20" />
                )}
              </div>
            );
          })
        )}
      </div>

      {/* 2. Pieces layer */}
      <div className="pointer-events-none absolute inset-0">
        {renderedPieces.map((p) => {
          const isDragging = dragState?.from === p.square;
          const isRecentDest = lastMove?.to === p.square;
          const isSlamming = slamSquare === p.square;
          return (
            <div
              key={p.key}
              className={`absolute top-0 left-0 h-[12.5%] w-[12.5%] p-[3px] sm:p-[4px] ${
                isDragging ? 'opacity-25' : 'opacity-100'
              } ${canSelectPiece(p.square) ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
              style={{
                transform: `translate(${p.col * 100}%, ${p.row * 100}%)`,
                transition: `transform ${slideMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                zIndex: isSlamming ? 18 : angle ? 9+p.row : isRecentDest ? 12 : 10,
              }}
              onPointerDown={(e) => handlePointerDown(e, p.square)}
              onClick={() => handleSquareClick(p.square)}
            >
              <div className={`h-full w-full ${isSlamming ? 'piece-slam-inner' : ''}`}>
                <ChessPiece
                  type={p.type}
                  color={p.color}
                  className="h-full w-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Trainer / Hint arrow overlay */}
      {hintCoords && (
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        >
          <defs>
            <marker
              id="hint-arrowhead"
              markerWidth="4"
              markerHeight="4"
              refX="2.4"
              refY="2"
              orient="auto"
            >
              <path d="M0,0 L4,2 L0,4 Z" fill={hintCoords.color} />
            </marker>
          </defs>
          <line
            x1={hintCoords.from.x}
            y1={hintCoords.from.y}
            x2={hintCoords.to.x}
            y2={hintCoords.to.y}
            stroke={hintCoords.color}
            strokeWidth="2.6"
            strokeLinecap="round"
            markerEnd="url(#hint-arrowhead)"
            opacity="0.92"
          />
        </svg>
      )}

      {/* 4. Dragged piece following pointer */}
      {dragState && (
        <div
          className="pointer-events-none fixed z-50"
          style={{
            left: dragState.clientX,
            top: dragState.clientY,
            width: boardSize / 7.2,
            height: boardSize / 7.2,
            transform: 'translate(-50%, -55%) scale(1.08)',
          }}
        >
          <ChessPiece
            type={dragState.piece.type}
            color={dragState.piece.color}
            className="h-full w-full drop-shadow-[0_10px_14px_rgba(0,0,0,0.5)]"
          />
        </div>
      )}

      </>}
      {/* 5. Promotion picker popover */}
      {promotion && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 backdrop-blur-[1px]">
          <div className="animate-pop-in flex gap-2 rounded-xl border border-white/15 bg-[#262421] p-2.5 shadow-2xl">
            {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => {
                  submit(promotion.from, promotion.to, sym);
                  setPromotion(null);
                }}
                className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-lg bg-[#383632] p-1.5 transition hover:scale-105 hover:bg-[#81b64c]/30 border border-white/10 hover:border-[#81b64c]"
                title={`Promote to ${sym.toUpperCase()}`}
              >
                <ChessPiece type={sym} color={promotion.color} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 6. 60fps Gambit Canvas VFX Overlay */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-25 h-full w-full"
      />

      {queued.length>0&&<button className="queue" style={{maxWidth:'96%',overflow:'hidden',textOverflow:'ellipsis'}} onClick={clearQueue}>Premove {queued.map(m=>m.from+' → '+m.to+(m.promotion??'')).join(' · ')} · Cancel ×</button>}
      {/* 7. Compact Gambit Banner (used when Full Cinematic Cutscenes are off) */}
      {showCompactBanner && <GambitBanner trigger={activeBanner} />}
    </div>
  );
}
