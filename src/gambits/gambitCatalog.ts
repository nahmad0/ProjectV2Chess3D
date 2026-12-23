import { moreGambits } from './variations.js'
import type { GambitDefinition } from '../types/chess.js';

/**
 * Core Chess Gambits with bespoke Canvas VFX profiles and audio stings.
 * Every move array is verified legal SAN from the standard starting position by Vitest.
 */
const core: GambitDefinition[] = [
  {
    id: 'queens-gambit',
    name: "Queen's Gambit",
    eco: 'D06',
    color: 'w',
    category: 'royal',
    moves: ['d4', 'd5', 'c4'],
    acceptedContinuation: ['dxc4', 'e3', 'b5', 'a4'],
    focusSquares: ['c4', 'd4'],
    targetSquares: ['d5', 'c6'],
    accentPrimary: '#f6c453',
    accentSecondary: '#fff1b8',
    glowColor: 'rgba(246, 196, 83, 0.55)',
    tagline: 'Offer the wing pawn. Seize the crown.',
    description:
      'One of the oldest and soundest openings in chess. White offers the c-pawn to deflect Black’s central d5 pawn and dominate the center with classical grace.',
    difficulty: 'Beginner',
    evalHint: 'Study',
    shake: 'light',
    soundProfile: 'royal',
    voiceLine: "The Queen's Gambit! Seize the crown.",
    acceptedVoiceLine: 'Accepted! Let the battle begin.',
    iconKey: 'crown',
  },
  {
    id: 'kings-gambit',
    name: "King's Gambit",
    eco: 'C30',
    color: 'w',
    category: 'fire',
    moves: ['e4', 'e5', 'f4'],
    acceptedContinuation: ['exf4', 'Nf3', 'g5', 'h4'],
    focusSquares: ['f4'],
    targetSquares: ['e5', 'f7', 'd5'],
    accentPrimary: '#ff5a1f',
    accentSecondary: '#ffc83d',
    glowColor: 'rgba(255, 90, 31, 0.6)',
    tagline: 'Ignite the f-file. Strike without fear.',
    description:
      'The romantic era’s fiery classic! White tears open the f-file at the cost of a pawn, racing to target Black’s vulnerable f7 square with blistering speed.',
    difficulty: 'Sharp',
    evalHint: 'Study',
    shake: 'medium',
    soundProfile: 'fire',
    voiceLine: "The King's Gambit! Let the board burn!",
    acceptedVoiceLine: 'Gambit accepted! Fire unleashed!',
    iconKey: 'flame',
  },
  {
    id: 'stafford-gambit',
    name: 'Stafford Gambit',
    eco: 'C42',
    color: 'b',
    category: 'trap',
    moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'Nc6'],
    acceptedContinuation: ['Nxc6', 'dxc6', 'd3', 'Bc5'],
    focusSquares: ['c6', 'e5'],
    targetSquares: ['f2', 'g4', 'd4'],
    accentPrimary: '#10e89b',
    accentSecondary: '#a855f7',
    glowColor: 'rgba(16, 232, 155, 0.5)',
    tagline: 'A venomous lure waiting in the shadows.',
    description:
      'Objectively dubious, practically lethal. Black sacrifices a pawn to unleash rapid piece activity and dozens of razor-sharp checkmating traps against unprepared opponents.',
    difficulty: 'Sharp',
    evalHint: 'Study',
    shake: 'light',
    soundProfile: 'trap',
    voiceLine: 'Stafford Gambit! Beware the venom.',
    acceptedVoiceLine: 'The trap is sprung!',
    iconKey: 'venom',
  },
  {
    id: 'fried-liver',
    name: 'Fried Liver Attack',
    eco: 'C57',
    color: 'w',
    category: 'solar',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Nxd5', 'Nxf7'],
    acceptedContinuation: ['Kxf7', 'Qf3+', 'Ke6', 'Nc3'],
    focusSquares: ['f7'],
    targetSquares: ['d5', 'e6', 'g5', 'c4'],
    accentPrimary: '#ff7b00',
    accentSecondary: '#fff3a1',
    glowColor: 'rgba(255, 123, 0, 0.72)',
    tagline: 'Sacrifice the knight. Drag the king into the fire.',
    description:
      'The legendary knight sacrifice on f7! White forks the queen and rook, luring Black’s monarch out into the center of the board under relentless attack.',
    difficulty: 'Intermediate',
    evalHint: 'Study',
    shake: 'heavy',
    soundProfile: 'solar',
    voiceLine: 'Fried Liver Attack! Absolute devastation!',
    acceptedVoiceLine: 'The king is dragged into the fire!',
    iconKey: 'sun',
  },
  {
    id: 'englund-gambit',
    name: 'Englund Gambit',
    eco: 'A40',
    color: 'b',
    category: 'trap',
    moves: ['d4', 'e5'],
    acceptedContinuation: ['dxe5', 'Nc6', 'Nf3', 'Qe7'],
    focusSquares: ['e5', 'd4'],
    targetSquares: ['b2', 'c5', 'e1'],
    accentPrimary: '#a78bfa',
    accentSecondary: '#f43f5e',
    glowColor: 'rgba(167, 139, 250, 0.55)',
    tagline: 'Set the snare on move one.',
    description:
      'Black’s cheeky surprise against 1. d4. White can stay better with precise play, but one careless grab invites vicious queen traps along the b2–g7 diagonal.',
    difficulty: 'Beginner',
    evalHint: 'Study',
    shake: 'light',
    soundProfile: 'trap',
    voiceLine: 'Englund Gambit! A trap in the dark.',
    acceptedVoiceLine: 'Accepted! Watch your queen diagonal.',
    iconKey: 'snare',
  },
  {
    id: 'evans-gambit',
    name: 'Evans Gambit',
    eco: 'C51',
    color: 'w',
    category: 'cavalry',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4'],
    acceptedContinuation: ['Bxb4', 'c3', 'Ba5', 'd4'],
    focusSquares: ['b4'],
    targetSquares: ['c5', 'd4', 'f7'],
    accentPrimary: '#38bdf8',
    accentSecondary: '#facc15',
    glowColor: 'rgba(56, 189, 248, 0.58)',
    tagline: 'Fire the broadside. Storm the center.',
    description:
      'Invented by Captain William Evans, this daring flank sacrifice blasts the bishop off c5 so White can build an unstoppable pawn center and attack with huge tempo.',
    difficulty: 'Intermediate',
    evalHint: 'Study',
    shake: 'medium',
    soundProfile: 'cavalry',
    voiceLine: 'Evans Gambit! Fire the broadside!',
    acceptedVoiceLine: 'Broadside accepted! Full tempo ahead!',
    iconKey: 'cannon',
  },
  {
    id: 'danish-gambit',
    name: 'Danish Gambit',
    eco: 'C21',
    color: 'w',
    category: 'frost',
    moves: ['e4', 'e5', 'd4', 'exd4', 'c3'],
    acceptedContinuation: ['dxc3', 'Bc4', 'cxb2', 'Bxb2'],
    focusSquares: ['c3', 'd4'],
    targetSquares: ['a1', 'h8', 'b2', 'g7'],
    accentPrimary: '#67e8f9',
    accentSecondary: '#e0f2fe',
    glowColor: 'rgba(103, 232, 249, 0.62)',
    tagline: 'Two pawns for twin laser-beam bishops.',
    description:
      'White invites Black to feast on pawns while opening razor-sharp diagonals. When accepted in full, White’s bishops slice straight across the board at Black’s kingside.',
    difficulty: 'Intermediate',
    evalHint: 'Study',
    shake: 'medium',
    soundProfile: 'frost',
    voiceLine: 'Danish Gambit! Twin blades of frost!',
    acceptedVoiceLine: 'Accepted! The diagonals awaken!',
    iconKey: 'snowflake',
  },
  {
    id: 'budapest-gambit',
    name: 'Budapest Gambit',
    eco: 'A51',
    color: 'b',
    category: 'cavalry',
    moves: ['d4', 'Nf6', 'c4', 'e5'],
    acceptedContinuation: ['dxe5', 'Ng4', 'Bf4', 'Nc6'],
    focusSquares: ['e5', 'd4'],
    targetSquares: ['g4', 'c6', 'e5'],
    accentPrimary: '#f59e0b',
    accentSecondary: '#fde68a',
    glowColor: 'rgba(245, 158, 11, 0.55)',
    tagline: 'Charge straight into the central dust.',
    description:
      'An energetic counter-gambit against the Queen’s Gambit setup. Black sacrifices a pawn to launch a cavalry rush targeting e5 and the white kingside.',
    difficulty: 'Intermediate',
    evalHint: 'Study',
    shake: 'medium',
    soundProfile: 'cavalry',
    voiceLine: 'Budapest Gambit! Sound the charge!',
    acceptedVoiceLine: 'Accepted! Cavalry inbound!',
    iconKey: 'horse',
  },
  {
    id: 'benko-gambit',
    name: 'Benko Gambit',
    eco: 'A57',
    color: 'b',
    category: 'siege',
    moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5'],
    acceptedContinuation: ['cxb5', 'a6', 'bxa6', 'Bxa6'],
    focusSquares: ['b5', 'a6'],
    targetSquares: ['a1', 'b1', 'a2', 'b2'],
    accentPrimary: '#d97706',
    accentSecondary: '#cbd5e1',
    glowColor: 'rgba(217, 119, 6, 0.52)',
    tagline: 'Enduring pressure down the a- and b-files.',
    description:
      'Unlike tactical gambits, the Benko offers a pawn for long-term positional siege! Black’s rooks and fianchettoed bishop hammer White’s queenside for the rest of the game.',
    difficulty: 'Intermediate',
    evalHint: 'Study',
    shake: 'medium',
    soundProfile: 'siege',
    voiceLine: 'Benko Gambit! The siege begins.',
    acceptedVoiceLine: 'Accepted! Queenside avalanche!',
    iconKey: 'shield',
  },
  {
    id: 'scotch-gambit',
    name: 'Scotch Gambit',
    eco: 'C44',
    color: 'w',
    category: 'storm',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Bc4'],
    acceptedContinuation: ['Bc5', 'c3', 'dxc3', 'Bxf7+'],
    focusSquares: ['c4', 'd4'],
    targetSquares: ['f7', 'e5', 'b5'],
    accentPrimary: '#93c5fd',
    accentSecondary: '#e2e8f0',
    glowColor: 'rgba(147, 197, 253, 0.65)',
    tagline: 'Development first. Thunder follows.',
    description:
      'Instead of recapturing on d4 immediately, White develops the bishop to c4 with lightning speed, lining up immediate pressure against f7.',
    difficulty: 'Beginner',
    evalHint: 'Study',
    shake: 'medium',
    soundProfile: 'storm',
    voiceLine: 'Scotch Gambit! Feel the thunder!',
    acceptedVoiceLine: 'The storm intensifies!',
    iconKey: 'bolt',
  },
  {
    id: 'traxler-counterattack',
    name: 'Traxler Counterattack',
    eco: 'C57',
    color: 'b',
    category: 'eclipse',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'Bc5'],
    acceptedContinuation: ['Nxf7', 'Bxf2+', 'Kxf2', 'Nxe4+'],
    focusSquares: ['c5', 'f2'],
    targetSquares: ['f7', 'f2', 'e4'],
    accentPrimary: '#e11d48',
    accentSecondary: '#818cf8',
    glowColor: 'rgba(225, 29, 72, 0.65)',
    tagline: 'Ignore the threat. Strike back twice as hard.',
    description:
      'One of chess’s wildest counter-sacrifices! White threatens f7, and Black calmly aims straight at f2 with Bc5, daring White to trigger an apocalyptic tactical storm.',
    difficulty: 'Sharp',
    evalHint: 'Study',
    shake: 'heavy',
    soundProfile: 'eclipse',
    voiceLine: 'Traxler Counterattack! Total chaos!',
    acceptedVoiceLine: 'Blood moon rising! Brace for impact!',
    iconKey: 'moon',
  },
  {
    id: 'halloween-gambit',
    name: 'Halloween Gambit',
    eco: 'C47',
    color: 'w',
    category: 'phantom',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Nxe5'],
    acceptedContinuation: ['Nxe5', 'd4', 'Ng6', 'e5'],
    focusSquares: ['e5'],
    targetSquares: ['d4', 'c6', 'f6'],
    accentPrimary: '#fb923c',
    accentSecondary: '#c084fc',
    glowColor: 'rgba(251, 146, 60, 0.62)',
    tagline: 'A whole knight vanished into the night.',
    description:
      'Pure psychological chaos! White sacrifices a full knight just to drive Black’s horses backward with a rolling steamroller of central pawns.',
    difficulty: 'Sharp',
    evalHint: 'Study',
    shake: 'heavy',
    soundProfile: 'phantom',
    voiceLine: 'Halloween Gambit! A knight vanishes into the night!',
    acceptedVoiceLine: 'Accepted! Here come the pawns!',
    iconKey: 'ghost',
  },
  {
    id: 'smith-morra',
    name: 'Smith-Morra Gambit',
    eco: 'B21',
    color: 'w',
    category: 'blade',
    moves: ['e4', 'c5', 'd4', 'cxd4', 'c3'],
    acceptedContinuation: ['dxc3', 'Nxc3', 'Nc6', 'Nf3'],
    focusSquares: ['c3', 'd4'],
    targetSquares: ['c6', 'd6', 'f7'],
    accentPrimary: '#22d3ee',
    accentSecondary: '#f8fafc',
    glowColor: 'rgba(34, 211, 238, 0.6)',
    tagline: 'Carve open the Sicilian with pure tempo.',
    description:
      'Hate grinding closed Sicilians? The Smith-Morra slashes straight through Black’s c-file fortress, giving White effortless piece coordination and open central files.',
    difficulty: 'Beginner',
    evalHint: 'Study',
    shake: 'light',
    soundProfile: 'blade',
    voiceLine: 'Smith-Morra Gambit! Slice through the Sicilian!',
    acceptedVoiceLine: 'Accepted! Pure development!',
    iconKey: 'sword',
  },
  {
    id: 'blackmar-diemer',
    name: 'Blackmar-Diemer Gambit',
    eco: 'D00',
    color: 'w',
    category: 'piston',
    moves: ['d4', 'd5', 'e4', 'dxe4', 'Nc3'],
    acceptedContinuation: ['Nf6', 'f3', 'exf3', 'Nxf3'],
    focusSquares: ['e4', 'c3'],
    targetSquares: ['f3', 'f7', 'd5'],
    accentPrimary: '#f59e0b',
    accentSecondary: '#94a3b8',
    glowColor: 'rgba(245, 158, 11, 0.58)',
    tagline: 'Open every valve. Attack relentlessly.',
    description:
      'White meets 1...d5 with 2. e4! and follows with Nc3 and f3, building a roaring attack machine aimed directly at the black king.',
    difficulty: 'Intermediate',
    evalHint: 'Study',
    shake: 'medium',
    soundProfile: 'piston',
    voiceLine: 'Blackmar-Diemer Gambit! Full steam ahead!',
    acceptedVoiceLine: 'Accepted! Pressure rising!',
    iconKey: 'cog',
  },
  {
    id: 'elephant-gambit',
    name: 'Elephant Gambit',
    eco: 'C40',
    color: 'b',
    category: 'seismic',
    moves: ['e4', 'e5', 'Nf3', 'd5'],
    acceptedContinuation: ['exd5', 'e4', 'Qe2', 'Nf6'],
    focusSquares: ['d5'],
    targetSquares: ['e4', 'f3', 'c4'],
    accentPrimary: '#eab308',
    accentSecondary: '#a16207',
    glowColor: 'rgba(234, 179, 8, 0.56)',
    tagline: 'Shake the center with bold defiance.',
    description:
      'A gutsy counterstrike right on move two! Black stomps the central d5 square, immediately threatening to shove e4 and scatter White’s cavalry.',
    difficulty: 'Beginner',
    evalHint: 'Study',
    shake: 'heavy',
    soundProfile: 'seismic',
    voiceLine: 'Elephant Gambit! Shake the earth!',
    acceptedVoiceLine: 'Accepted! Tremors in the center!',
    iconKey: 'mountain',
  },

  {
    "id": "study-c29",
    "name": "Vienna Gambit",
    "eco": "C29",
    "moves": [
      "e4",
      "e5",
      "Nc3",
      "Nf6",
      "f4"
    ],
    "acceptedContinuation": [
      "exf4",
      "e5",
      "Qe7",
      "Qe2"
    ],
    "description": "Chase the knight with e5. Black can decline immediately with d5 to challenge the center.",
    "tagline": "Chase the knight with e5.",
    "focusSquares": [
      "f4"
    ],
    "targetSquares": [
      "f4"
    ],
    "color": "w",
    "voiceLine": "Vienna Gambit!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Intermediate",
    "evalHint": "Study",
    "shake": "medium",
    "category": "royal",
    "soundProfile": "royal",
    "iconKey": "crown",
    "accentPrimary": "#70dacb",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-d08",
    "name": "Albin Countergambit",
    "eco": "D08",
    "moves": [
      "d4",
      "d5",
      "c4",
      "e5"
    ],
    "acceptedContinuation": [
      "dxe5",
      "d4",
      "Nf3",
      "Nc6"
    ],
    "description": "The advanced d4 pawn denies c3 to the knight. White can undermine it with e3 after developing.",
    "tagline": "The advanced d4 pawn denies c3 to the knight.",
    "focusSquares": [
      "e5"
    ],
    "targetSquares": [
      "e5"
    ],
    "color": "b",
    "voiceLine": "Albin Countergambit!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Sharp",
    "evalHint": "Study",
    "shake": "medium",
    "category": "fire",
    "soundProfile": "fire",
    "iconKey": "crown",
    "accentPrimary": "#e4b565",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-c31",
    "name": "Falkbeer Countergambit",
    "eco": "C31",
    "moves": [
      "e4",
      "e5",
      "f4",
      "d5"
    ],
    "acceptedContinuation": [
      "exd5",
      "e4",
      "d3",
      "Nf6"
    ],
    "description": "Use e4 to deny the knight its best square. White should challenge the wedge before Black castles.",
    "tagline": "Use e4 to deny the knight its best square.",
    "focusSquares": [
      "d5"
    ],
    "targetSquares": [
      "d5"
    ],
    "color": "b",
    "voiceLine": "Falkbeer Countergambit!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Intermediate",
    "evalHint": "Study",
    "shake": "medium",
    "category": "royal",
    "soundProfile": "royal",
    "iconKey": "crown",
    "accentPrimary": "#70dacb",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-c40",
    "name": "Latvian Gambit",
    "eco": "C40",
    "moves": [
      "e4",
      "e5",
      "Nf3",
      "f5"
    ],
    "acceptedContinuation": [
      "Nxe5",
      "Qf6",
      "d4",
      "d6"
    ],
    "description": "Black attacks e4 but weakens the king. White can support the knight on e5 with d4 and gain time against the queen.",
    "tagline": "Black attacks e4 but weakens the king.",
    "focusSquares": [
      "f5"
    ],
    "targetSquares": [
      "e5"
    ],
    "color": "b",
    "voiceLine": "Latvian Gambit!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Sharp",
    "evalHint": "Study",
    "shake": "medium",
    "category": "fire",
    "soundProfile": "fire",
    "iconKey": "crown",
    "accentPrimary": "#e4b565",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-c44",
    "name": "G\u00f6ring Gambit",
    "eco": "C44",
    "moves": [
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "d4",
      "exd4",
      "c3"
    ],
    "acceptedContinuation": [
      "dxc3",
      "Nxc3",
      "Bb4",
      "Bc4"
    ],
    "description": "Recapture with the knight to develop. Watch the pin from b4 before opening more lines.",
    "tagline": "Recapture with the knight to develop.",
    "focusSquares": [
      "c3"
    ],
    "targetSquares": [
      "c3"
    ],
    "color": "w",
    "voiceLine": "G\u00f6ring Gambit!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Intermediate",
    "evalHint": "Study",
    "shake": "medium",
    "category": "royal",
    "soundProfile": "royal",
    "iconKey": "crown",
    "accentPrimary": "#70dacb",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-b20",
    "name": "Wing Gambit",
    "eco": "B20",
    "moves": [
      "e4",
      "c5",
      "b4"
    ],
    "acceptedContinuation": [
      "cxb4",
      "a3",
      "d5",
      "exd5"
    ],
    "description": "Divert the c-pawn so White can build a center. Black should hit e4 with d5 before taking more material.",
    "tagline": "Divert the c-pawn so White can build a center.",
    "focusSquares": [
      "b4"
    ],
    "targetSquares": [
      "b4"
    ],
    "color": "w",
    "voiceLine": "Wing Gambit!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Sharp",
    "evalHint": "Study",
    "shake": "medium",
    "category": "fire",
    "soundProfile": "fire",
    "iconKey": "crown",
    "accentPrimary": "#e4b565",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-b01",
    "name": "Icelandic Gambit",
    "eco": "B01",
    "moves": [
      "e4",
      "d5",
      "exd5",
      "Nf6",
      "c4",
      "e6"
    ],
    "acceptedContinuation": [
      "dxe6",
      "Bxe6",
      "d4",
      "Bb4+"
    ],
    "description": "The bishop develops with tempo against c4. Black can pin on b4 and castle quickly, while White needs to consolidate.",
    "tagline": "The bishop develops with tempo against c4.",
    "focusSquares": [
      "e6"
    ],
    "targetSquares": [
      "e6"
    ],
    "color": "b",
    "voiceLine": "Icelandic Gambit!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Intermediate",
    "evalHint": "Study",
    "shake": "medium",
    "category": "royal",
    "soundProfile": "royal",
    "iconKey": "crown",
    "accentPrimary": "#70dacb",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-c89",
    "name": "Marshall Attack",
    "eco": "C89",
    "moves": [
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bb5",
      "a6",
      "Ba4",
      "Nf6",
      "O-O",
      "Be7",
      "Re1",
      "b5",
      "Bb3",
      "O-O",
      "c3",
      "d5"
    ],
    "acceptedContinuation": [
      "exd5",
      "Nxd5",
      "Nxe5",
      "Nxe5",
      "Rxe5",
      "c6"
    ],
    "description": "Black offers a central pawn for rapid kingside pressure. The move c6 supports d5 and prepares a queen lift toward h4.",
    "tagline": "Black offers a central pawn for rapid kingside pressure.",
    "focusSquares": [
      "d5"
    ],
    "targetSquares": [
      "d5"
    ],
    "color": "b",
    "voiceLine": "Marshall Attack!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Sharp",
    "evalHint": "Study",
    "shake": "medium",
    "category": "fire",
    "soundProfile": "fire",
    "iconKey": "crown",
    "accentPrimary": "#e4b565",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-a02",
    "name": "From's Gambit",
    "eco": "A02",
    "moves": [
      "f4",
      "e5"
    ],
    "acceptedContinuation": [
      "fxe5",
      "d6",
      "exd6",
      "Bxd6"
    ],
    "description": "Black opens the diagonal toward h2. White needs Nf3 to cover h4 and avoid an early queen check.",
    "tagline": "Black opens the diagonal toward h2.",
    "focusSquares": [
      "e5"
    ],
    "targetSquares": [
      "e5"
    ],
    "color": "b",
    "voiceLine": "From's Gambit!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Intermediate",
    "evalHint": "Study",
    "shake": "medium",
    "category": "royal",
    "soundProfile": "royal",
    "iconKey": "crown",
    "accentPrimary": "#70dacb",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-c21",
    "name": "Danish Gambit \u00b7 Double sacrifice",
    "eco": "C21",
    "moves": [
      "e4",
      "e5",
      "d4",
      "exd4",
      "c3",
      "dxc3",
      "Bc4"
    ],
    "acceptedContinuation": [
      "cxb2",
      "Bxb2",
      "d5",
      "Bxd5"
    ],
    "description": "Both bishops point at the kingside. Black can return material with d5 to reduce the pressure.",
    "tagline": "Both bishops point at the kingside.",
    "focusSquares": [
      "c4"
    ],
    "targetSquares": [
      "b2"
    ],
    "color": "w",
    "voiceLine": "Danish Gambit \u00b7 Double sacrifice!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Sharp",
    "evalHint": "Study",
    "shake": "medium",
    "category": "fire",
    "soundProfile": "fire",
    "iconKey": "crown",
    "accentPrimary": "#e4b565",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-c02",
    "name": "Milner-Barry Gambit",
    "eco": "C02",
    "moves": [
      "e4",
      "e6",
      "d4",
      "d5",
      "e5",
      "c5",
      "c3",
      "Nc6",
      "Nf3",
      "Qb6",
      "Bd3"
    ],
    "acceptedContinuation": [
      "cxd4",
      "cxd4",
      "Nxd4",
      "Nxd4",
      "Qxd4",
      "O-O"
    ],
    "description": "White allows the queen to take d4 to speed development. Look for rook pressure down the e-file and avoid trading active pieces.",
    "tagline": "White allows the queen to take d4 to speed development.",
    "focusSquares": [
      "d3"
    ],
    "targetSquares": [
      "d4"
    ],
    "color": "w",
    "voiceLine": "Milner-Barry Gambit!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Intermediate",
    "evalHint": "Study",
    "shake": "medium",
    "category": "royal",
    "soundProfile": "royal",
    "iconKey": "crown",
    "accentPrimary": "#70dacb",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  },
  {
    "id": "study-e10",
    "name": "Blumenfeld Countergambit",
    "eco": "E10",
    "moves": [
      "d4",
      "Nf6",
      "c4",
      "e6",
      "Nf3",
      "c5",
      "d5",
      "b5"
    ],
    "acceptedContinuation": [
      "dxe6",
      "fxe6",
      "cxb5",
      "d5"
    ],
    "description": "Black gives up a wing pawn for a broad center. White can target the pawn chain before the bishops become active.",
    "tagline": "Black gives up a wing pawn for a broad center.",
    "focusSquares": [
      "b5"
    ],
    "targetSquares": [
      "e6"
    ],
    "color": "b",
    "voiceLine": "Blumenfeld Countergambit!",
    "acceptedVoiceLine": "The challenge is accepted.",
    "difficulty": "Sharp",
    "evalHint": "Study",
    "shake": "medium",
    "category": "fire",
    "soundProfile": "fire",
    "iconKey": "crown",
    "accentPrimary": "#e4b565",
    "accentSecondary": "#fff1b8",
    "glowColor": "rgba(246,196,83,.55)"
  }

];

export const GAMBIT_CATALOG = [...core, ...moreGambits(core)]

export const GAMBIT_MAP: Record<string, GambitDefinition> = Object.fromEntries(
  GAMBIT_CATALOG.map((g) => [g.id, g])
);

export const GAMBIT_CATEGORY_LABELS: Record<string, string> = {
  all: 'All Gambits',
  w: 'White Gambits',
  b: 'Black Gambits',
  Beginner: 'Beginner',
  Intermediate: 'Intermediate',
  Sharp: 'Sharp Traps',
};

