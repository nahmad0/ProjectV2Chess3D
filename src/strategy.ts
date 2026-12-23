import { Chess, SQUARES, type PieceSymbol, type Square, type Color } from 'chess.js'
export type Intent={from:Square,to:Square,promotion?:PieceSymbol}
export function targets(game:Chess,from:Square,waiting:boolean){
 const map=new Map<Square,boolean>()
 const p=game.get(from)
 if(!p)return map
 if(!waiting){
  for(const m of game.moves({square:from,verbose:true}))map.set(m.to,!!m.captured)
  return map
 }
 // Predict geometry only. A blocker may move or a pawn may gain a capture.
 for(const to of SQUARES){
  if(from===to)continue
  const x=Math.abs(to.charCodeAt(0)-from.charCodeAt(0)),dy=(+to[1]- +from[1])*(p.color==='w'?1:-1),y=Math.abs(dy)
  const straight=x*y===0,diagonal=x===y
  const possible={p:dy===1&&x<=1||dy===2&&!x&&from[1]===(p.color==='w'?'2':'7'),n:x*y===2,b:diagonal,r:straight,q:straight||diagonal,k:Math.max(x,y)===1||x===2&&!y&&from[0]==='e'}
  if(possible[p.type]) map.set(to,!!game.get(to))
 }
 return map
}
export function validReply(game:Chess,side:Color,m:Intent){
 return game.turn()===side && game.moves({square:m.from,verbose:true}).some(v=>v.to===m.to&&v.promotion===m.promotion)
}
export function milestone(before:number,after:number){
 const n=[9,5,3,2].find(n=>Math.abs(after)>=n&&before*Math.sign(after)<n)
 return n?({2:'DOMINATING',3:'K.O.!',5:'UNSTOPPABLE',9:'ANNIHILATION'} as Record<number,string>)[n]:null
}
