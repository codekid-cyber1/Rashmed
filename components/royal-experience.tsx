'use client';
import {useEffect,useRef,useState} from 'react';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ArrowUpRight} from 'lucide-react';
import {Content,Section} from '@/lib/royal';

const FRAME_COUNT=600;
const frameURL=(index:number,mobile=false)=>`/royal-sequence/${mobile?'portrait':'desktop'}/frame-${String(index+1).padStart(4,'0')}.webp`;

export default function RoyalExperience({section,navigate}:{section:Section;content:Content;navigate:(page:string)=>void}) {
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [chapter,setChapter]=useState(0);
 useEffect(()=>{
  if(!root.current||!canvas.current)return;
  gsap.registerPlugin(ScrollTrigger);
  const media=gsap.matchMedia();
  media.add({motion:'(prefers-reduced-motion: no-preference)',portrait:'(max-width: 760px) and (max-aspect-ratio: 3/4)'},mediaContext=>{
   if(!mediaContext.conditions?.motion)return;
   const element=root.current!,surface=canvas.current!,context=surface.getContext('2d',{alpha:false});
   if(!context)return;
   const portrait=!!mediaContext.conditions.portrait;
   surface.width=portrait?576:960;surface.height=portrait?1280:540;
   let disposed=false,target=0,lastPainted=-1,raf=0,activeChapter=-1;
   const limit=portrait?24:36;
   const images=new Map<number,ImageBitmap>(),pending=new Map<number,AbortController>(),failed=new Set<number>();
   const anchors=[0,60,120,180,240,300,360,420,480,540,599];
   element.dataset.sequenceState='loading';
   const paint=()=>{
    raf=0;if(disposed||!images.size)return;
    const best=images.has(target)?target:[...images.keys()].reduce((a,b)=>Math.abs(a-target)<Math.abs(b-target)?a:b);
    if(best!==lastPainted){
     context.drawImage(images.get(best)!,0,0,surface.width,surface.height);
     lastPainted=best;surface.style.opacity='1';surface.dataset.frame=String(best);element.dataset.sequenceState='ready';
    }
    const next=best<125?0:best<330?1:2;
    if(next!==activeChapter){activeChapter=next;setChapter(next);}
   };
   const schedulePaint=()=>{if(!raf)raf=requestAnimationFrame(paint);};
   const trim=()=>{
    const removable=[...images.keys()].filter(i=>i!==target&&!anchors.includes(i)).sort((a,b)=>Math.abs(b-target)-Math.abs(a-target));
    while(images.size>limit&&removable.length){const i=removable.shift()!;images.get(i)?.close();images.delete(i);}
   };
   const load=async(index:number,controller:AbortController)=>{
    try{
     const response=await fetch(frameURL(index,portrait),{signal:controller.signal,cache:'force-cache'});
     if(!response.ok)throw new Error('Frame '+response.status);
     const bitmap=await createImageBitmap(await response.blob());
     if(disposed||controller.signal.aborted){bitmap.close();return;}
     images.set(index,bitmap);trim();schedulePaint();
    }catch{
     if(!disposed&&!controller.signal.aborted){failed.add(index);element.dataset.failedFrames=String(failed.size);}
    }finally{
     if(pending.get(index)===controller)pending.delete(index);
     if(!disposed)pump();
    }
   };
   const pump=()=>{
    if(disposed)return;
    // An old neighborhood must never block the frame the visitor is requesting now.
    if(!images.has(target)&&!pending.has(target)&&!failed.has(target)&&pending.size>=4){
     const stale=[...pending.keys()].sort((a,b)=>Math.abs(b-target)-Math.abs(a-target))[0];
     pending.get(stale)?.abort();pending.delete(stale);
    }
    const desired=[target,...[...anchors].sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))];
    for(let offset=1;offset<=8;offset++)desired.push(target+offset,target-offset);
    for(const index of desired){
     if(pending.size>=4)break;
     if(index<0||index>=FRAME_COUNT||images.has(index)||pending.has(index)||failed.has(index))continue;
     const controller=new AbortController();pending.set(index,controller);void load(index,controller);
    }
   };
   const seek=(progress:number)=>{
    target=Math.min(FRAME_COUNT-1,Math.max(0,Math.round(progress*(FRAME_COUNT-1))));
    surface.dataset.target=String(target);element.style.setProperty('--reveal-progress',String(progress));
    pump();schedulePaint();
   };
   const trigger=ScrollTrigger.create({trigger:element,start:'top top',end:'bottom bottom',invalidateOnRefresh:true,onUpdate:self=>seek(self.progress),onRefresh:self=>seek(self.progress)});
   const refresh=()=>{if(!disposed){trigger.refresh();seek(trigger.progress);}};
   const observer=new ResizeObserver(refresh);observer.observe(element);observer.observe(element.querySelector('.reveal-stage')!);
   window.addEventListener('pageshow',refresh);
   refresh();
   return()=>{
    disposed=true;observer.disconnect();window.removeEventListener('pageshow',refresh);trigger.kill();cancelAnimationFrame(raf);
    pending.forEach(controller=>controller.abort());pending.clear();images.forEach(image=>image.close());images.clear();surface.style.opacity='0';
   };
  });
  return()=>media.revert();
 },[]);
 const chapters=[{label:'01 / THE ANTICIPATION',title:section.title,description:section.subtitle,button:section.button||'Plan your event',destination:section.destination||'booking'},{label:'02 / THE REVEAL',title:'An entrance.\nAn experience.',description:'Exceptional food, presented with care. A menu that makes your occasion feel unmistakably yours.',button:'Discover the menu',destination:'menu'},{label:'03 / THE CELEBRATION',title:'Made to savour.\nMade to remember.',description:'Catering, bespoke cakes and thoughtful service. Every detail of your celebration, brought together by Rashmed.',button:'Create your celebration',destination:'booking'}];
 return <section className="royal-reveal" ref={root} aria-label="Rashmed catering reveal">
  <div className="reveal-stage">
   <div className="reveal-media" aria-hidden="true"><picture><source media="(max-width: 760px) and (max-aspect-ratio: 3/4)" srcSet={frameURL(0,true)}/><img src={frameURL(0)} alt="" fetchPriority="high"/></picture><canvas ref={canvas}/></div>
   <div className="reveal-shade"/>
   <div className="reveal-copy">
    {chapters.map((item,index)=><div key={item.label} className={'reveal-chapter '+(chapter===index?'is-active':'')} aria-hidden={chapter!==index}>
     <span className="eyebrow">{item.label}</span>
     {index===0?<h1>{item.title}</h1>:<h2>{item.title}</h2>}
     <p>{item.description}</p><button className="button" tabIndex={chapter===index?0:-1} onClick={()=>navigate(item.destination)}>{item.button}<ArrowUpRight size={18}/></button>
    </div>)}
   </div>
   <div className="reveal-scroll-cue"><span>Scroll to reveal</span><i><b/></i></div>
  </div>
 </section>;
}
