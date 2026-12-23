import type { GambitDefinition } from '../types/chess.js'

// Trigger positions from lichess-org/chess-openings, CC0. See STUDY.md.
const lines = [
  ["Grob Gambit","A00","g4 d5 Bg2","Bxg4 c4 c6","c6 h3","The g4 pawn distracts the bishop. Strike d5 with c4 and pressure b7 from g2.","Keep the center intact with c6. Chasing h3 can cost b7."],
  ["Lisitsyn Gambit","A04","Nf3 f5 e4","fxe4 Ng5 Nf6","d6 d4","Offer e4 to draw the f-pawn away and use Ng5 to attack e4 and h7.","Support e4 with Nf6 and avoid opening the kingside further."],
  ["Tennison Gambit","A06","e4 d5 Nf3","dxe4 Ng5 Nf6","Nf6 e5","Trade the e-pawn for a knight jump to g5 and pressure on f7.","Use Nf6 to cover e4. Watch for a discovered attack on the queen after d3."],
  ["English Wing Gambit","A30","c4 c5 b4","cxb4 d4 Nf6","Nf6 bxc5","Spend the b-pawn to remove Black’s control of d4 and claim the center.","Challenge d4 with Nf6 and d5 instead of spending time protecting b4."],
  ["Budapest · Fajarowicz Defense","A51","d4 Nf6 c4 e5 dxe5 Ne4","a3 Nc6 Nf3","Nf3 Nc6","Leave the e-pawn behind for a knight outpost on e4 and threats of Bb4+.","Play a3 to prevent Bb4+. Grabbing more pawns before developing invites checks."],
  ["Staunton Gambit","A82","d4 f5 e4","fxe4 Nc3 Nf6 Bg5","d6 Nc3","Offer the e-pawn so Nc3 comes with tempo. Pin the f6 knight and undermine e4.","Develop with Nf6. Defending the extra pawn with a queen move wastes time."],
  ["Portuguese Gambit","B01","e4 d5 exd5 Nf6 d4 Bg4","f3 Bf5 c4 e6","Be2 Bxe2 Qxe2","Delay recovering the d5 pawn to develop the bishop with a threat on d1.","Meet Bg4 with Be2 if you want a trade. Beware weakening the e3 square with f3."],
  ["Sicilian · Tal Gambit","B21","e4 c5 f4 d5 exd5 Nf6","c4 e6 dxe6","Nc3 Nxd5","Leave the d-pawn on d5 for now. The knight pressures d5 and e6 can break the chain.","Develop with Nc3 and allow Nxd5. Holding the pawn can leave d4 weak."],
  ["French Wing Gambit","C00","e4 e6 Nf3 d5 e5 c5 b4","cxb4 a3 Nc6","b6 bxc5","Offer b4 to divert the c-pawn from d4 and reinforce the e5 wedge.","Develop with Nc6 and pressure e5. Do not let pawn hunting delay counterplay."],
  ["Boden-Kieseritzky Gambit","C27","e4 e5 Nf3 Nf6 Bc4 Nxe4 Nc3","Nxc3 dxc3 f6","Nf6 Nxe5","White gives up the e-pawn to open the d-file and aim the bishop at f7.","After the exchange guard e5 with f6. Beware a knight jump to g5."],
  ["Muzio Gambit","C37","e4 e5 f4 exf4 Nf3 g5 Bc4 g4 O-O","gxf3 Qxf3 Qf6","d5 exd5","White castles into a knight sacrifice. Queen and rook can then pile up on f7.","After Qxf3 try Qf6 to offer a trade. Do not ignore the pressure from c4."],
  ["Allgaier Gambit","C39","e4 e5 f4 exf4 Nf3 g5 h4 g4 Ng5","h6 Nxf7 Kxf7","Nf6 Nc3","White’s f-pawn buys time to send the knight toward f7. The knight can become trapped.","Use h6 to challenge the knight. After Nxf7 take with the king before seeking more material."],
  ["Kieseritzky Gambit","C39","e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5","Nf6 d4 d6","d6 Nxg4","After sacrificing f4, attack g4 with the knight while keeping f7 in sight.","Use Nf6 to pressure e4. Pushing g3 too early can leave the f4 pawn stranded."],
  ["Cochrane Gambit","C42","e4 e5 Nf3 Nf6 Nxe5 d6 Nxf7","Kxf7 d4 Be7","Ke7 Nxh8","Trade the knight for two pawns and a central pawn mass. Open lines before the king escapes.","Capture on f7 and prepare to shelter the king. Retreating to e7 leaves h8 attacked."],
  ["Belgrade Gambit","C47","e4 e5 Nf3 Nc6 Nc3 Nf6 d4 exd4 Nd5","Nxe4 Qe2 f5","Be7 Bf4","Offer the e4 pawn as well as d4 for a knight on d5 and pressure on c7.","Try Be7 to prepare castling. Taking e4 allows a pin along the e-file."],
  ["Jerome Gambit","C50","e4 e5 Nf3 Nc6 Bc4 Bc5 Bxf7+","Kxf7 Nxe5+ Nxe5","Ke7 Bb3","The bishop gives itself up for the f-pawn to draw the king forward. Nxe5+ raises the stakes.","Take on f7 and meet Nxe5+ with Nxe5. Running away immediately leaves the bishop alive."],
  ["Nakhmanson Gambit","C56","e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4 O-O Nxe4 Nc3","dxc3 Bxf7+ Kxf7","Nxc3 bxc3","Offer the knight on c3 to bring the rook to the e-file and lure the king onto f7.","Prefer Nxc3 to trade knights. Taking with the pawn lets White force the king out with Bxf7+."],
  ["Max Lange Attack","C56","e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 O-O Bc5 e5","d5 exf6 dxc4","Ng4 Bf4","Temporarily concede the d-pawn for a lead in development. The e5 push attacks f6.","Counterattack the bishop with d5. Retreating the knight gives White time to develop."],
  ["Schliemann Defense","C63","e4 e5 Nf3 Nc6 Bb5 f5","exf5 e4 Qe2","Nc3 fxe4","Risk the f-pawn to destroy the e4 center and chase the f3 knight.","Develop with Nc3. Grabbing the pawn lets e4 drive your knight away."],
  ["Spanish Wing Gambit","C64","e4 e5 Nf3 Nc6 Bb5 Bc5 b4","Bxb4 c3 Be7","Bb6 a4","Use the b-pawn to pull the bishop onto b4, then gain time for d4 with c3.","Retreat to b6 to decline. After taking, avoid leaving the bishop exposed to a second pawn attack."],
  ["Hübsch Gambit","D00","d4 Nf6 Nc3 d5 e4","Nxe4 Nxe4 dxe4","e6 e5","Offer the e-pawn for an open position. The central exchanges give White room to develop.","Exchange knights before taking on e4. Avoid queen sorties while White develops with tempo."],
  ["Slav · Winawer Countergambit","D10","d4 d5 c4 c6 Nc3 e5","dxe5 d4 Ne4","e3 exd4","Give up e5 and push d4 to drive the knight away from c3.","After taking, retreat to e4 when attacked. Do not forget that d4 controls c3 and e3."],
  ["Semi-Slav · Marshall Gambit","D31","d4 d5 c4 e6 Nc3 c6 e4","dxe4 Nxe4 Bb4+","Nf6 e5","An e-pawn offer opens the center. After Bb4+ the e4 knight may fall while White attacks g7.","Use Bb4+ after the exchanges. Count threats to g7 before grabbing a second pawn."]
]

