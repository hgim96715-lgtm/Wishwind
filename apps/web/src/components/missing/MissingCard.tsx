"use client";

import { retryPhoto } from "@/lib/missing/photo";
import { motion } from "motion/react";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { LuMapPin, LuX, LuChevronDown, LuArrowUpRight, LuPhone } from "react-icons/lu";
import "./missing-card.css";
import { NoPhoto } from "./NoPhoto";
import { formatMissingDate } from "@/lib/missing/regions";
import type { MissingDetail, MissingSummary } from "@/lib/missing/types";
import { MissingShare, MISSING_SHARE_ENABLED } from "./MissingShare";
import { useT } from "@/i18n/client";
import { appearanceText, sourceLabel, tipLabel } from "@/lib/missing/localize";

type Load={state:"loading"}|{state:"error";message:string}|{state:"ready";data:MissingDetail};
export function MissingCard({id,regionLabel,preview,onClose,onViewed,onLighting,onSupported,onNext}:{id:string;regionLabel:string;preview?:MissingSummary;onClose:()=>void;onViewed?:(id:string)=>void;onLighting?:(id:string,count:number)=>void;onSupported?:(name:string)=>void;onNext?:()=>void}){
  const {t}=useT();
  const [load,setLoad]=useState<Load>({state:"loading"});
  const closeRef=useRef<HTMLButtonElement>(null),dragY=useRef<number|null>(null);
  useEffect(()=>{const ac=new AbortController();fetch(`/missing/person/${encodeURIComponent(id)}`,{signal:ac.signal}).then(async r=>{if(!r.ok)throw new Error(t.person.loadFailed);return r.json() as Promise<MissingDetail>;}).then(data=>{if(!ac.signal.aborted){setLoad({state:"ready",data});onViewed?.(id);}}).catch(e=>{if(e.name!=="AbortError")setLoad({state:"error",message:e.message});});return()=>ac.abort();},[id,onViewed,t]);
  useEffect(()=>{
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;closeRef.current?.focus();
    const key=(e:KeyboardEvent)=>{if(e.key==="Escape")onClose();if(e.key!=="Tab")return;const nodes=closeRef.current?.closest('[role="dialog"]')?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],summary');if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}};
    window.addEventListener("keydown",key);return()=>{window.removeEventListener("keydown",key);previous?.focus();};
  },[onClose]);
  return <motion.div role="dialog" aria-modal="true" aria-label={t.person.dialog} initial={{y:28,opacity:0}} animate={{y:0,opacity:1}} exit={{y:28,opacity:0}} transition={{duration:.2}} className="garden-person-dialog mc-sheet fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-t-[28px] px-5 pb-[calc(max(18px,env(safe-area-inset-bottom))+2.5rem)] md:bottom-6 md:pb-6 md:w-[min(92vw,760px)] md:rounded-[28px] md:px-9">
    <div className="mc-bar"><div className="mc-handle" style={{touchAction:"none"}} onPointerDown={e=>{dragY.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId);}} onPointerUp={e=>{if(dragY.current!==null&&e.clientY-dragY.current>90)onClose();dragY.current=null;}} onPointerCancel={()=>{dragY.current=null;}}><div className="mx-auto h-1.5 w-12 rounded-full bg-[#d9ccb0]" /></div>
    <button ref={closeRef} type="button" aria-label={t.nav.close} onClick={onClose} className="mc-close"><LuX size={20}/></button></div>
    {load.state==="loading"&&<>{preview&&<CardHead name={preview.name} thumb={preview.thumbUrl} photo={null} missingDate={preview.missingDate} age={preview.ageAtMissing!==null?t.person.ageThen(preview.ageAtMissing):""} place={preview.lastSeenPlace||regionLabel}/>}<p role="status" className="mc-loading">{t.person.loading}</p></>}
    {load.state==="error"&&<p role="alert" className="py-12 text-center text-sm">{load.message}</p>}
    {load.state==="ready"&&<><CardBody data={load.data} thumb={preview?.thumbUrl??null} regionLabel={regionLabel} onLighting={onLighting} onSupported={onSupported}/>{onNext&&<div className="mt-3 flex justify-center"><button type="button" onClick={onNext} className="mc-next">{t.person.next} <span aria-hidden="true">→</span></button></div>}</>}
  </motion.div>;
}
function CardBody({data,thumb,regionLabel,onLighting,onSupported}:{data:MissingDetail;thumb:string|null;regionLabel:string;onLighting?:(id:string,count:number)=>void;onSupported?:(name:string)=>void}){
  const {t,locale}=useT();
  const [count,setCount]=useState(data.lightCount??0),[lit,setLit]=useState(false),[busy,setBusy]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState("");
  const [supportMessage,setSupportMessage]=useState("");
  const [burst,setBurst]=useState(0);
  useEffect(()=>{if(!burst)return;const id=setTimeout(()=>setBurst(0),2600);return()=>clearTimeout(id);},[burst]);
  const [appearanceExpanded,setAppearanceExpanded]=useState(false);
  const [translation,setTranslation]=useState<string|null>(null),[translating,setTranslating]=useState(false),[translationError,setTranslationError]=useState("");
  const pending=useRef(false),version=useRef(0),alive=useRef(true);
  const storageKey=`wishwind-lit:${data.id}`;
  const sync=useCallback((value:number)=>{setCount(value);onLighting?.(data.id,value);},[data.id,onLighting]);
  useEffect(()=>{alive.current=true;const ac=new AbortController();const initialVersion=version.current;let saved=false;try{saved=localStorage.getItem(storageKey)==="1";}catch{}
    fetch(`/missing/person/${data.id}/light`,{signal:ac.signal,cache:"no-store"}).then(async r=>{if(!r.ok)throw new Error();return r.json() as Promise<{count:number;lit:boolean}>;}).then(result=>{if(ac.signal.aborted||version.current!==initialVersion)return;sync(result.count);setLit(result.lit||saved);setReady(true);}).catch(e=>{if(e.name!=="AbortError"){setLit(saved);setReady(true);setError(t.person.windLoadFailed);}});
    return()=>{ac.abort();alive.current=false;};
  },[data.id,storageKey,sync,t]);
  const light=async()=>{
    if(lit||pending.current)return;pending.current=true;setBusy(true);setError("");version.current++;const before=count;sync(before+1);setLit(true);setBurst(b=>b+1);
    try{const r=await fetch(`/missing/person/${data.id}/light`,{method:"POST",headers:{"content-type":"application/json"},body:"{}"});if(!r.ok)throw new Error();const result=await r.json() as {count:number;lit:boolean;added?:boolean};if(result.added!==false){onSupported?.(data.name);if(alive.current)setSupportMessage(t.person.windDone(data.name));}try{localStorage.setItem(storageKey,"1");}catch{}onLighting?.(data.id,result.count);if(alive.current){setCount(result.count);setLit(result.lit);}}
    catch{onLighting?.(data.id,before);if(alive.current){setCount(before);setLit(false);setError(t.person.windSaveFailed);}}
    finally{pending.current=false;if(alive.current)setBusy(false);}
  };
  const translate=async()=>{setTranslating(true);setTranslationError("");try{const r=await fetch(`/missing/person/${data.id}/translation`),body=await r.json();if(!r.ok||!body.descriptionKo)throw new Error();setTranslation(body.descriptionKo);}catch{setTranslationError(t.person.translateFailed);}finally{setTranslating(false);}};
  const appearance=appearanceText(data.source,data.appearance,locale),tip=tipLabel(data.source,data.tip.label,locale);
  const age=data.ageNow!==null?t.person.ageNow(data.ageNow):data.ageAtMissing!==null?t.person.ageThen(data.ageAtMissing):"";
  return <>
    <CardHead name={data.name} thumb={thumb} photo={data.photoUrl} missingDate={data.missingDate} age={age} place={data.lastSeenPlace||regionLabel}/>
    <div className="mc-body">
      <section className="mc-note">
        <h3 className="font-display">{t.person.appearance}</h3>
        <p id="garden-appearance" className={appearanceExpanded?"":"line-clamp-5"}>{appearance||t.person.noAppearance}</p>
        {appearance&&appearance.length>100&&<button type="button" aria-expanded={appearanceExpanded} aria-controls="garden-appearance" onClick={()=>setAppearanceExpanded(v=>!v)} className="mc-more">{appearanceExpanded?t.person.collapse:t.person.expand}<LuChevronDown aria-hidden="true" className={appearanceExpanded?"rotate-180":""}/></button>}
        {data.description&&<details className="mc-story"><summary>{t.person.story}</summary><p>{translation||data.description}</p>{data.source==="FBI"&&locale==="ko"&&!translation&&<button type="button" disabled={translating} onClick={()=>void translate()} className="mc-more">{translating?t.person.translating:t.person.translate}</button>}{translation&&<small>{t.person.translated}</small>}{translationError&&<small role="status">{translationError}</small>}</details>}
      </section>
      <div className="mc-actions">
        <p className="mc-ask font-display">{t.person.ask}</p>
        <a href={data.tip.url} target="_blank" rel="noreferrer" className="mc-primary">{data.source === "SAFE182" ? t.person.policeTip : tip}<LuArrowUpRight aria-hidden="true"/></a>
        {data.source === "SAFE182" && <a href="tel:182" className="mc-soft"><LuPhone aria-hidden="true"/>{t.person.call182}</a>}
        {MISSING_SHARE_ENABLED && <MissingShare person={{id:data.id,name:data.name,source:data.source,missingDate:data.missingDate,place:data.lastSeenPlace||regionLabel,tipLabel:tip}}/>}
      </div>
    </div>
    {/* 바람 보내기: 바라몽이 바람개비를 들고 응원을 부탁함. 누르면 바람개비가 힘차게 돌아감 */}
    <section className="mc-wind-card" aria-label={t.person.windLabel}>
      <span className="mc-wind-tape" aria-hidden="true"/>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/rooms/missing-character.webp" alt="" width={256} height={256} className="mc-wind-baramong"/>
      <div className="mc-wind-text">
        <p className="font-display">{lit?t.person.windOn(data.name):t.person.windAsk(data.name)}</p>
        <small>{count>0?t.person.windCount(count.toLocaleString(locale==="en"?"en-US":"ko-KR")):t.person.windFirst}</small>
      </div>
      <button type="button" onClick={()=>void light()} disabled={!ready||lit||busy} aria-pressed={lit} aria-label={lit?t.person.windSentLabel:t.person.windLabel} className="mc-wind-btn">
        <svg viewBox="0 0 40 40" aria-hidden="true"><g className="mc-wind-rotor">{["#d98a6c","#e6bd62","#7fae94","#8fa8c4"].map((f,i)=><path key={f} d="M20 20 4 14 10 3Z" transform={`rotate(${i*90} 20 20)`} fill={f}/>)}<circle cx="20" cy="20" r="2.6" fill="#fff4d2"/></g></svg>
        <span>{busy?t.person.windSending:lit?t.person.windSent:t.person.windLabel}</span>
      </button>
      {error&&<p role="alert" className="mc-msg mc-err">{error}</p>}
      {supportMessage&&<p role="status" className="mc-msg">{supportMessage}</p>}
    </section>
    {burst>0&&createPortal(<div key={burst} className="mc-burst" aria-hidden="true">
      <svg viewBox="-120 -120 240 240" className="mc-burst__pin">{[["#f6d3c2","#d98f78"],["#fbefcd","#e3c27f"],["#dcebd6","#94b897"],["#dde7f1","#93abc8"]].map(([hi,lo],i)=><g key={i} transform={`rotate(${i*90})`}><path d="M0 0 L-16 -102 L96 -98 Z" fill={hi}/><path d="M0 0 L96 -98 C 92 -56 66 -14 10 8 Z" fill={lo}/></g>)}<circle r="9" fill="#f3e6cc"/></svg>
      <p className="mc-burst__t" style={{fontFamily:getComputedStyle(document.querySelector(".hv2")??document.body).getPropertyValue("--serif-ko")||undefined}}>{t.person.windDone(data.name)}</p>
    </div>,document.body)}
    <p className="mc-source">{t.person.source} <a href={data.sourceUrl} target="_blank" rel="noreferrer">{sourceLabel(data.source,data.sourceLabel,locale)}</a></p>
  </>;
}


