'use client';
import {useRef,useState,useEffect,useCallback} from 'react';
import {ArrowUpRight} from 'lucide-react';
import RoyalImage from './royal-image';
import type {Section} from '@/lib/royal';

const dishes=[
 {src:'/images/rashmed-nigerian-dining.jpg',name:'Nigerian fine dining',alt:'A silver cloche lifts above suya-crusted lamb, jollof rice and golden plantain'},
 {src:'/images/rashmed-scallops.jpg',name:'Intercontinental dining',alt:'Seared scallops with caviar, fresh greens and a golden sauce beneath a silver cloche'},
 {src:'/images/rashmed-chocolate-entremet.jpg',name:'Fine cakes',alt:'A glossy chocolate celebration cake finished with delicate gold leaves'},
];

export default function RoyalMobileHero({section,navigate}:{section:Section;navigate:(page:string)=>void}){
 const gallery=useRef<HTMLDivElement>(null);
 const [active,setActive]=useState(0);
 const choose=useCallback((index:number)=>{
  const next=(index+dishes.length)%dishes.length;
  const track=gallery.current;
  if(track?.clientWidth)track.scrollTo({left:next*track.clientWidth,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 },[]);
 useEffect(()=>{
  const timer=window.setInterval(()=>{
   if(document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches||gallery.current?.parentElement?.contains(document.activeElement))return;
   choose(active+1);
  },5000);
  return ()=>window.clearInterval(timer);
 },[active,choose]);
 return <div className="mobile-home-hero" role="region" aria-label="A taste of Rashmed">
  <div className="mobile-hero-gallery" ref={gallery} role="region" aria-label="Food inspiration gallery" aria-roledescription="carousel" tabIndex={0}
   onScroll={event=>{const el=event.currentTarget;if(el.clientWidth>0)setActive(Math.max(0,Math.min(dishes.length-1,Math.round(el.scrollLeft/el.clientWidth))));}}
   onKeyDown={event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();choose(active+(event.key==='ArrowRight'?1:-1));}}}>
   {dishes.map((dish,index)=><figure className="mobile-hero-slide" key={dish.src} role="group" aria-roledescription="slide" aria-label={`${index+1} of ${dishes.length}: ${dish.name}`}>
    <RoyalImage src={dish.src} alt={dish.alt} width={765} height={1024} loading={index===0?'eager':'lazy'} fetchPriority={index===0?'high':'auto'} draggable={false}/>
   </figure>)}
  </div>
  <div className="mobile-hero-copy">
   <h1>{section.title}</h1>
   <button className="mobile-hero-approach" onClick={()=>navigate('about')}>Discover our approach <ArrowUpRight size={16} strokeWidth={1.5}/></button>
   <div className="mobile-hero-pagination" role="group" aria-label="Choose a food photograph">
    {dishes.map((dish,index)=><button key={dish.src} aria-label={`Show ${dish.name}`} aria-pressed={active===index} onClick={()=>choose(index)}><span/></button>)}
   </div>
   <button className="mobile-hero-celebrate" onClick={()=>navigate('booking')}>Create your celebration <ArrowUpRight size={17} strokeWidth={1.5}/></button>
  </div>
 </div>;
}
