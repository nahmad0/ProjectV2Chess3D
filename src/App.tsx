import {Maximize,Minimize,PanelLeft,SlidersHorizontal,Focus,ChevronRight,Globe,Users,Bot,Sparkles} from 'lucide-react'
import {mix,duck} from './Score'
import {Archive} from './Archive'
import {Scene} from './Scene'
import {Study} from './Study'
import {milestone} from './strategy'
import {beat,unlock,heartbeat} from './Score'
import './arena.css'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import {
  BOT_PROFILES,
  DEFAULT_SETTINGS,
  TIME_CONTROLS,
  type BotDifficulty,
  type ClockConfig,
  type ClockState,
  type GambitDefinition,
  type GameMode,
  type GameOutcome,
  type GameSettings,
  type MoveRecord,
  type NavTab,
  type SidePreference,
  type TriggeredGambit,
} from './types/chess';
import type { GameTransport } from './types/transport';
import { LocalTransport } from './transport/localTransport';
import { BotTransport } from './transport/botTransport';
import { OnlineTransport } from './transport/onlineTransport';
import type { OnlineRoomSnapshot, PublicRoomSummary, RoomSeat } from './types/protocol';
import { GAMBIT_CATALOG, GAMBIT_MAP } from './gambits/gambitCatalog';
import { matchLatestGambit } from './gambits/gambitMatcher';
import { getCurrentOpening, matchLatestOpening } from './openings/openingMatcher';
import { computeMaterialSummary, evaluatePosition } from './engine/eval';
import { soundEngine } from './audio/soundEngine';
import { voiceEngine } from './audio/voiceEngine';
import type { GambitVFXEngine } from './vfx/gambitEffects';
import { SideNav } from './components/Layout/SideNav';
import { ChessBoard } from './components/Board/ChessBoard';
import { GambitCutscene } from './components/Board/GambitCutscene';
import { OpeningBadge } from './components/Board/OpeningBadge';
import { EvalBar } from './components/Board/EvalBar';
import { PlayerBar } from './components/Board/PlayerBar';
import { MoveListPanel } from './components/Panel/MoveListPanel';
import { GambitExplorerPanel } from './components/Panel/GambitExplorerPanel';
import { NewGameModal } from './components/Modals/NewGameModal';
import { SettingsModal } from './components/Modals/SettingsModal';
import { GameOverModal } from './components/Modals/GameOverModal';
import { OnlineLobbyModal } from './components/Modals/OnlineLobbyModal';
import { Check, Copy, Eye, LogOut, Wifi, WifiOff } from 'lucide-react';

