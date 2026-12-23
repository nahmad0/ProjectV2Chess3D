import {Chess} from 'chess.js'
import {evaluatePosition} from '../engine/eval'

export const names={p:'pawn',k:'king',q:'queen',r:'rook',b:'bishop',n:'knight'}

export function analyze(game:Chess) {
  const moves=game.moves({verbose:true})
  const pieces=game.board().flat().filter(p=>p!==null).filter(p=>p.type!=='k')
  const threats=pieces.filter(p=>game.isAttacked(p.square,p.color==='w'?'b':'w'))
  const unguarded=pieces.filter(p=>!game.isAttacked(p.square,p.color))
  const labels=(set:typeof pieces)=> set.map(p=>(p.color==='w'?'White':'Black')+' '+names[p.type]+' '+p.square).join(', ')||'None'
  const lastSide=game.turn()==='w'?'b':'w'
  const movedAttacks=(square:string)=>pieces.filter(p=>p.color!==lastSide&&game.attackers(p.square,lastSide).includes(square as typeof p.square))
    .map(p=>names[p.type]+' on '+p.square).join(', ')
  const checks=moves.filter(m=>/[+#]/.test(m.san))
  const captures=moves.filter(m=>m.captured)
  const targets=captures.filter(m=>unguarded.some(p=>p.square===m.to))
  const score=evaluatePosition(game)
  const evaluation=game.isCheckmate()?'Checkmate':game.isDraw()?'Draw':(score.cp>0?'+':'')+(score.cp/100).toFixed(2)
  const san=(list:typeof moves)=>list.map(m=>m.san).join('  ')||'None'
  const samples=[...new Set([...checks,...targets,...captures,...moves])].slice(0,3)
  return {evaluation, movedAttacks, threats:labels(threats), unguarded:labels(unguarded), checks:san(checks),
    captures:san(captures), targets:san(targets), legal:moves.length,
    lines:samples.map(m=>{
      const next=new Chess(m.after)
      const responses=next.moves()
      return m.san+(responses.length && !next.isDraw()?' '+(responses.find(r=>/[+#]/.test(r))??responses.find(r=>r.includes('x'))??responses[0]):'')
    })}
}

// UCI scores are from the side to move. Show every result from White's perspective.
export function parseInfo(line:string,fen:string) {
  const info=/^info depth (\d+) .*?score (cp|mate) (-?\d+) .*?\bpv (.+)$/.exec(line)
  if(!info||/bound/.test(line))return null
  const game=new Chess(fen)
  const value=Number(info[3])*(game.turn()==='w'?1:-1)
  const score=info[2]==='cp'?((value>0?'+':'')+(value/100).toFixed(2)):((value>0?'White':'Black')+' mates in '+Math.abs(value))
  const variations=[]
  for (const m of info[4].trim().split(/\s+/).slice(0,6)){
    try{variations.push(game.move(m).san)}catch{return null}
  }
  return 'Depth '+info[1]+' · '+score+' · '+variations.join(' ')
}


