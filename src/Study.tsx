import {useEffect,useMemo,useState} from 'react'
import type {Chess} from 'chess.js'
import type {MoveRecord} from './types/chess'
import {getCurrentOpening} from './openings/openingMatcher'
import {analyze,names,parseInfo} from './gambits/analysis'
import {GAMBIT_MAP} from './gambits/gambitCatalog'
import './study.css'

function Engine({fen}:{fen:string}){
  const [result,setResult]=useState('Analyzing…')
  useEffect(()=>{
    let worker:Worker
    const fail=()=>setResult('Worker unavailable. See STUDY.md for setup.')
    try{
      worker=new Worker(import.meta.env.BASE_URL+'engine/stockfish-19-lite-single.js')
    }catch{fail();return}
    const timeout=setTimeout(()=>{worker.terminate();fail()},15000)
    worker.onerror=fail
    worker.onmessage=e=>{
      const line=String(e.data)
      if(line==='uciok')worker.postMessage('isready')
      if(line==='readyok'){
        worker.postMessage('position fen '+fen)
        worker.postMessage('go depth 13')
      }
      const info=parseInfo(line,fen)
      if(info)setResult(info)
      if(line.startsWith('bestmove')){clearTimeout(timeout);worker.terminate()}
    }
    worker.postMessage('uci')
    return ()=>{clearTimeout(timeout);worker.terminate()}
  },[fen])
  return <p><strong>Stockfish Lite</strong> · {result}</p>
}

type Props={game:Chess,history:MoveRecord[],ply:number,adv:number,locked?:boolean}
export function Study({game,history,ply,adv,locked=false}:Props){
 const [open,setOpen]=useState(false)
 const data=useMemo(()=>open&&!locked?analyze(game):null,[game,open,locked])
 const line=history.slice(0,ply+1)
 const opening=getCurrentOpening(line.map(m=>m.san))
 const g=opening?.isGambit&&GAMBIT_MAP[opening.id],m=history[ply]
 const side=game.turn()==='w'?'White':'Black'
 return <details className="study" onToggle={e=>setOpen(e.currentTarget.open)}>
 <summary>{game.isCheckmate()?'Checkmate':game.isStalemate()?'Stalemate':side+' to move'} {game.inCheck()&&!game.isCheckmate()?' · Check':''} · {adv?(adv>0?'White':'Black')+' +'+Math.abs(adv):'Material even'} <b>Position</b></summary>
 {locked?<p>Analysis is disabled during online play.</p>:data&&<>
 <p><strong>{opening?opening.eco+' · '+opening.name:'Position analysis'}</strong>{g&&<><br/>{g.description}</>}</p>
 <p>{m?<><strong>{m.san}</strong> · {m.color==='w'?'White':'Black'} moves the {names[m.piece]} from {m.from} to {m.to}{m.captured?' and takes a '+names[m.captured]:''}{m.promotion?' and promotes to '+names[m.promotion]:''}{m.san.startsWith('O-O')?' to castle and activate the rook':''}{game.inCheck()?' with check':''}.</>:'Initial position'} {m&&data.movedAttacks(m.to)&&<>From {m.to} it attacks the {data.movedAttacks(m.to)}. </>}{data.legal} legal moves.</p>
 <p><strong>Static estimate · {data.evaluation}</strong><br/>Material and piece placement, from White’s perspective.</p>
 {import.meta.env.VITE_STOCKFISH==='1' && !game.isGameOver() && location.protocol!=='file:'&&<Engine key={game.fen()} fen={game.fen()}/>}
 <p><strong>Checks</strong> · {data.checks}<br/><strong>Captures</strong> · {data.captures}</p>
 <p><strong>Attacked</strong> · {data.threats}<br/><strong>Undefended</strong> · {data.unguarded}</p>
 <p><strong>Captures of undefended pieces</strong> · {data.targets}</p>
 {data.lines.length>0&&<p><strong>Example replies, unranked</strong><br/>{data.lines.join('  /  ')}</p>}
 <label>Position FEN<input readOnly onFocus={e=>e.target.select()} value={game.fen()} /></label>
 </>}
 </details>
}

