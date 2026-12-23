import {variations} from './variations'
import {Chess} from 'chess.js'
import type { GambitDefinition } from '../types/chess'

const original: Record<string,[string,string]> = {
  'queens-gambit':['e6 Nc3 Nf6','Hold d5 with e6. Trying to keep the c4 pawn with b5 gives White an a4 lever.'],
  'kings-gambit':['Bc5 Nf3 d6','Develop with Bc5 to discourage castling. After taking on f4 avoid delaying development to defend it.'],
  'stafford-gambit':['d4 Nxe5 dxe5','After the knight exchange play d3 to guard e4. Watch for Ng4 and attacks on f2.'],
  'fried-liver':['Kxf7 Qf3+ Kg8','Taking is forced if Black wants material for the fork. Try Ke6 after Qf3+ to guard the knight on d5.'],
  'englund-gambit':['d5 Bc5','After taking, cover e5 with Nf3. Watch for Qb4+ attacking b2.'],
  'evans-gambit':['Bb6 a4','Decline with Bb6. If you take, be ready for c3 and d4 with tempo.'],
  'danish-gambit':['d5 exd5 Qxd5','Strike with d5 before White gets two active bishops. Holding every pawn leaves f7 vulnerable.'],
  'budapest-gambit':['Nf3 e4','After dxe5 Ng4 play Bf4. Protecting e5 with pawns can weaken your king.'],
  'benko-gambit':['Nf3 g6','Develop with Nf3. If accepting, avoid a slow setup that concedes the a-file.'],
  'scotch-gambit':['Nf6 e5 d5','Counter e5 with d5 to attack the c4 bishop. Trying to hold d4 costs time.'],
  'traxler-counterattack':['Bxf7+ Ke7 Bb3','Check with the bishop first. The tempting knight fork allows Bxf2+ with tempo.'],
  'halloween-gambit':['Nxe5 d4 Nc6','Take the knight and retreat to g6 after d4. Watch for e5 hitting the other knight.'],
  'smith-morra':['Nf6 e5 Nd5','Decline with Nf6. After accepting, watch the open c-file before placing your queen on c7.'],
  'blackmar-diemer':['e5 dxe5','Develop with Nf6. Avoid early queen raids while White mobilizes on the f-file.'],
  'elephant-gambit':['Nxe5 Bd6','After exd5 e4 pin the pawn with Qe2. An automatic knight retreat concedes space.'],
  'study-c29':['d5 fxe5 Nxe4','Counter with d5. Taking f4 gives White e5 with tempo on the knight.'],
  'study-d08':['e3 exd4 exd4','After taking on e5 play Nf3 before e3. An early e3 lets Black check on b4.'],
  'study-c31':['exd5 exf4 Nf3','After exd5 e4 challenge the advanced pawn with d3. Do not let e4 deny your knight f3 for free.'],
  'study-c40':['d4 fxe4 Nxe5','Take e5 and follow Qf6 with d4. Watch the exposed diagonal to h4.'],
  'study-c44':['d5 exd5 Qxd5','Break with d5. If accepting, guard f7 before grabbing more pawns.'],
  'study-b20':['d5 exd5 Qxd5','Strike d5 before White controls the center. Hanging on to b4 can waste time.'],
  'study-b01':['d4 exd5 Nc3','Return the pawn with d4 to occupy the center. Taking on e6 activates the c8 bishop.'],
  'study-c89':['d3 dxe4 dxe4','Use d3 to decline the central exchange. After taking, leave a route home for the e5 rook.'],
  'study-a02':['e4 exf4 Nf3','After Bxd6 play Nf3 to control h4. A careless pawn move invites Qh4+.'],
  'study-c21':['d5 Bxd5','Play d5 to interrupt the bishop’s attack. After taking b2 beware the new diagonal to g7.'],
  'study-c02':['Bd7 O-O','Develop with Bd7 to break the pin along the a4–e8 diagonal. Taking d4 too soon can allow Bb5+.'],
  'study-e10':['Bg5 exd5 cxd5','Pin the knight with Bg5. Trading the flank pawn for a strong black center has long-term risks.']
}
export const coaching:Record<string,[string,string]>={
  ...original,...Object.fromEntries(variations.map(v=>[v.id,[v.alternative,v.defense]] as const))
}
export function lesson(g:GambitDefinition) {
  const chess=new Chess()
  let balance=0, peak=0
  const values={p:1,n:3,b:3,r:5,q:9,k:0}
  for(const san of [...g.moves,...g.acceptedContinuation]){
    const move=chess.move(san)
    if(move.captured) balance+=(move.color===g.color?-1:1)*values[move.captured]
    peak=Math.max(balance,peak)
  }
  const [alternative,defense]=coaching[g.id]
  return {peak,alternative,defense,keys:[...new Set([...g.focusSquares,...g.targetSquares??[]])].join(' · ')}
}
