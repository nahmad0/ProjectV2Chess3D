import {useEffect,useState} from 'react'
import {Chess} from 'chess.js'
import type {GameOutcome,MoveRecord} from './types/chess'
type RecordEntry={at:number,mode:string,result:string,moves:string[],start?:string,pgn?:string,score?:string}
const key='v2:finishes'
function load():RecordEntry[]{
 try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}
}
export function Archive({outcome,mode,history}:{outcome:GameOutcome|null,mode:string,history:MoveRecord[]}){
 const [entries,setEntries]=useState(load)
 const [index,setIndex]=useState(0)
 useEffect(()=>{const refresh=()=>{setEntries(load());setIndex(0);jump(0)};window.addEventListener('chess-history',refresh);return()=>window.removeEventListener('chess-history',refresh)},[])
 const [ply,jump]=useState(0)
 useEffect(()=>{
  if(!outcome||!history.length||mode==='explorer')return
  const item={at:Date.now(),mode,score:outcome.winner==='draw'?'1/2-1/2':outcome.winner==='w'?'1-0':'0-1',result:outcome.message,moves:history.map(m=>m.san)}
  const last=load()
  if(last[0]?.result===item.result&&last[0].moves.join()===item.moves.join()&&item.at-last[0].at<10000)return
  const next=[item,...last]
  try{localStorage.setItem(key,JSON.stringify(next))}catch{/* Memory only */}
  setEntries(next);setIndex(0);jump(item.moves.length)
 },[outcome,history,mode])
 const [error,fail]=useState('')
 async function ingest(file:File){
  try{
   if(file.size>2000000)throw Error()
   const game=new Chess()
   game.loadPgn(await file.text())
   const moves=game.history()
   if(!moves.length)throw Error()
   const next=[{at:Date.now(),mode:'PGN',pgn:game.pgn(),result:game.getHeaders().Result||'Imported',moves,start:game.getHeaders().FEN},...entries]
   localStorage.setItem(key,JSON.stringify(next))
   setEntries(next);setIndex(0);jump(moves.length);fail('')
  }catch{fail('Cannot import. Check PGN moves, file size (2 MB) and browser storage.')}
 }
 const entry=entries[index]
 return <details className="study"><summary>Game history · {entries.length}</summary>
 <label>Import PGN<input type="file" accept=".pgn,.txt" onChange={e=>{const file=e.target.files?.[0];if(file)void ingest(file);e.target.value=''}}/></label>
 <p role="status">{error}</p>
 {entry&&<>
 <select className="bg-zinc-800 w-full" value={index} onChange={e=>{setIndex(+e.target.value);jump(entries[+e.target.value].moves.length)}}>
 {entries.map((r,i)=><option key={r.at} value={i}>{new Date(r.at).toLocaleString()} · {r.mode}</option>)}</select>
 <p>{entry.result}</p>
 <Review entry={entry} ply={Math.min(ply,entry.moves.length)}/>
 <input type="range" aria-label="Review position" min={0} max={entry.moves.length} value={ply} onChange={e=>jump(+e.target.value)}/>
 <button className="resume" onClick={()=>{
 const g=new Chess(entry.start);entry.moves.forEach(m=>g.move(m))
 if(entry.score)g.setHeader('Result',entry.score)
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([entry.pgn??g.pgn()],{type:'application/x-chess-pgn'}))
 link.download='game-'+entry.at+'.pgn';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }}>Export PGN</button></>}
 </details>
}
function Review({entry,ply}:{entry:RecordEntry,ply:number}){
 const g=new Chess(entry.start)
 for(const m of entry.moves.slice(0,ply))g.move(m)
 const icons='♔♕♖♗♘♙♚♛♜♝♞♟'
 return <><div style={{display:'grid',gridTemplateColumns:'repeat(8,1fr)',maxWidth:256,margin:'auto'}}>
 {g.board().flat().map((p,i)=><div key={i} style={{aspectRatio:1,textAlign:'center',background:(i+Math.floor(i/8))%2?'#a68d72':'#eedab7',color:'#18181b',fontSize:20,lineHeight:1.5}}>{p?icons['kqrbnp'.indexOf(p.type)+(p.color==='w'?0:6)]:''}</div>)}
 </div><p>{ply?'Ply '+ply+' · '+entry.moves[ply-1]:'Initial position'} · {g.turn()==='w'?'White':'Black'} to move</p></>
}