/** 카드 머리: 목록에서 이미 받은 작은 사진을 바로 보여 주고, 큰 사진이 다 내려오면 부드럽게 바꿔 끼움 */
function CardHead({name,thumb,photo,missingDate,age,place}:{name:string;thumb:string|null;photo:string|null;missingDate:string|null;age:string;place:string}){
  const {t,locale}=useT();
  const [thumbFailed,setThumbFailed]=useState(false),[photoFailed,setPhotoFailed]=useState(false),[photoReady,setPhotoReady]=useState(false);
  const hasThumb=!!thumb&&!thumbFailed,hasPhoto=!!photo&&!photoFailed&&photo!==thumb;
  return <div className="mc-head">
    <figure className="mc-polaroid">
      <span aria-hidden="true" className="mc-tape"/>
      <div className="mc-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {hasThumb&&<img src={thumb!} alt={hasPhoto&&photoReady?"":t.person.photoAlt(name)} referrerPolicy="no-referrer" onError={retryPhoto(()=>setThumbFailed(true))}/>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {hasPhoto&&<img className={photoReady?"mc-full is-ready":"mc-full"} src={photo!} alt={t.person.photoAlt(name)} referrerPolicy="no-referrer" onLoad={()=>setPhotoReady(true)} onError={retryPhoto(()=>setPhotoFailed(true))}/>}
        {!hasThumb&&!(hasPhoto&&photoReady)&&<NoPhoto name={name} failed={thumbFailed||photoFailed} small/>}
      </div>
    </figure>
    <div className="min-w-0 pr-8">
      <h2 className="font-display mc-name">{name}</h2>
      <p className="mc-line">{missingDate?t.person.missingOn(formatMissingDate(missingDate,locale)):t.person.dateUnknown}</p>
      {age&&<p className="mc-line">{age}</p>}
      <p className="mc-line mc-place"><LuMapPin aria-hidden="true"/>{place}</p>
    </div>
  </div>;
}
