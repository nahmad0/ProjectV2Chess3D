import {it,expect} from 'vitest'
import {Chess} from 'chess.js'
import {analyze,parseInfo} from './analysis'
it('identifies a hanging piece and forcing moves without mutating the game',()=>{
  const game=new Chess()
  for(const san of ['e4','e5','Nf3']) game.move(san)
  const before=game.fen()
  const info=analyze(game)
  expect(info.threats).toContain('Black pawn e5')
  expect(info.unguarded).toContain('Black pawn e5')
  expect(game.fen()).toBe(before)
  game.move('a6')
  expect(analyze(game).targets).toContain('Nxe5')
})
it('converts black UCI scores and principal variations to White perspective and SAN',()=>{
  const game=new Chess()
  game.move('e4')
  expect(parseInfo('info depth 12 multipv 1 score cp 30 nodes 11 pv e7e5 g1f3',game.fen())).toBe('Depth 12 · -0.30 · e5 Nf3')
  expect(parseInfo('info depth 12 multipv 1 score cp 30 nodes 11 pv a1a8',game.fen())).toBeNull()
})
