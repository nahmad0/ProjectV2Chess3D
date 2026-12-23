import {GAMBIT_CATALOG} from './gambitCatalog'
import {lesson} from './coaching'
import {Chess} from 'chess.js'
import {it,expect} from 'vitest'
it.each(GAMBIT_CATALOG)('$name has a legal alternate line, guidance and key squares',g=>{
  const {alternative, defense,keys}=lesson(g)
  const chess=new Chess()
  for(const san of [...g.moves,...alternative.split(' ')]) expect(chess.move(san).san).toEqual(san)
  expect(defense.length).toBeGreaterThan(30)
  expect(keys).toMatch(/[a-h][1-8]/)
  expect(alternative).not.toEqual(g.acceptedContinuation.join(' '))
})
