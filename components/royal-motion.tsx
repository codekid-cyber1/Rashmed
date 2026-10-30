'use client';
import {useEffect} from 'react';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';

export default function RoyalMotion({page}:{page:string}) {
 useEffect(()=>{
  gsap.registerPlugin(ScrollTrigger);
  const media=gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)',()=>{
   const context=gsap.context(()=>{
    const intro=document.querySelectorAll('main .hero-content > *, main .page-heading > *');
    if(intro.length)gsap.fromTo(intro,{y:24,opacity:0},{y:0,opacity:1,duration:.8,stagger:.09,ease:'power3.out',clearProps:'all'});
    gsap.utils.toArray<HTMLElement>('main .section-heading, main .heading-row, main .split, main .service-pair, main .steps').forEach(element=>{
     gsap.fromTo(element,{y:32,opacity:0},{y:0,opacity:1,duration:.85,ease:'power2.out',clearProps:'all',scrollTrigger:{trigger:element,start:'top 92%',once:true}});
    });
   });
   return ()=>context.revert();
  });
  return ()=>media.revert();
 },[page]);
 return null;
}
