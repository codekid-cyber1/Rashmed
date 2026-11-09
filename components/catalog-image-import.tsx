'use client';

import {useState} from 'react';
import type {Dispatch,SetStateAction} from 'react';
import type {Content} from '@/lib/royal';

const collections=['foods','drinks','services'] as const;
type Props={draft:Content;setDraft:Dispatch<SetStateAction<Content>>};

export default function CatalogImageImport({draft,setDraft}:Props){
 const [links,setLinks]=useState<Map<string,string>|null>(null);
 const [message,setMessage]=useState('');
 const [error,setError]=useState(false);
 const [loading,setLoading]=useState(false);

 async function readLinks(file:File){
  setLinks(null);
  setMessage('');
  setError(false);
  setLoading(true);
  try{
   if(file.size>128000)throw new Error('Choose a JSON file smaller than 128 KB.');
   const parsed:unknown=JSON.parse(await file.text());
   if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('Use a JSON object with menu item IDs and image links.');
   const entries=Object.entries(parsed);
   if(!entries.length)throw new Error('The file contains no image links.');
   const known=new Set(collections.flatMap(group=>draft[group].map(item=>item.id)));
   const next=new Map<string,string>();
   for(const [id,link] of entries){
    if(!known.has(id))throw new Error('No menu item matches '+id+'.');
    if(typeof link!=='string'||link.length>2048||!/^https:\/\//i.test(link))throw new Error('Use a valid HTTPS image link for '+id+'.');
    let url:URL;
    try{url=new URL(link);}catch{throw new Error('Use a valid HTTPS image link for '+id+'.');}
    if(url.username||url.password)throw new Error('Use a public image link for '+id+'.');
    next.set(id,url.href);
   }
   setLinks(next);
   setMessage(next.size+' image links ready. Applying replaces the photos for those items in your draft.');
  }catch(issue){
   setError(true);
   setMessage(issue instanceof SyntaxError?'This file is not valid JSON.':(issue as Error).message);
  }finally{setLoading(false);}
 }

 function applyLinks(){
  if(!links)return;
  setDraft(current=>{
   const next={...current};
   for(const group of collections){
    next[group]=current[group].map(item=>{
     const image=links.get(item.id);
     return image?{...item,image}:item;
    });
   }
   return next;
  });
  setMessage(links.size+' image links applied. Select Save draft or Publish changes to keep them.');
  setLinks(null);
 }

 return <details className="panel"><summary>Import menu image links</summary>
  <p>Attach existing image URLs to dishes, drinks and catering services in one step.</p>
  <label>Image links file<input type="file" accept=".json,application/json" disabled={loading} onChange={event=>{
   const file=event.target.files?.[0];
   event.target.value='';
   if(file)void readLinks(file);
  }}/></label>
  {message&&<p role={error?'alert':'status'} className={error?'error':'muted'}>{message}</p>}
  <button type="button" className="outline" disabled={!links||loading} onClick={applyLinks}>Apply to draft</button>
 </details>;
}