export const variations = lines.map(([name, eco, sequence, sample, alternative, description, defense]) => {
  const moves = sequence.split(' ')
  const id = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-')
  return {id, name, eco, moves, sample, alternative, description, defense}
})

export function moreGambits(base: GambitDefinition[]): GambitDefinition[] {
  return variations.map(({id, name, eco, moves, sample, description}, i) => {
    const last = moves[moves.length-1]
    const square = last==='O-O' ? 'f3' : last.replace(/[+#]/g,'').slice(-2)
    const {category, shake, soundProfile, iconKey, accentPrimary, accentSecondary, glowColor} = base[i%15]
    return {
      id, name, eco, moves, category, shake, soundProfile, iconKey, accentPrimary, accentSecondary, glowColor,
      acceptedContinuation:sample.split(' '), description, tagline:description.split('.')[0]+'.',
      focusSquares:[square as GambitDefinition['focusSquares'][number]],
      targetSquares:Array.from(new Set(description.match(/[a-h][1-8]/g))) as GambitDefinition['focusSquares'],
      color:moves.length%2?'w':'b', voiceLine:name+'!', acceptedVoiceLine:'The line continues.',
      difficulty:/knight sacrifice|gives itself|king out|f7|checks/.test(description)?'Sharp':'Intermediate', evalHint:'Study'
    }
  })
}
