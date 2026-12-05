"use client";

import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { LuMapPin, LuX, LuChevronDown, LuArrowUpRight, LuPhone } from "react-icons/lu";
import "./missing-card.css";
import { NoPhoto } from "./NoPhoto";
import { formatMissingDate } from "@/lib/missing/regions";
import type { MissingDetail, MissingSummary } from "@/lib/missing/types";
import { MissingShare } from "./MissingShare";

type Load={state:"loading"}|{state:"error";message:string}|{state:"ready";data:MissingDetail};
export function MissingCard({id,regionLabel,preview,onClose,onViewed,onLighting,onSupported,onNext}:{id:string;regionLabel:string;preview?:MissingSummary;onClose:()=>void;onViewed?:(id:string)=>void;onLighting?:(id:string,count:number)=>void;onSupported?:(name:string)=>void;onNext?:()=>void}){
  const [load,setLoad]=useState<Load>({state:"loading"});
  const closeRef=useRef<HTMLButtonElement>(null),dragY=useRef<number|null>(null);
  useEffect(()=>{const ac=new AbortController();fetch(`/missing/person/${encodeURIComponent(id)}`,{signal:ac.signal}).then(async r=>{if(!r.ok)throw new Error("정보를 불러오지 못했음");return r.json() as Promise<MissingDetail>;}).then(data=>{if(!ac.signal.aborted){setLoad({state:"ready",data});onViewed?.(id);}}).catch(e=>{if(e.name!=="AbortError")setLoad({state:"error",message:e.message});});return()=>ac.abort();},[id,onViewed]);
  useEffect(()=>{
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;closeRef.current?.focus();
    const key=(e:KeyboardEvent)=>{if(e.key==="Escape")onClose();if(e.key!=="Tab")return;const nodes=closeRef.current?.closest('[role="dialog"]')?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],summary');if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}};
    window.addEventListener("keydown",key);return()=>{window.removeEventListener("keydown",key);previous?.focus();};
  },[onClose]);
  return <motion.div role="dialog" aria-modal="true" aria-label="실종자 정보" initial={{y:28,opacity:0}} animate={{y:0,opacity:1}} exit={{y:28,opacity:0}} transition={{duration:.2}} className="garden-person-dialog mc-sheet fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-t-[28px] px-5 pb-[calc(max(18px,env(safe-area-inset-bottom))+2.5rem)] md:bottom-6 md:pb-6 md:w-[min(92vw,760px)] md:rounded-[28px] md:px-9">
    <div className="mc-bar"><div className="mc-handle" style={{touchAction:"none"}} onPointerDown={e=>{dragY.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId);}} onPointerUp={e=>{if(dragY.current!==null&&e.clientY-dragY.current>90)onClose();dragY.current=null;}} onPointerCancel={()=>{dragY.current=null;}}><div className="mx-auto h-1.5 w-12 rounded-full bg-[#d9ccb0]" /></div>
    <button ref={closeRef} type="button" aria-label="닫기" onClick={onClose} className="mc-close"><LuX size={20}/></button></div>
    {load.state==="loading"&&<>{preview&&<CardHead name={preview.name} thumb={preview.thumbUrl} photo={null} missingDate={preview.missingDate} age={preview.ageAtMissing!==null?`당시 ${preview.ageAtMissing}세`:""} place={preview.lastSeenPlace||regionLabel}/>}<p role="status" className="mc-loading">이야기를 불러오는 중…</p></>}
    {load.state==="error"&&<p role="alert" className="py-12 text-center text-sm">{load.message}</p>}
    {load.state==="ready"&&<><CardBody data={load.data} thumb={preview?.thumbUrl??null} regionLabel={regionLabel} onLighting={onLighting} onSupported={onSupported}/>{onNext&&<div className="mt-3 flex justify-center"><button type="button" onClick={onNext} className="mc-next">다른 분도 함께 기억하기 <span aria-hidden="true">→</span></button></div>}</>}
  </motion.div>;
}
function CardBody({data,thumb,regionLabel,onLighting,onSupported}:{data:MissingDetail;thumb:string|null;regionLabel:string;onLighting?:(id:string,count:number)=>void;onSupported?:(name:string)=>void}){
  const [count,setCount]=useState(data.lightCount??0),[lit,setLit]=useState(false),[busy,setBusy]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState("");
  const [supportMessage,setSupportMessage]=useState("");
  const [appearanceExpanded,setAppearanceExpanded]=useState(false);
  const [translation,setTranslation]=useState<string|null>(null),[translating,setTranslating]=useState(false),[translationError,setTranslationError]=useState("");
  const pending=useRef(false),version=useRef(0),alive=useRef(true);
  const storageKey=`wishwind-lit:${data.id}`;
  const sync=useCallback((value:number)=>{setCount(value);onLighting?.(data.id,value);},[data.id,onLighting]);
  useEffect(()=>{alive.current=true;const ac=new AbortController();const initialVersion=version.current;let saved=false;try{saved=localStorage.getItem(storageKey)==="1";}catch{}
    fetch(`/missing/person/${data.id}/light`,{signal:ac.signal,cache:"no-store"}).then(async r=>{if(!r.ok)throw new Error();return r.json() as Promise<{count:number;lit:boolean}>;}).then(result=>{if(ac.signal.aborted||version.current!==initialVersion)return;sync(result.count);setLit(result.lit||saved);setReady(true);}).catch(e=>{if(e.name!=="AbortError"){setLit(saved);setReady(true);setError("응원 수를 불러오지 못했음. 바람 보내기로 다시 시도할 수 있음.");}});
    return()=>{ac.abort();alive.current=false;};
  },[data.id,storageKey,sync]);
  const light=async()=>{
    if(lit||pending.current)return;pending.current=true;setBusy(true);setError("");version.current++;const before=count;sync(before+1);setLit(true);
    try{const r=await fetch(`/missing/person/${data.id}/light`,{method:"POST",headers:{"content-type":"application/json"},body:"{}"});if(!r.ok)throw new Error();const result=await r.json() as {count:number;lit:boolean;added?:boolean};if(result.added!==false){onSupported?.(data.name);if(alive.current)setSupportMessage(`${data.name}님의 바람개비가 멋지게 돌아가고 있습니다`);}try{localStorage.setItem(storageKey,"1");}catch{}onLighting?.(data.id,result.count);if(alive.current){setCount(result.count);setLit(result.lit);}}
    catch{onLighting?.(data.id,before);if(alive.current){setCount(before);setLit(false);setError("바람개비를 저장하지 못했음. 다시 눌러 시도할 수 있음.");}}
    finally{pending.current=false;if(alive.current)setBusy(false);}
  };
  const translate=async()=>{setTranslating(true);setTranslationError("");try{const r=await fetch(`/missing/person/${data.id}/translation`),body=await r.json();if(!r.ok||!body.descriptionKo)throw new Error();setTranslation(body.descriptionKo);}catch{setTranslationError("번역하지 못했음. 원문을 확인할 수 있음.");}finally{setTranslating(false);}};
  const age=data.ageNow!==null?`추정 ${data.ageNow}세`:data.ageAtMissing!==null?`당시 ${data.ageAtMissing}세`:"";
  return <>
    <CardHead name={data.name} thumb={thumb} photo={data.photoUrl} missingDate={data.missingDate} age={age} place={data.lastSeenPlace||regionLabel}/>
    <div className="mc-body">
      <section className="mc-note">
        <h3 className="font-display">인상착의</h3>
        <p id="garden-appearance" className={appearanceExpanded?"":"line-clamp-5"}>{data.appearance||"공개된 인상착의 정보가 없어요."}</p>
        {data.appearance&&data.appearance.length>100&&<button type="button" aria-expanded={appearanceExpanded} aria-controls="garden-appearance" onClick={()=>setAppearanceExpanded(v=>!v)} className="mc-more">{appearanceExpanded?"접기":"전체 보기"}<LuChevronDown aria-hidden="true" className={appearanceExpanded?"rotate-180":""}/></button>}
        {data.description&&<details className="mc-story"><summary>사연·기록 더 보기</summary><p>{translation||data.description}</p>{data.source==="FBI"&&!translation&&<button type="button" disabled={translating} onClick={()=>void translate()} className="mc-more">{translating?"번역 중…":"한국어로 번역"}</button>}{translation&&<small>AI 번역이라 정확한 내용은 출처 원문을 확인해 주세요.</small>}{translationError&&<small role="status">{translationError}</small>}</details>}
      </section>
      <div className="mc-actions">
        <p className="mc-ask font-display">혹시 본 적이 있다면</p>
        <a href={data.tip.url} target="_blank" rel="noreferrer" className="mc-primary">{data.source === "SAFE182" ? "경찰청 제보 안내 보기" : data.tip.label}<LuArrowUpRight aria-hidden="true"/></a>
        {data.source === "SAFE182" && <a href="tel:182" className="mc-soft"><LuPhone aria-hidden="true"/>182로 전화하기</a>}
        <MissingShare person={{id:data.id,name:data.name,source:data.source,missingDate:data.missingDate,place:data.lastSeenPlace||regionLabel,tipLabel:data.tip.label}}/>
      </div>
    </div>
    {/* 바람 보내기: 바라몽이 바람개비를 들고 응원을 부탁함. 누르면 바람개비가 힘차게 돌아감 */}
    <section className="mc-wind-card" aria-label="바람 보내기">
      <span className="mc-wind-tape" aria-hidden="true"/>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/rooms/missing-character.webp" alt="" width={256} height={256} className="mc-wind-baramong"/>
      <div className="mc-wind-text">
        <p className="font-display">{lit?`${data.name}님의 바람개비가 돌고 있어요`:`${data.name}님께 바람을 보내 주세요`}</p>
        <small>{count>0?`지금까지 ${count.toLocaleString("ko-KR")}명이 바람을 보냈어요`:"첫 바람을 보내 주세요"}</small>
      </div>
      <button type="button" onClick={()=>void light()} disabled={!ready||lit||busy} aria-pressed={lit} aria-label={lit?"바람을 보냈어요":"바람 보내기"} className="mc-wind-btn">
        <svg viewBox="0 0 40 40" aria-hidden="true"><g className="mc-wind-rotor">{["#d98a6c","#e6bd62","#7fae94","#8fa8c4"].map((f,i)=><path key={f} d="M20 20 4 14 10 3Z" transform={`rotate(${i*90} 20 20)`} fill={f}/>)}<circle cx="20" cy="20" r="2.6" fill="#fff4d2"/></g></svg>
        <span>{busy?"보내는 중…":lit?"보냈어요":"바람 보내기"}</span>
      </button>
      {error&&<p role="alert" className="mc-msg mc-err">{error}</p>}
      {supportMessage&&<p role="status" className="mc-msg">{supportMessage}</p>}
    </section>
    <p className="mc-source">자료 출처 <a href={data.sourceUrl} target="_blank" rel="noreferrer">{data.sourceLabel}</a></p>
  </>;
}


