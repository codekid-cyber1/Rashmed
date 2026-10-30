'use client';
import {useEffect,useRef,useState} from 'react';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ArrowDown,ArrowUpRight} from 'lucide-react';
import {Content,Section} from '@/lib/royal';

const FRAME_COUNT=600;
const frameURL=(index:number,mobile=false)=>`/royal-sequence/${mobile?'mobile':'desktop'}/frame-${String(index+1).padStart(4,'0')}.webp`;

export default function RoyalExperience({section,navigate}:{section:Section;content:Content;navigate:(page:string)=>void}) {
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [chapter,setChapter]=useState(0);
 useEffect(()=>{
  if(!root.current||!canvas.current)return;
  gsap.registerPlugin(ScrollTrigger);
  const media=gsap.matchMedia();
  media.add({motion:'(prefers-reduced-motion: no-preference)',mobile:'(max-width: 760px)'},mediaContext=>{
   if(!mediaContext.conditions?.motion)return;
   const surface=canvas.current!,context=surface.getContext('2d',{alpha:false});
   if(!context)return;
   let disposed=false,target=0,lastPainted=-1,raf=0,activeChapter=0;
   const mobile=!!mediaContext.conditions.mobile;
   const images=new Map<number,HTMLImageElement>(),loading=new Set<number>(),failed=new Set<number>();
   const width=mobile?640:960,height=mobile?360:540;
   surface.width=width;surface.height=height;
   const paint=()=>{
    raf=0;if(disposed||!images.size)return;
    let best=target;
    if(!images.has(best))best=[...images.keys()].reduce((a,b)=>Math.abs(a-target)<Math.abs(b-target)?a:b);
    if(best!==lastPainted){context.drawImage(images.get(best)!,0,0,width,height);lastPainted=best;surface.style.opacity='1';surface.dataset.frame=String(best);}
   };
   const schedulePaint=()=>{if(!raf)raf=requestAnimationFrame(paint);};
   const pump=()=>{
    if(disposed)return;
    const desired=[target];
    for(let offset=1;offset<=10;offset++)desired.push(target+offset,target-offset);
    for(const index of desired){
     if(loading.size>=4)break;
     if(index<0||index>=FRAME_COUNT||images.has(index)||loading.has(index)||failed.has(index))continue;
     loading.add(index);const image=new Image();image.decoding='async';
     image.onload=()=>{
      loading.delete(index);if(disposed)return;
      images.set(index,image);
      // Bound decoded memory; frames outside the current scroll window can be refetched from browser cache.
      if(images.size>48){const farthest=[...images.keys()].sort((a,b)=>Math.abs(b-target)-Math.abs(a-target));for(const key of farthest.slice(0,images.size-48))images.delete(key);}
      schedulePaint();pump();
     };
     image.onerror=()=>{loading.delete(index);failed.add(index);pump();};
     image.src=frameURL(index,mobile);
    }
   };
   const playhead={frame:0};
   const tween=gsap.to(playhead,{frame:FRAME_COUNT-1,ease:'none',scrollTrigger:{trigger:root.current,start:'top top',end:'bottom bottom',scrub:.45,invalidateOnRefresh:true},onUpdate:()=>{
    target=Math.round(playhead.frame);schedulePaint();pump();
    const next=target<125?0:target<330?1:2;
    if(next!==activeChapter){activeChapter=next;setChapter(next);}
    root.current?.style.setProperty('--reveal-progress',String(target/(FRAME_COUNT-1)));
   }});
   pump();
   return()=>{disposed=true;tween.scrollTrigger?.kill();tween.kill();cancelAnimationFrame(raf);images.clear();surface.style.opacity='0';};
  });
  return()=>media.revert();
 },[]);
 const chapters=[{label:'01 / THE ANTICIPATION',title:section.title,description:section.subtitle,button:section.button||'Plan your event',destination:section.destination||'booking'},{label:'02 / THE REVEAL',title:'An entrance.\nAn experience.',description:'Exceptional food, presented with care. A menu that makes your occasion feel unmistakably yours.',button:'Discover the menu',destination:'menu'},{label:'03 / THE CELEBRATION',title:'Made to savour.\nMade to remember.',description:'Catering, bespoke cakes and thoughtful service. Every detail of your celebration, brought together by Royal.',button:'Create your celebration',destination:'booking'}];
 return <section className="royal-reveal" ref={root} aria-label="Royal catering reveal">
  <div className="reveal-stage">
   <div className="reveal-media" aria-hidden="true"><picture><source media="(max-width: 760px)" srcSet={frameURL(0,true)}/><img src={frameURL(0)} alt="" fetchPriority="high"/></picture><canvas ref={canvas}/></div>
   <div className="reveal-shade"/>
   <div className="reveal-kicker"><span>ROYAL / THE ART OF CELEBRATING</span><span>AN OCCASION, BEAUTIFULLY SERVED</span></div>
   <div className="reveal-copy">
    {chapters.map((item,index)=><div key={item.label} className={'reveal-chapter '+(chapter===index?'is-active':'')} aria-hidden={chapter!==index}>
     <span className="eyebrow">{item.label}</span>
     {index===0?<h1>{item.title}</h1>:<h2>{item.title}</h2>}
     <p>{item.description}</p><button className="button" tabIndex={chapter===index?0:-1} onClick={()=>navigate(item.destination)}>{item.button}<ArrowUpRight size={18}/></button>
    </div>)}
   </div>
   <div className="reveal-bottom"><span><ArrowDown size={14}/> SCROLL TO REVEAL</span><div className="reveal-progress"><i/></div><button onClick={()=>root.current?.nextElementSibling?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}>Explore Royal <ArrowDown size={14}/></button></div>
   <span className="reveal-footnote">A cinematic expression of the Royal experience</span>
  </div>
 </section>;
}
