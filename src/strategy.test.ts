import {it,expect} from 'vitest'
import {Chess} from 'chess.js'
import {validReply,targets,milestone} from './strategy'
import {LocalTransport} from './transport/localTransport'
it('allows a future capture only if it becomes legal',()=>{
 const g=new Chess();g.move('e4')
 expect(targets(g,'e4',true).has('d5')).toBe(true)
 g.move('d5')
 expect(validReply(g,'w',{from:'e4',to:'d5'})).toBe(true)
 g.undo();g.move('e5')
 expect(validReply(g,'w',{from:'e4',to:'d5'})).toBe(false)
})
it('cancels when the opponent gives check',()=>{
 const g=new Chess()
 for(const m of ['d4','e5','dxe5','Bb4+'])g.move(m)
 expect(validReply(g,'w',{from:'g1',to:'f3'})).toBe(false)
})
it('uses the highest newly crossed threshold for either side',()=>{
 expect(milestone(0,2)).toBe('DOMINATING')
 expect(milestone(2,3)).toBe('K.O.!')
 expect(milestone(-3,-4)).toBeNull()
 expect(milestone(3,-9)).toBe('ANNIHILATION')
})
it('restores a playable game with complete notation',()=>{
 const t=new LocalTransport(undefined,['e4','e5'])
 let line:string[]=[]
 t.subscribe(e=>{if(e.type==='state')line=e.history.map(m=>m.san)})
 t.send({type:'move',from:'g1',to:'f3'})
 expect(line).toEqual(['e4','e5','Nf3'])
})
it('checks each threshold symmetrically without repeats or game termination',()=>{
 for(const [n,label] of [[2,'DOMINATING'],[3,'K.O.!'],[5,'UNSTOPPABLE'],[9,'ANNIHILATION']] as const){
  for(const side of [-1,1]){
   expect(milestone(side*(n-1),side*n)).toBe(label)
   expect(milestone(side*n,side*n)).toBeNull()
   expect(milestone(side*n,side*(n-1))).toBeNull()
  }
 }
})
it('requires the right castling rights and promotion choice at execution',()=>{
 const king={from:'e1',to:'g1'} as const
 expect(validReply(new Chess('4k3/8/8/8/8/8/8/4K2R w K - 0 1'),'w',king)).toBe(true)
 expect(validReply(new Chess('4k3/8/8/8/8/8/8/4K2R w - - 0 1'),'w',king)).toBe(false)
 const position=new Chess('4k3/P7/8/8/8/8/8/4K3 w - - 0 1')
 const pawn={from:'a7',to:'a8'} as const
 expect(validReply(position,'w',pawn)).toBe(false)
 for(const promotion of ['q','r','b','n'] as const)expect(validReply(position,'w',{...pawn,promotion})).toBe(true)
})