/** 카드 머리: 목록에서 이미 받은 작은 사진을 바로 보여 주고, 큰 사진이 다 내려오면 부드럽게 바꿔 끼움 */
function CardHead({name,thumb,photo,missingDate,age,place}:{name:string;thumb:string|null;photo:string|null;missingDate:string|null;age:string;place:string}){
  const [thumbFailed,setThumbFailed]=useState(false),[photoFailed,setPhotoFailed]=useState(false),[photoReady,setPhotoReady]=useState(false);
  const hasThumb=!!thumb&&!thumbFailed,hasPhoto=!!photo&&!photoFailed&&photo!==thumb;
  return <div className="mc-head">
    <figure className="mc-polaroid">
      <span aria-hidden="true" className="mc-tape"/>
      <div className="mc-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {hasThumb&&<img src={thumb!} alt={hasPhoto&&photoReady?"":`${name}님 사진`} referrerPolicy="no-referrer" onError={()=>setThumbFailed(true)}/>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {hasPhoto&&<img className={photoReady?"mc-full is-ready":"mc-full"} src={photo!} alt={`${name}님 사진`} referrerPolicy="no-referrer" onLoad={()=>setPhotoReady(true)} onError={()=>setPhotoFailed(true)}/>}
        {!hasThumb&&!(hasPhoto&&photoReady)&&<NoPhoto name={name} failed={thumbFailed||photoFailed} small/>}
      </div>
    </figure>
    <div className="min-w-0 pr-8">
      <h2 className="font-display mc-name">{name}</h2>
      <p className="mc-line">{formatMissingDate(missingDate)} 실종</p>
      {age&&<p className="mc-line">{age}</p>}
      <p className="mc-line mc-place"><LuMapPin aria-hidden="true"/>{place}</p>
    </div>
  </div>;
}