const STARTING_FEN = new Chess().fen();
const SETTINGS_KEY = 'gambitchess:settings:v1';

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function read<T>(key:string,fallback:T):T {
  try{return JSON.parse(localStorage.getItem('v2:'+key)??'null')??fallback}catch{return fallback}
}
function save(key:string,value:unknown){
  try{localStorage.setItem('v2:'+key,JSON.stringify(value))}catch{/* Private browsing */}
}
type Save={mode:'local'|'bot',playerColor:Color,botDifficulty:BotDifficulty,botLovesGambits:boolean,timeControl:ClockConfig,moves:string[],clock:ClockState}
export default function App() {
  const [arena,setArena]=useState(()=>({theme:'Classic',angle:32,music:true,premoves:true,quality:(navigator.hardwareConcurrency<=4?'low':'medium') as 'low'|'medium'|'high',finish:'ivory' as 'ivory'|'wood'|'metal'|'glass'|'marble',track:'Auto',gain:.6,ambience:.25, ...read('arena',{})}))
  const [menu,showMenu]=useState(()=>!location.search&&!read('game',null)&&!read('room',''))
  const [compact,collapse]=useState(()=>read('compact',false))
  const [focus,setFocus]=useState(false)
  const [custom,tune]=useState(false)
  const [full,setFull]=useState(false)
  const tension=useRef(false)
  useEffect(()=>{
    const sync=()=>setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',sync)
    return ()=>document.removeEventListener('fullscreenchange',sync)
  },[])
  const [count,setCount]=useState('')
  const [resume,setResume]=useState(()=>read('room',''))
  const [session,setSession]=useState(0)
  const [impact,setImpact]=useState<{title:string,lead:number,subtitle:string,id:number}|null>(null)
  const [saved,setSaved]=useState(()=>read<Save|null>('game',null))
  useEffect(()=>save('arena',arena),[arena])

  // ===== Persistent Settings =====
  const [settings, setSettings] = useState<GameSettings>(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
    mix(settings.soundEnabled,arena.music?arena.gain:0,arena.theme,arena.ambience)
    soundEngine.metal=arena.finish==='metal'
    soundEngine.stone=settings.boardTheme==='ice'||settings.boardTheme==='slate'||arena.finish==='marble'
    soundEngine.setOptions(settings.soundEnabled, settings.volume);
    voiceEngine.setOptions({
      enabled: settings.voiceEnabled && settings.soundEnabled,
      volume: settings.voiceVolume,
      voiceURI: settings.voiceURI,
    });
  }, [settings,arena]);

  useEffect(() => {
    voiceEngine.onDuckChange((ducked) => {duck(ducked);soundEngine.setDucking(ducked)});
    return () => {
      voiceEngine.onDuckChange(() => {});
      voiceEngine.stop();
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const lastTrack=useRef(arena.theme)
  useEffect(()=>{
    if(!arena.music||!settings.soundEnabled)return
    const track=arena.track==='Auto'?arena.theme:arena.track
    const former=lastTrack.current
    lastTrack.current=track
    let step=0
    const timer=setInterval(()=>{if(document.hidden)return
      const ratio=former!==track?Math.min(1,(step+1)/4):1
      if(ratio<1)beat(former,1-ratio,step)
      beat(track,ratio,step++,false,tension.current)},arena.theme==='Halloween'?545:680)
    return ()=>clearInterval(timer)
  },[arena,settings])
  // ===== Navigation & Modals =====
  const [activeTab, setActiveTab] = useState<NavTab>('play');
  const [newGameOpen, setNewGameOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [onlineOpen, setOnlineOpen] = useState(false);
  const [gameOverDismissed, setGameOverDismissed] = useState(false);

  // ===== Session Config =====
  const [mode, setMode] = useState<GameMode>('bot');
  const [playerColor, setPlayerColor] = useState<Color>('w');
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('casual');
  const [botLovesGambits, setBotLovesGambits] = useState(true);
  const [timeControl, setTimeControl] = useState<ClockConfig>(TIME_CONTROLS[0]);
  const [orientation, setOrientation] = useState<Color>('w');

  // ===== Online Multiplayer State =====
  const onlineTransportRef = useRef<OnlineTransport | null>(null);
  const [onlineName, setOnlineName] = useState<string>(() => {
    try {
      return localStorage.getItem('gambitchess:name:v1') || 'Player';
    } catch {
      return 'Player';
    }
  });
  const [onlineRooms, setOnlineRooms] = useState<PublicRoomSummary[]>([]);
  const [onlineSnapshot, setOnlineSnapshot] = useState<OnlineRoomSnapshot | null>(null);
  const [onlineSeat, setOnlineSeat] = useState<RoomSeat>('spectator');
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineStatus, setOnlineStatus] = useState<'connected' | 'waiting' | 'disconnected' | 'reconnecting'>('waiting');
  const [initialInviteCode, setInitialInviteCode] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  // ===== Game State (driven by GameTransport) =====
  const transportRef = useRef<GameTransport | null>(null);
  const [fen, setFen] = useState(STARTING_FEN);
  const [history, setHistory] = useState<MoveRecord[]>([]);
  const [viewPly, setViewPly] = useState(-1);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const [isBotThinking, setIsBotThinking] = useState(false);
  const prevHistoryLenRef = useRef(0);

  // ===== Clocks =====
  const [clock, setClock] = useState<ClockState>({
    w: 0,
    b: 0,
    active: null,
    enabled: false,
  });

  // ===== VFX & Banner =====
  const vfxRef = useRef<GambitVFXEngine | null>(null);
  const [activeBanner, setActiveBanner] = useState<TriggeredGambit | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [shakeClass, setShakeClass] = useState('');
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [slamSquare, setSlamSquare] = useState<Square | null>(null);
  const slamTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [checkmateOverlay, setCheckmateOverlay] = useState<Color | 'draw' | null>(null);
  const checkmateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firedTriggerIdsRef = useRef<Set<string>>(new Set());

  // ===== Gambit Explorer State =====
  const [selectedGambitId, setSelectedGambitId] = useState<string>(GAMBIT_CATALOG[1].id); // King's Gambit default spotlight
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isPracticing, setIsPracticing] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [practiceStatus, setPracticeStatus] = useState<string | undefined>(undefined);
  const previewTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearPreviewTimers = useCallback(() => {
    for (const t of previewTimersRef.current) clearTimeout(t);
    previewTimersRef.current = [];
    setIsPreviewing(false);
  }, []);

  const triggerShake = useCallback(
    (strength: GambitDefinition['shake'], withCameraPunch = false) => {
      if (settings.vfxIntensity !== 'full') return;
      if (strength === 'none' && !withCameraPunch) return;
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
      setShakeClass('');
      requestAnimationFrame(() => {
        if (withCameraPunch && settings.cinematicCutscenes) {
          setShakeClass('board-camera-punch');
        } else if (strength !== 'none') {
          setShakeClass(`board-shake-${strength}`);
        }
        shakeTimerRef.current = setTimeout(() => setShakeClass(''), 660);
      });
    },
    [settings.cinematicCutscenes, settings.vfxIntensity]
  );

  const triggerPieceSlam = useCallback(
    (square: Square) => {
      if (settings.vfxIntensity === 'off') return;
      if (slamTimerRef.current) clearTimeout(slamTimerRef.current);
      setSlamSquare(null);
      requestAnimationFrame(() => {
        setSlamSquare(square);
        slamTimerRef.current = setTimeout(() => setSlamSquare(null), 420);
      });
    },
    [settings.vfxIntensity]
  );

  const fireGambitCelebration = useCallback(
    (gambit: GambitDefinition, isAcceptedFollowUp = false, triggerIdOverride?: string) => {
      const trigger: TriggeredGambit = {
        gambit,
        plyIndex: history.length - 1,
        isAcceptedFollowUp,
        triggerId: triggerIdOverride ?? `${gambit.id}-manual-${Date.now()}`,
      };
      if(liveSettings.current.vfxIntensity==='off')return
      setActiveBanner(trigger);
      if(!isAcceptedFollowUp&&liveSettings.current.cinematicCutscenes){
        const haunted=gambit.id==='halloween-gambit'
        const sweep=['cavalry','blade','storm','fire'].includes(gambit.category)
        const slow=['royal','frost','eclipse'].includes(gambit.category)
        const square=haunted?'e5':gambit.focusSquares[0]
        window.dispatchEvent(new CustomEvent('chess-focus',{detail:{
          square,duration:haunted?1550:slow?1850:sweep?950:1230,
          swing:(gambit.color==='w'?1:-1)*(haunted?.26:sweep?.33:slow?.1:0),
          zoom:haunted?1.23:sweep?.84:slow?.55:.69
        }}))
      }
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = setTimeout(
        () => setActiveBanner(null),
        isAcceptedFollowUp ? 2000 : 2900
      );

      vfxRef.current?.triggerGambit(gambit, isAcceptedFollowUp);
      if (!isAcceptedFollowUp) {
        triggerShake(gambit.shake, true);
        soundEngine.playCinematicBoom(gambit.shake === 'heavy' ? 'heavy' : 'normal');
        soundEngine.playGambitSting(gambit.soundProfile);
        voiceEngine.announceGambit(gambit, false);
      } else {
        triggerShake('medium', true);
        soundEngine.playCinematicBoom('normal');
        voiceEngine.announceGambit(gambit, true);
      }
    },
    [history.length, triggerShake]
  );

  const handleMoveEffects = useCallback(
    (latest: MoveRecord, allSans: string[], nextOutcome: GameOutcome | null) => {
      const chessAfter = new Chess(latest.fen);
      const isHeavyCapture =
        latest.captured === 'q' || latest.captured === 'r';

      // Standard sound + tactical VFX + dramatic piece slam
      if (latest.promotion) {
        soundEngine.playPromote();
        vfxRef.current?.triggerPromotion(latest.to);
        triggerPieceSlam(latest.to);
        triggerShake('medium', true);
      } else if (latest.flags.includes('k') || latest.flags.includes('q')) {
        soundEngine.playCastle();
        vfxRef.current?.triggerCastle(latest.from, latest.to);
        triggerPieceSlam(latest.to);
      } else if (latest.captured) {
        soundEngine.playCapture();
        vfxRef.current?.triggerCapture(latest.to, latest.color === 'w' ? 'b' : 'w', isHeavyCapture);
        triggerPieceSlam(latest.to);
        if (isHeavyCapture) {
          soundEngine.playCinematicBoom('normal');
          triggerShake('medium', true);
        }
      } else {
        soundEngine.playMove();
      }

      if (chessAfter.inCheck()) {
        soundEngine.playCheck();
        triggerPieceSlam(latest.to);
        triggerShake('light', false);
        // Find king square in check
        const turn = chessAfter.turn();
        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const board = chessAfter.board();
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = board[r][c];
            if (p && p.type === 'k' && p.color === turn) {
              vfxRef.current?.triggerCheck(`${files[c]}${8 - r}` as Square);
            }
          }
        }
      }

      // Check gambit trigger first (full drama!)
      const match = matchLatestGambit(allSans);
      if (match && !firedTriggerIdsRef.current.has(match.triggerId)) {
        firedTriggerIdsRef.current.add(match.triggerId);
        triggerPieceSlam(latest.to);
        // Tiny beat so piece finishes gliding before fireworks erupt
        setTimeout(() => {
          if(firedTriggerIdsRef.current.has(match.triggerId))fireGambitCelebration(match.gambit, match.isAcceptedFollowUp, match.triggerId);
        }, 120);
      } else {
        // Otherwise check non-gambit opening name (subtle ripple + crisp chime + optional voice)
        const opening = matchLatestOpening(allSans);
        if (opening && !firedTriggerIdsRef.current.has(`opening-${opening.id}`)) {
          firedTriggerIdsRef.current.add(`opening-${opening.id}`);
          setTimeout(() => {
            if(!firedTriggerIdsRef.current.has('opening-'+opening.id))return
            vfxRef.current?.triggerOpening(opening);
            soundEngine.playOpeningChime();
            if (settings.openingVoiceEnabled) {
              voiceEngine.speak(opening.voiceLine, { rate: 1.0, pitch: 0.94 });
            }
          }, 90);
        }
      }

      if (nextOutcome) {
        const endedTransport=transportRef.current
        setTimeout(() => {
          if(endedTransport!==transportRef.current)return
          soundEngine.playCinematicBoom('heavy');
          soundEngine.playGameEnd(nextOutcome.winner !== 'draw');
          vfxRef.current?.triggerCheckmate(nextOutcome.winner);
          triggerShake('heavy', true);
          if ((nextOutcome.reason==='checkmate'||nextOutcome.winner==='draw') && settings.vfxIntensity === 'full' && settings.cinematicCutscenes) {
            if (checkmateTimerRef.current) clearTimeout(checkmateTimerRef.current);
            setCheckmateOverlay(nextOutcome.winner);
            checkmateTimerRef.current = setTimeout(() => setCheckmateOverlay(null), 1750);
          }
          if (nextOutcome.reason === 'checkmate') {
            voiceEngine.announceEvent(
              nextOutcome.winner === 'w' ? 'checkmate-w' : 'checkmate-b'
            );
          } else if (nextOutcome.winner === 'draw') {
            voiceEngine.announceEvent('draw');
          }
        }, 220);
      }
    },
    [fireGambitCelebration, settings.cinematicCutscenes, settings.openingVoiceEnabled, settings.vfxIntensity, triggerPieceSlam, triggerShake]
  );

  // ===== Create & Swap Active GameTransport =====
  const latestEffects=useRef(handleMoveEffects)
  latestEffects.current=handleMoveEffects
  const liveSettings=useRef(settings)
  liveSettings.current=settings
  const createSession = useCallback(
    (opts: {
      mode: GameMode;
      playerColor: Color;
      botDifficulty: BotDifficulty;
      botLovesGambits: boolean;
      timeControl: ClockConfig;
      moves?:string[];
      clock?:ClockState;
    }) => {
      setSession(x=>x+1)
      setImpact(null)
      setCount('')
      setIsPreviewing(false)

      clearPreviewTimers();
      firedTriggerIdsRef.current.clear();
      setActiveBanner(null);
      setCheckmateOverlay(null);
      setGameOverDismissed(false);
      setPracticeStatus(undefined);
      setShowHint(false);
      voiceEngine.stop();
      vfxRef.current?.clear();

      transportRef.current?.dispose();
      onlineTransportRef.current = null;
      setOnlineSnapshot(null);
      setOnlineError(null);

      let transport: GameTransport;
      if (opts.mode === 'bot') {
        transport = new BotTransport({
          playerColor: opts.playerColor,
          difficulty: opts.botDifficulty,
          preferGambits: opts.botLovesGambits,
        },opts.moves);
      } else {
        transport = new LocalTransport(undefined,opts.moves);
      }
      transportRef.current = transport;

      prevHistoryLenRef.current = opts.moves?.length??0;
      setMode(opts.mode);
      setPlayerColor(opts.playerColor);
      setBotDifficulty(opts.botDifficulty);
      setBotLovesGambits(opts.botLovesGambits);
      setTimeControl(opts.timeControl);
      setOrientation(opts.mode === 'bot' ? opts.playerColor : 'w');

      setClock(opts.clock??{
        w: opts.timeControl.initialSeconds,
        b: opts.timeControl.initialSeconds,
        active: opts.timeControl.initialSeconds > 0 ? 'w' : null,
        enabled: opts.timeControl.initialSeconds > 0,
      });

      const unsub = transport.subscribe((event) => {
        if (event.type === 'state') {
          setFen(event.fen);
          setHistory(event.history);
          setViewPly(event.history.length - 1);
          setOutcome(event.outcome);
          setIsBotThinking(Boolean(event.isBotThinking));

          const prevLen = prevHistoryLenRef.current;
          const nextLen = event.history.length;
          prevHistoryLenRef.current = nextLen;

          if (nextLen === 0) {
            firedTriggerIdsRef.current.clear();
            return;
          }

          if (nextLen > prevLen && event.lastMove) {
            latestEffects.current(
              event.lastMove,
              event.history.map((m) => m.san),
              event.outcome
            );

            // Apply increment & flip active clock
            setClock((prev) => {
              if (!prev.enabled) return prev;
              const movedSide = event.lastMove!.color;
              const nextSide: Color = movedSide === 'w' ? 'b' : 'w';
              return {
                ...prev,
                [movedSide]: prev[movedSide] + opts.timeControl.incrementSeconds,
                active: event.outcome ? null : nextSide,
              };
            });

            // Auto-flip in Local 2-Player if enabled
            if (opts.mode === 'local' && liveSettings.current.autoFlipLocal && !event.outcome) {
              setTimeout(() => {
                setOrientation(event.lastMove!.color === 'w' ? 'b' : 'w');
              }, 260);
            }
          } else if (event.outcome && prevLen === nextLen) {
            // Resignation / agreement
            setClock((prev) => ({ ...prev, active: null }));
          }
        } else if (event.type === 'invalidMove') {
          soundEngine.playIllegal();
        }
      });

      return unsub;
    },
    [clearPreviewTimers, handleMoveEffects, settings.autoFlipLocal]
  );

  // Boot initial session (Play vs Bot) OR auto-open invite link if ?room=CODE is present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setInitialInviteCode(roomParam.toUpperCase());
      if(location.protocol!=='file:')window.history.replaceState(null,'',window.location.pathname)
      setOnlineOpen(true);
    }

    const prior=read<Save|null>('game',null)
    if(prior)setActiveTab(prior.mode==='local'?'local':'play')
    const unsub = createSession(prior??{
      mode: 'bot',
      playerColor: 'w',
      botDifficulty: 'casual',
      botLovesGambits: true,
      timeControl: TIME_CONTROLS[0],
    });
    return () => {
      unsub?.();
      transportRef.current?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===== Online Multiplayer Helpers =====
  const ensureOnlineTransport = useCallback((): OnlineTransport => {
    if (onlineTransportRef.current) return onlineTransportRef.current;

    clearPreviewTimers();
    firedTriggerIdsRef.current.clear();
    setActiveBanner(null);
    setCheckmateOverlay(null);
    setGameOverDismissed(false);
    vfxRef.current?.clear();

    transportRef.current?.dispose();
    const ot = new OnlineTransport();
    onlineTransportRef.current = ot;
    transportRef.current = ot;
    prevHistoryLenRef.current = 0;

    let initial=true, identity='', reconnecting=false
    setSession(x=>x+1)
    setIsPreviewing(false)
    setIsPracticing(false)
    ot.subscribe((event) => {
      if (event.type === 'roomsList') {
        setOnlineRooms(event.rooms);
        return;
      }
      if (event.type === 'error') {
        setOnlineError(event.message);
        setOnlineOpen(true)
        if(initial){ot.dispose();onlineTransportRef.current=null;createSession(read<Save|null>('game',null)??{mode:'bot',playerColor:'w',botDifficulty:'casual',botLovesGambits:true,timeControl:TIME_CONTROLS[0]});setOnlineError(event.message)}
        return;
      }
      if (event.type === 'invalidMove') {
        soundEngine.playIllegal();
        return;
      }
      if (event.type === 'state' && event.onlineSnapshot) {
        const snap = event.onlineSnapshot;
        const seat = event.seat ?? ot.getSeat();
        if(seat!=='spectator'){
          const next=snap.outcome?'':snap.roomCode
          setResume(next);save('room',next)
        }
        const nextIdentity=snap.roomCode+seat
        const firstSnapshot=initial||identity!==nextIdentity||snap.history.length<prevHistoryLenRef.current
        identity=nextIdentity
        if(event.peerStatus==='reconnecting'&&!reconnecting) window.dispatchEvent(new Event('chess-reconnect'))
        reconnecting=event.peerStatus==='reconnecting'
        if(firstSnapshot){setSession(x=>x+1);setOnlineOpen(false);showMenu(false)}
        if(firstSnapshot)prevHistoryLenRef.current=snap.history.length
        initial=false
        setMode('online');
        setActiveTab('online');
        setOnlineError(null);
        setOnlineSnapshot(snap);
        setOnlineSeat(seat);
        setOnlineStatus(event.peerStatus ?? 'connected');
        if (firstSnapshot&&(seat === 'w' || seat === 'b')) {
          setOrientation(seat);
          setPlayerColor(seat);
        }

        setFen(snap.fen);
        setHistory(snap.history);
        if(firstSnapshot||prevHistoryLenRef.current!==snap.history.length)setViewPly(snap.history.length-1);
        setOutcome(snap.outcome);
        setIsBotThinking(false);
        setClock({
          w: snap.clocks.w,
          b: snap.clocks.b,
          active: snap.clocks.active,
          enabled: snap.clocks.enabled,
        });

        const prevLen = prevHistoryLenRef.current;
        const nextLen = snap.history.length;
        prevHistoryLenRef.current = nextLen;

        if (nextLen === 0) {
          firedTriggerIdsRef.current.clear();
          setGameOverDismissed(false);
          setCheckmateOverlay(null);
          return;
        }
        if (nextLen > prevLen && snap.lastMove) {
          latestEffects.current(
            snap.lastMove,
            snap.history.map((m) => m.san),
            snap.outcome
          );
        }
      }
    });

    return ot;
  }, [clearPreviewTimers, handleMoveEffects]);

  const handleOpenOnlineLobby = useCallback(() => {
    setOnlineError(null);
    setOnlineOpen(true);
    const ot = onlineTransportRef.current;
    if (ot) {
      ot.requestRoomList();
    } else {
      const temp = new OnlineTransport();
      const unsub = temp.subscribe((ev) => {
        if (ev.type === 'roomsList') {
          setOnlineRooms(ev.rooms);
          unsub();
          temp.dispose();
        }
      });
      temp.requestRoomList();
    }
  }, []);

  const handleCreateOnlineRoom = useCallback(
    (opts: { name: string; side: SidePreference; timeControl: ClockConfig; isPublic: boolean }) => {
      try {
        localStorage.setItem('gambitchess:name:v1', opts.name);
      } catch {
        // ignore
      }
      setOnlineName(opts.name);
      setOnlineError(null);
      const ot = ensureOnlineTransport();
      ot.createRoom(opts);
      soundEngine.playGameStart();
    },
    [ensureOnlineTransport]
  );

  const handleJoinOnlineRoom = useCallback(
    (opts: { roomCode: string; name: string }) => {
      try {
        localStorage.setItem('gambitchess:name:v1', opts.name);
      } catch {
        // ignore
      }
      setOnlineName(opts.name);
      setOnlineError(null);
      const ot = ensureOnlineTransport();
      ot.joinRoom(opts);
      soundEngine.playGameStart();
    },
    [ensureOnlineTransport]
  );

  const handleLeaveOnlineRoom = useCallback(() => {
    setResume('');save('room','')
    onlineTransportRef.current?.leaveRoom();
    onlineTransportRef.current = null;
    setOnlineSnapshot(null);
    setActiveTab('play');
    createSession({
      mode: 'bot',
      playerColor: 'w',
      botDifficulty,
      botLovesGambits,
      timeControl: TIME_CONTROLS[0],
    });
  }, [botDifficulty, botLovesGambits, createSession]);

  // Clock countdown interval (server ticks clocks authoritatively in online mode!)
  useEffect(() => {
    if (!clock.enabled || !clock.active || outcome || mode === 'explorer' || mode === 'online') return;
    const id = setInterval(() => {
      setClock((prev) => {
        if (!prev.active) return prev;
        const side = prev.active;
        const nextVal = Math.max(0, prev[side] - 1);
        if (nextVal <= 0) {
          const winner: Color = side === 'w' ? 'b' : 'w';
          setOutcome({
            winner,
            reason: 'timeout',
            message: `${side === 'w' ? 'White' : 'Black'} ran out of time — ${winner === 'w' ? 'White' : 'Black'} wins!`,
          });
          soundEngine.playGameEnd(true);
          vfxRef.current?.triggerCheckmate(winner);
          return { ...prev, [side]: 0, active: null };
        }
        return { ...prev, [side]: nextVal };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [clock.enabled, clock.active, outcome, mode]);

  useEffect(()=>{
    if(mode!=='local'&&mode!=='bot')return
    if(!history.length&&!outcome)return
    const data=outcome?null:{mode,playerColor,botDifficulty,botLovesGambits,timeControl,moves:history.map(m=>m.san),clock} as Save
    setSaved(data);save('game',data);save('save-'+mode,data)
  },[mode,history,outcome,clock,playerColor,botDifficulty,botLovesGambits,timeControl])
  const peaks=useRef(new Set<string>())
  useEffect(()=>{peaks.current.clear()},[session])
  const previous=useRef({session,length:0})
  useEffect(()=>{
    const last=previous.current
    previous.current={session,length:history.length}
    if(last.session!==session||history.length!==last.length+1||outcome||settings.vfxIntensity==='off')return
    const move=history.at(-1)!
    if(settings.vfxIntensity==='full'&&settings.cinematicCutscenes){
      const line=GAMBIT_MAP['halloween-gambit']?.moves
      if(line&&history.length<=line.length&&history.every((m,i)=>line[i]===m.san)){
        if(mode!=='explorer'&&arena.theme==='Halloween'&&history.length>=3&&history.length<=6){
          const number=['Four','Three','Two','One'][history.length-3]
          setCount(number)
          const timer=setTimeout(()=>setCount(''),760)
          previewTimersRef.current.push(timer)
          heartbeat(settings.volume)
          voiceEngine.speak(number,{pitch:.56,rate:.91})
        }
        if(history.length===line.length-1||history.length===line.length){
          window.dispatchEvent(new CustomEvent('chess-focus',{detail:{square:history.length===line.length?'e5':'f3',duration:1200}}))
        }
        if(history.length===line.length&&settings.soundEnabled)beat('Halloween',settings.volume,0,true)
      }
    }
    if(!move.captured&&!move.promotion)return
    const score=(f:string)=>computeMaterialSummary(new Chess(f)).advantage
    const lead=score(move.fen),before=score(history.at(-2)?.fen??STARTING_FEN)
    const event=milestone(before,lead)
    const key=Math.sign(lead)+String(event)
    const prior=history.at(-2)
    const sacrifice=move.captured==='q'&&prior?.piece==='q'&&prior.to===move.to&&prior.captured!=='q'
    const comeback=before*lead<=0&&Math.abs(before)>=3
    const title=event&&!peaks.current.has(key)?event:sacrifice?'QUEEN OFFERED':comeback?'COMEBACK':null
    if(event)peaks.current.add(key)
    if(title&&settings.vfxIntensity==='full')window.dispatchEvent(new CustomEvent('chess-focus',{detail:{square:move.to,duration:950}}))
    if(!title)return
    setImpact({title,lead,subtitle:sacrifice?'Queen offered':comeback?'Comeback':'Material',id:Date.now()})
    if(settings.soundEnabled)beat(arena.theme,settings.volume,0,true)
    if(settings.vfxIntensity==='full')triggerShake('heavy',true)
    const call=setTimeout(()=>{if(liveSettings.current.voiceEnabled&&liveSettings.current.soundEnabled)voiceEngine.speak(title==='K.O.!'?'Knock out!':title,{pitch:.65,rate:.87})},490)
    return ()=>clearTimeout(call)
  },[history.length,session])
  useEffect(()=>{if(!impact)return;const t=setTimeout(()=>setImpact(null),1800);return()=>clearTimeout(t)},[impact])
  // Keyboard navigation for move scrubbing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if(e.key==='Escape'){showMenu(false);tune(false);setFocus(false)}
      if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') setViewPly((p) => Math.max(-1, p - 1));
      else if (e.key === 'ArrowRight') setViewPly((p) => Math.min(history.length - 1, p + 1));
      else if (e.key === 'Home') setViewPly(-1);
      else if (e.key === 'End') setViewPly(history.length - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [history.length]);

  // Derived display position (supports move scrubbing)
  const isAtLatest = viewPly === history.length - 1;
  const displayedFen =
    viewPly === -1 ? STARTING_FEN : history[viewPly]?.fen ?? fen;
  const displayedLastMove = viewPly >= 0 ? history[viewPly] ?? null : null;

  const displayedChess = useMemo(() => new Chess(displayedFen), [displayedFen]);
  const evaluation = useMemo(
    () => (mode === 'local' || mode === 'online' ? { cp: 0, mateIn: null } : evaluatePosition(displayedChess)),
    [displayedChess, mode]
  );
  const currentOpening = useMemo(
    () => getCurrentOpening(history.slice(0, viewPly + 1).map((m) => m.san)),
    [history, viewPly]
  );
  tension.current=displayedChess.inCheck()||!!displayedLastMove?.captured
  const material = useMemo(() => computeMaterialSummary(displayedChess), [displayedChess]);

  const pgnString = useMemo(() => {
    const parts: string[] = [];
    for (let i = 0; i < history.length; i += 2) {
      const w = history[i]?.san ?? '';
      const b = history[i + 1]?.san ?? '';
      parts.push(`${Math.floor(i / 2) + 1}. ${w}${b ? ` ${b}` : ''}`);
    }
    if(!parts.length)return ''
    const score=outcome?(outcome.winner==='draw'?'1/2-1/2':outcome.winner==='w'?'1-0':'0-1'):'*'
    return '[Event "Gambit Chess II"]\n[Result "'+score+'"]\n\n'+parts.join(' ')+' '+score
  }, [history,outcome]);

  // ===== Move submission handler (handles Practice mode opponent auto-reply!) =====
  const activeGambit = useMemo(
    () => GAMBIT_MAP[selectedGambitId] ?? GAMBIT_CATALOG[0],
    [selectedGambitId]
  );

  const handleBoardMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      if (!isAtLatest || isPreviewing) return;

      if (mode === 'explorer' && isPracticing) {
        const expectedSan = activeGambit.moves[history.length];
        if (!expectedSan) {
          transportRef.current?.send({ type: 'move', from, to, promotion });
          return;
        }
        const test = new Chess(fen);
        let moved;
        try {
          moved = test.move({ from, to, promotion: promotion ?? 'q' });
        } catch {
          soundEngine.playIllegal();
          return;
        }
        const norm = (s: string) => s.replace(/[+#?!]+$/g, '');
        if (norm(moved.san) !== norm(expectedSan)) {
          soundEngine.playIllegal();
          setPracticeStatus(`Try ${expectedSan} to stay on the ${activeGambit.name}! (Toggle Hint for arrow)`);
          return;
        }

        setPracticeStatus(undefined);
        transportRef.current?.send({ type: 'move', from, to, promotion });

        const nextPly = history.length + 1;
        const replySan = activeGambit.moves[nextPly];
        if (replySan) {
          const t = setTimeout(() => {
            const temp = new Chess(test.fen());
            const reply = temp.move(replySan);
            if (reply) {
              if(nextPly+1===activeGambit.moves.length)setPracticeStatus('Line complete. Replay or try another gambit.')
              transportRef.current?.send({
                type: 'move',
                from: reply.from,
                to: reply.to,
                promotion: reply.promotion,
              });
            }
          }, 520);
          previewTimersRef.current.push(t);
        } else {
          setPracticeStatus(`Awesome! You unleashed the ${activeGambit.name}!`);
        }
        return;
      }

      transportRef.current?.send({ type: 'move', from, to, promotion });
    },
    [activeGambit, fen, history.length, isAtLatest, isPracticing, isPreviewing, mode]
  );

  // Compute Trainer Hint arrow in Practice Mode
  const hintArrow = useMemo<{ from: Square; to: Square; color: string } | null>(() => {
    if (mode !== 'explorer' || !isPracticing || !showHint || !isAtLatest) return null;
    const expectedSan = activeGambit.moves[history.length];
    if (!expectedSan) return null;
    const temp = new Chess(fen);
    const legal = temp.moves({ verbose: true });
    const norm = (s: string) => s.replace(/[+#?!]+$/g, '');
    const match = legal.find((m) => norm(m.san) === norm(expectedSan));
    if (!match) return null;
    return { from: match.from, to: match.to, color: activeGambit.accentPrimary };
  }, [activeGambit, fen, history.length, isAtLatest, isPracticing, mode, showHint]);

  // ===== Gambit Explorer Actions =====
  const previewGambitLine = useCallback(
    (gambit: GambitDefinition) => {
      clearPreviewTimers();
      setIsPracticing(false);
      setShowHint(false);
      setPracticeStatus(undefined);
      setSelectedGambitId(gambit.id);

      createSession({
        mode: 'explorer',
        playerColor: gambit.color,
        botDifficulty,
        botLovesGambits,
        timeControl: TIME_CONTROLS[0],
      });
      setOrientation(gambit.color);
      setIsPreviewing(true);

      const haunted=gambit.id==='halloween-gambit'&&settings.vfxIntensity==='full'&&settings.cinematicCutscenes
      const fullLine = [...gambit.moves,...gambit.acceptedContinuation];

      const sim = new Chess();
      fullLine.forEach((san, idx) => {
        const delay = 420 + idx * (haunted?1120:620)+(haunted&&idx>=gambit.moves.length-1?610:0) + (idx >= gambit.moves.length ? 920 : 0);
        if(haunted&&idx===gambit.moves.length-1)previewTimersRef.current.push(setTimeout(()=>setCount(''),delay))
        if(haunted&&idx>=gambit.moves.length-5&&idx<gambit.moves.length-1){
          previewTimersRef.current.push(setTimeout(()=>{
            setCount(['Four','Three','Two','One'][idx-gambit.moves.length+5])
            if(liveSettings.current.soundEnabled){
              heartbeat(liveSettings.current.volume)
              if(liveSettings.current.voiceEnabled)voiceEngine.speak(['Four','Three','Two','One'][idx-gambit.moves.length+5],{pitch:.56,rate:.91})
            }
          },delay))
          previewTimersRef.current.push(setTimeout(()=>setCount(''),delay+970))
        }
        const timer = setTimeout(() => {
          try {
            const mv = sim.move(san);
            if (mv) {
              transportRef.current?.send({
                type: 'move',
                from: mv.from,
                to: mv.to,
                promotion: mv.promotion,
              });
            }
          } catch {
            // ignore
          }
          if (idx === fullLine.length - 1) {
            setIsPreviewing(false);
          }
        }, delay);
        previewTimersRef.current.push(timer);
      });
    },
    [botDifficulty, botLovesGambits, clearPreviewTimers, createSession,settings]
  );

  const startPracticeGambit = useCallback(
    (gambit: GambitDefinition) => {
      clearPreviewTimers();
      setSelectedGambitId(gambit.id);
      createSession({
        mode: 'explorer',
        playerColor: gambit.color,
        botDifficulty,
        botLovesGambits,
        timeControl: TIME_CONTROLS[0],
      });
      setOrientation(gambit.color);
      setIsPracticing(true);
      setShowHint(true);
      setPracticeStatus(`Play the ${gambit.name} as ${gambit.color === 'w' ? 'White' : 'Black'}!`);

      // If practicing a Black gambit, play White's first move automatically
      if (gambit.color === 'b' && gambit.moves.length > 0) {
        const t = setTimeout(() => {
          const temp = new Chess();
          const mv = temp.move(gambit.moves[0]);
          if (mv) {
            transportRef.current?.send({
              type: 'move',
              from: mv.from,
              to: mv.to,
              promotion: mv.promotion,
            });
          }
        }, 500);
        previewTimersRef.current.push(t);
      }
    },
    [botDifficulty, botLovesGambits, clearPreviewTimers, createSession,settings]
  );

  // ===== Nav Tab Handling =====
  const handleSelectTab = (tab: NavTab) => {
    if(tab==='online'&&location.protocol==='file:'){window.alert('Online play needs the server. Start Play-Online.cmd and open the address shown.');return}
    setFocus(false);tune(false)
    if(tab===activeTab&&tab!=='online')return
    if (tab === 'online') {
      handleOpenOnlineLobby();
      return;
    }
    const prior=read<Save|null>('save-'+(tab==='play'?'bot':'local'),null)
    setActiveTab(tab);
    if(tab!=='gambits'&&prior){setIsPracticing(false);createSession(prior);return}
    if (tab === 'play') {
      setIsPracticing(false);
      createSession({
        mode: 'bot',
        playerColor,
        botDifficulty,
        botLovesGambits,
        timeControl,
      });
      soundEngine.playGameStart();
    } else if (tab === 'local') {
      setIsPracticing(false);
      createSession({
        mode: 'local',
        playerColor: 'w',
        botDifficulty,
        botLovesGambits,
        timeControl,
      });
      soundEngine.playGameStart();
    } else if (tab === 'gambits') {
      previewGambitLine(activeGambit);
    }
  };

  const handleStartNewGame = (opts: {
    mode: GameMode;
    side: SidePreference;
    botDifficulty: BotDifficulty;
    botLovesGambits: boolean;
    timeControl: ClockConfig;
  }) => {
    save('save-'+opts.mode,null);save('game',null);setSaved(null)
    const resolvedColor: Color =
      opts.side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : opts.side === 'white' ? 'w' : 'b';
    setIsPracticing(false);
    setActiveTab(opts.mode === 'local' ? 'local' : 'play');
    createSession({
      mode: opts.mode,
      playerColor: resolvedColor,
      botDifficulty: opts.botDifficulty,
      botLovesGambits: opts.botLovesGambits,
      timeControl: opts.timeControl,
    });
    soundEngine.playGameStart();
  };

  // ===== Player Card Props =====
  const botProfile = BOT_PROFILES[botDifficulty];
  const topColor: Color = orientation === 'w' ? 'b' : 'w';
  const bottomColor: Color = orientation;
  const activeTurn = displayedChess.turn();

  const playerPropsFor = (side: Color) => {
    const captured = side === 'w' ? material.capturedByWhite : material.capturedByBlack;
    const adv = side === 'w' ? Math.max(0, material.advantage) : Math.max(0, -material.advantage);
    const isBotSide = mode === 'bot' && side !== playerColor;
    const onlinePlayer = mode === 'online' ? onlineSnapshot?.players[side] : null;
    const name =
      mode === 'online'
        ? onlinePlayer
          ? onlinePlayer.name
          : 'Waiting for player…'
        : mode === 'explorer'
        ? side === activeGambit.color
          ? `${activeGambit.name} Side`
          : 'Opponent'
        : mode === 'local'
        ? side === 'w'
          ? 'White Player'
          : 'Black Player'
        : isBotSide
        ? botProfile.name
        : 'You';

    return {
      name,
      rating: isBotSide ? botProfile.rating : undefined,
      subtitle: isBotSide && botLovesGambits ? 'Gambit Lover' : undefined,
      isBot: isBotSide,
      isBotThinking: isBotSide && isBotThinking && !outcome,
      color: side,
      isActive: !outcome && isAtLatest && activeTurn === side,
      capturedPieces: captured,
      materialAdvantage: adv,
      clockEnabled: clock.enabled && mode !== 'explorer',
      secondsRemaining: clock[side],
      accentColor: isBotSide ? botProfile.accent : undefined,
    };
  };

  const boardInteractive =
    !outcome &&
    isAtLatest &&
    !isPreviewing && !(isPracticing&&mode==='explorer'&&activeTurn!==activeGambit.color) &&
    !(mode === 'bot' && isBotThinking && !arena.premoves) &&
    !(mode==='online' && onlineStatus==='reconnecting') &&
    !(mode === 'online' && (onlineSeat === 'spectator' || onlineStatus === 'waiting'));
  const allowedColor: Color | 'both' =
    mode === 'bot'
      ? playerColor
      : mode === 'online'
      ? onlineSeat === 'spectator'
        ? 'w'
        : onlineSeat
      : mode === 'explorer' && isPracticing
      ? activeGambit.color
      : 'both';

  return (
    <div data-haunt={isPreviewing&&activeGambit.id==='halloween-gambit'&&settings.vfxIntensity==='full'} data-rail={compact} data-focus={focus} data-scene={arena.theme} onPointerDownCapture={unlock} className="flex h-full min-h-screen flex-col bg-[#302e2b] text-white lg:flex-row">
      <Scene theme={arena.theme} low={arena.quality==='low'} motion={settings.vfxIntensity!=='off'}/>
      {/* Left Chess.com-style navigation rail */}
      <SideNav menu={()=>showMenu(true)}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        soundEnabled={settings.soundEnabled}
        onToggleSound={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {menu&&<div className="home" role="dialog" aria-label="Main menu">
        <section>
          <small>♞　 GAMBIT CHESS　 /　 II</small>
          <h1>Choose your<br/><em>opening.</em></h1>
          <button onClick={()=>showMenu(false)}>{history.length||mode!=='bot'?'Return to board':'Play the computer'}<ChevronRight/></button>
          {([['online','Online room',Globe],['local','Pass & play',Users],['gambits','Study gambits',Sparkles],['play','Bot settings',Bot]] as const).map(([id,label,Icon])=><button key={id} onClick={()=>{showMenu(false);if(id==='play')setNewGameOpen(true);else handleSelectTab(id)}}><Icon/>{label}<ChevronRight/></button>)}
        </section>
      </div>}
      {/* Main Content Area */}
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-3 sm:p-5 lg:flex-row lg:items-stretch lg:gap-6 lg:p-6 overflow-y-auto">
        {/* Center Board Column */}
        <div className="flex w-full max-w-[660px] flex-col justify-center">
          <div className="studio">
            <button className="rail" title="Toggle sidebar" onClick={()=>{save('compact',!compact);collapse(!compact)}}><PanelLeft/></button>
            <select aria-label="Environment" value={arena.theme} onChange={e=>setArena({...arena,theme:e.target.value})}>
              {['Classic','Wizard','Halloween','Royal','Inferno','Glacier','Medieval'].map(t=><option key={t} value={t}>{t==='Classic'?'Grandmaster':t==='Glacier'?'Frozen Kingdom':t}</option>)}
            </select>
            <select aria-label="Camera" value={arena.angle} onChange={e=>setArena({...arena,angle:+e.target.value})}>
              <option value={32}>3D · Table</option><option value={43}>3D · Low</option><option value={21}>3D · High</option><option value={0}>2D · Flat</option>
            </select>
            <button className="music" aria-pressed={arena.music} onClick={()=>setArena({...arena,music:!arena.music})}>♫ Music</button>
            <button className="premoves" title="Queue a move during the opponent’s turn. Escape or right-click cancels." aria-pressed={arena.premoves} onClick={()=>setArena({...arena,premoves:!arena.premoves})}>Premoves</button>
            <button title="Customize scene" aria-pressed={custom} onClick={()=>tune(!custom)}><SlidersHorizontal/></button>
            <button title="Focus mode" aria-pressed={focus} onClick={()=>setFocus(!focus)}><Focus/></button>
            {document.fullscreenEnabled&&<button title="Fullscreen" onClick={()=>void (full?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}>{full?<Minimize/>:<Maximize/>}</button>}
            {custom&&<div className="custom">
              <label>Pieces<select value={arena.finish} onChange={e=>setArena({...arena,finish:e.target.value as typeof arena.finish})}>{['ivory','wood','metal','marble','glass'].map(t=><option key={t}>{t}</option>)}</select></label>
              <label>Board<select value={settings.boardTheme} onChange={e=>updateSettings({boardTheme:e.target.value as GameSettings['boardTheme']})}>{['wood','green','ice','slate'].map(t=><option key={t}>{t}</option>)}</select></label>
              <label>Quality<select value={arena.quality} onChange={e=>setArena({...arena,quality:e.target.value as typeof arena.quality})}>{['low','medium','high'].map(t=><option key={t}>{t}</option>)}</select></label>
              <label>Effects<select value={settings.vfxIntensity} onChange={e=>updateSettings({vfxIntensity:e.target.value as GameSettings['vfxIntensity'],cinematicCutscenes:e.target.value==='full',animationSpeed:e.target.value==='full'?'cinematic':e.target.value==='off'?'fast':'normal'})}><option value="full">Cinematic</option><option value="subtle">Balanced</option><option value="off">Competitive</option></select></label>
              <label>Score<select value={arena.track} onChange={e=>setArena({...arena,track:e.target.value})}>{['Auto','Classic','Wizard','Halloween','Royal','Inferno','Glacier','Medieval'].map(t=><option key={t}>{t}</option>)}</select></label>
              <label>Ambience<input type="range" min="0" max="1" step=".02" value={arena.ambience} onChange={e=>setArena({...arena,ambience:+e.target.value})}/></label>
              <label>Music level<input type="range" min="0" max="1" step=".02" value={arena.gain} onChange={e=>setArena({...arena,gain:+e.target.value})}/></label>
            </div>}
          </div>
          {resume&&mode!=='online'&&<button className="resume" onClick={()=>handleJoinOnlineRoom({roomCode:resume,name:onlineName})}>Resume online · {resume} →</button>}
          {saved&&(mode!==saved.mode||!history.length)&&<button className="resume" onClick={()=>{setIsPracticing(false);setActiveTab(saved.mode==='bot'?'play':'local');createSession(saved)}}>Resume {saved.mode} · {saved.moves.length} plies →</button>}
          {/* Online Room Strip */}
          {mode === 'online' && onlineSnapshot && (
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#262421] px-3 py-1.5 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {onlineStatus==='disconnected'&&<span role="status">Opponent offline</span>}
                {onlineStatus==='reconnecting'&&<span role="status">Reconnecting…</span>}
                {onlineStatus === 'reconnecting' || onlineStatus === 'disconnected' ? (
                  <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Wifi className="h-3.5 w-3.5 text-[#81b64c]" />
                )}
                <span className="font-mono font-extrabold text-[#a3e635] max-w-24 truncate">
                  {onlineSnapshot.roomCode}
                </span>
                {onlineSeat === 'spectator' && (
                  <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                    Spectating
                  </span>
                )}
                {onlineStatus === 'waiting' && (
                  <span className="text-[11px] font-semibold text-[#fde68a] animate-pulse">
                    Waiting for opponent…
                  </span>
                )}
                {onlineSnapshot.spectatorCount > 0 && (
                  <span className="flex items-center gap-1 text-[11px] text-[#989795]">
                    <Eye className="h-3 w-3" />
                    {onlineSnapshot.spectatorCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}${window.location.pathname}?room=${onlineSnapshot.roomCode}`;
                    navigator.clipboard?.writeText(url).then(() => {
                      setCopiedInvite(true);
                      setTimeout(() => setCopiedInvite(false), 1600);
                    });
                  }}
                  className="flex items-center gap-1 rounded bg-[#383632] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#46433e]"
                >
                  {copiedInvite ? <Check className="h-3 w-3 text-[#81b64c]" /> : <Copy className="h-3 w-3" />}
                  {copiedInvite ? 'Copied!' : 'Invite Link'}
                </button>
                <button
                  type="button"
                  onClick={handleLeaveOnlineRoom}
                  className="flex items-center gap-1 rounded bg-[#383632] px-2 py-1 text-[11px] font-bold text-red-300 hover:bg-red-900/50"
                >
                  <LogOut className="h-3 w-3" />
                  Leave
                </button>
              </div>
            </div>
          )}

          {/* Live Opening Name Badge */}
          {currentOpening && (
            <div className="mb-1">
              <OpeningBadge opening={currentOpening} />
            </div>
          )}

          <PlayerBar {...playerPropsFor(topColor)} />

          <div className="flex items-stretch gap-2 sm:gap-2.5 my-0.5">
            {settings.showEvalBar && mode !== 'local' && mode !== 'online' && (
              <EvalBar evaluation={evaluation} orientation={orientation} />
            )}

            <div className="relative flex-1 min-w-0">
              {count&&<div key={count} className="count">{count}</div>}
              {impact&&isAtLatest&&<div className="impact" key={impact.id}><strong>{impact.title}</strong><span>{impact.lead?(impact.lead>0?'White +':'Black +')+Math.abs(impact.lead):'Even'} · {impact.subtitle}</span></div>}
              <ChessBoard key={session} {...arena}
                fen={displayedFen}
                orientation={orientation}
                boardTheme={settings.boardTheme}
                vfxIntensity={settings.vfxIntensity}
                animationSpeed={settings.animationSpeed}
                showCoordinates={settings.showCoordinates}
                showLegalMoves={settings.showLegalMoves}
                interactive={boardInteractive}
                allowedColor={allowedColor}
                lastMove={displayedLastMove}
                activeBanner={activeBanner}
                showCompactBanner={settings.vfxIntensity!=='off'&&(!settings.cinematicCutscenes || settings.vfxIntensity !== 'full')}
                slamSquare={slamSquare}
                hintArrow={hintArrow}
                onMove={handleBoardMove}
                vfxRef={vfxRef}
                shakeClass={shakeClass}
              />
            </div>
          </div>

          <PlayerBar {...playerPropsFor(bottomColor)} />

          {!isAtLatest && (
            <div className="mt-1 flex items-center justify-center gap-2 rounded-md border border-[#facc15]/30 bg-[#facc15]/10 px-3 py-1 text-xs font-semibold text-[#fef08a]">
              Reviewing move {viewPly + 1} of {history.length}
              <button
                type="button"
                onClick={() => setViewPly(history.length - 1)}
                className="underline hover:text-white"
              >
                Jump to live
              </button>
            </div>
          )}
        </div>

        {/* Right Panel: Gambit Explorer OR Move History */}
        <div className="w-full max-w-[660px] lg:w-[370px] lg:max-w-[370px] shrink-0 flex flex-col">
          <Archive outcome={outcome} history={history} mode={mode}/>
          <Study key={activeTab} locked={mode==='online'&&!outcome} game={displayedChess} history={history} ply={viewPly} adv={material.advantage}/>
          {activeTab === 'gambits' ? (
            <GambitExplorerPanel
              selectedGambitId={selectedGambitId}
              onSelectGambit={(g) => {
                setSelectedGambitId(g.id);
                previewGambitLine(g);
              }}
              onPreviewAnimation={previewGambitLine}
              onReplayVfxOnly={(g) => fireGambitCelebration(g, false)}
              onStartPractice={startPracticeGambit}
              onToggleHint={() => setShowHint((h) => !h)}
              isPracticing={isPracticing}
              isPreviewing={isPreviewing}
              showHint={showHint}
              practiceStatus={practiceStatus}
            />
          ) : (
            <MoveListPanel
              history={history}
              viewPly={viewPly}
              outcome={outcome}
              onSelectPly={setViewPly}
              onReplayGambit={(gambitId, isAccepted) => {
                const g = GAMBIT_MAP[gambitId];
                if (g) fireGambitCelebration(g, isAccepted);
              }}
              onFlipBoard={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
              onUndo={() => transportRef.current?.send({ type: 'undo' })}
              onResign={() =>
                transportRef.current?.send({
                  type: 'resign',
                  side: mode === 'bot' ? playerColor : displayedChess.turn(),
                })
              }
              onNewGame={() =>
                mode === 'online' ? handleOpenOnlineLobby() : setNewGameOpen(true)
              }
              pgn={pgnString}
              canUndo={history.length > 0 && !outcome && mode !== 'online'}
              isOnlineMode={mode === 'online'}
              isSpectator={mode === 'online' && onlineSeat === 'spectator'}
              drawOfferedByOpponent={
                mode === 'online' &&
                Boolean(onlineSnapshot?.drawOfferedBy) &&
                onlineSnapshot?.drawOfferedBy !== onlineSeat
              }
              drawOfferPending={
                mode === 'online' && onlineSnapshot?.drawOfferedBy === onlineSeat
              }
              onOfferDraw={() =>
                transportRef.current?.send({
                  type: 'offerDraw',
                  side: onlineSeat === 'b' ? 'b' : 'w',
                })
              }
              onAcceptDraw={() => transportRef.current?.send({ type: 'acceptDraw' })}
              onDeclineDraw={() => transportRef.current?.send({ type: 'declineDraw' })}
              headerBadge={
                mode === 'online'
                  ? `Online · ${onlineSnapshot?.roomCode ?? ''}`
                  : mode === 'bot'
                  ? `${botProfile.name} ${botProfile.rating}`
                  : 'Local 2P'
              }
            />
          )}
        </div>
      </main>

      {/* Dramatic Full-Cinema Cutscene Overlay (always pointer-events: none) */}
      {settings.vfxIntensity === 'full' && settings.cinematicCutscenes && (
        <GambitCutscene trigger={impact?null:activeBanner} checkmateBanner={checkmateOverlay} />
      )}

      {/* Modals */}
      <NewGameModal
        open={newGameOpen}
        defaultMode={mode}
        defaultDifficulty={botDifficulty}
        defaultBotLovesGambits={botLovesGambits}
        defaultTimeControl={timeControl}
        onClose={() => setNewGameOpen(false)}
        onStart={handleStartNewGame}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onUpdate={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />

      <GameOverModal
        outcome={gameOverDismissed || checkmateOverlay ? null : outcome}
        history={history}
        onClose={() => setGameOverDismissed(true)}
        onRematch={() => {
          if (mode === 'online') {
            transportRef.current?.send({ type: 'rematch' });
            return;
          }
          createSession({
            mode: mode === 'explorer' ? 'bot' : mode,
            playerColor,
            botDifficulty,
            botLovesGambits,
            timeControl,
          });
          soundEngine.playGameStart();
        }}
      />

      <OnlineLobbyModal
        open={onlineOpen}
        defaultName={onlineName}
        initialJoinCode={initialInviteCode}
        rooms={onlineRooms}
        errorMessage={onlineError}
        onRefreshRooms={() => {
          if (onlineTransportRef.current) {
            onlineTransportRef.current.requestRoomList();
          } else {
            const temp = new OnlineTransport();
            const unsub = temp.subscribe((ev) => {
              if (ev.type === 'roomsList') {
                setOnlineRooms(ev.rooms);
                unsub();
                temp.dispose();
              }
            });
            temp.requestRoomList();
          }
        }}
        onCreateRoom={handleCreateOnlineRoom}
        onJoinRoom={handleJoinOnlineRoom}
        onClose={() => setOnlineOpen(false)}
      />
    </div>
  );
}

