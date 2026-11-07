'use client';

import {useRef,useState} from 'react';
import type {Dispatch,SetStateAction} from 'react';
import {ArrowLeft,ArrowRight,CalendarDays,Check,ImagePlus,Sparkles} from 'lucide-react';
import {cakeGroups,estimate,minBookingDate,money} from '@/lib/royal';
import type {Content,Selection} from '@/lib/royal';
import {upload,isLive} from '@/lib/royal-store';
import RoyalImage from './royal-image';

export const eventOccasions=['Wedding','Birthday','Anniversary','Corporate event','Private celebration','Just because','Other'];
const steps=[
 {label:'Occasion',title:'Tell us what you’re celebrating.',description:'Start with the occasion and your preferred date.',groups:[]},
 {label:'Design',title:'Choose the shape and size.',description:'Set the silhouette, serving size and number of tiers.',groups:['Shape','Size','Tiers']},
 {label:'Flavours',title:'Make every slice yours.',description:'Pair a cake flavour with a filling and finish.',groups:['Flavour','Filling','Frosting']},
 {label:'Details',title:'Add your personal touches.',description:'Share the colours, inscription or inspiration you have in mind. Everything here is optional.',groups:[]},
 {label:'Review',title:'Your cake, at a glance.',description:'Review your choices and add the design to your event inquiry.',groups:[]},
];
type Props={content:Content;selection:Selection;setSelection:Dispatch<SetStateAction<Selection>>;go:(page:string)=>void;notify:(message:string)=>void};

export default function RoyalCakeBuilder({content,selection,setSelection,go,notify}:Props){
 const [step,setStep]=useState(0),[furthest,setFurthest]=useState(0);
 const [cake,setCake]=useState<Record<string,string>>(()=>({...Object.fromEntries(cakeGroups.map(group=>[group,content.cakes.find(option=>option.group===group&&option.active)?.id||''])),...selection.cake}));
 const [date,setDate]=useState<string|null>(selection.cake?.date||null);
 const [occasion,setOccasion]=useState(()=>{const value=selection.cake?.occasion||selection.details.occasion||'Wedding';return value==='Corporate'?'Corporate event':eventOccasions.includes(value)?value:'Other';});
 const [error,setError]=useState(''),[uploading,setUploading]=useState(false),[fileName,setFileName]=useState('');
 const heading=useRef<HTMLHeadingElement>(null);
 const earliest=minBookingDate(content,true),available=content.settings.cakeAvailable==='true';
 const selectedDate=date??(selection.details.date>=earliest?selection.details.date:earliest);
 const current=steps[step];
 const choice=(group:string)=>content.cakes.find(option=>option.group===group&&option.id===cake[group]&&option.active);
 const currency=content.settings.currency;
 let total:number|null=null;
 try{total=estimate(content,{items:{},cake,details:{}});}catch{}
 const update=(key:string,value:string)=>{setCake(previous=>({...previous,[key]:value}));setError('');};
 const jump=(next:number)=>{
  setError('');setStep(next);
  requestAnimationFrame(()=>heading.current?.focus());
 };
 const next=()=>{
  if(!available||uploading)return;
  if((step===0||step===4)&&(!selectedDate||selectedDate<earliest||content.blockedDates.includes(selectedDate))){
   if(step===4)jump(0);
   setError('Choose an available date on or after '+earliest+'.');return;
  }
  const missing=(step===4?cakeGroups:current.groups).find(group=>!choice(group));
  if(missing){
   if(step===4)jump(steps.findIndex(item=>item.groups.includes(missing)));
   setError('Choose an available '+missing.toLowerCase()+' to continue.');return;
  }
  if(step<steps.length-1){setFurthest(previous=>Math.max(previous,step+1));jump(step+1);return;}
  if(total===null){setError('Review your cake options before continuing.');return;}
  setSelection(previous=>({...previous,cake:{...cake,occasion,date:selectedDate},details:{...previous.details,date:selectedDate,occasion}}));
  notify('Your cake has been added to your event.');
  go('booking');
 };
 const addInspiration=async(file:File)=>{
  setUploading(true);setError('');
  try{update('inspiration',await upload(file,true));setFileName(file.name);}
  catch(error){setError((error as Error).message);}
  finally{setUploading(false);}
 };
 return <div className="wrap atelier-booking">
  <header className="atelier-intro">
   <div><span className="eyebrow"><Sparkles size={13}/> The Rashmed Cake Atelier</span><h1>Design your celebration cake.</h1></div>
   <p>Choose your style and flavours, then share your design with us for a tailored quote.</p>
  </header>
  {available?<div className="atelier-grid">
   <form className="atelier-form" onSubmit={event=>{event.preventDefault();next();}}>
    <ol className="atelier-progress" aria-label="Cake design steps">
     {steps.map((item,index)=><li key={item.label}><button type="button" disabled={index>furthest||uploading} aria-current={step===index?'step':undefined} onClick={()=>jump(index)}><span>{index<step?<Check size={14}/>:String(index+1).padStart(2,'0')}</span>{item.label}</button></li>)}
    </ol>
    <div className="atelier-form-body">
     <span className="eyebrow">Step {step+1} of {steps.length} · {current.label}</span>
     <h2 ref={heading} tabIndex={-1}>{current.title}</h2>
     <p className="atelier-description">{current.description}</p>
     {step===0&&<><div className="atelier-fields">
      <label>Occasion<select value={occasion} onChange={event=>setOccasion(event.target.value)}>{eventOccasions.map(value=><option key={value}>{value}</option>)}</select></label>
      <label>Celebration date<input type="date" required min={earliest} value={selectedDate} onChange={event=>{setDate(event.target.value);setError('');}}/></label>
     </div><p className="atelier-note"><CalendarDays size={18}/> <span>Earliest available date: <strong>{new Date(earliest+'T12:00:00').toLocaleDateString('en-NG',{day:'numeric',month:'long',year:'numeric'})}</strong>. We’ll confirm availability with your quote.</span></p></>}
     {current.groups.map(group=><fieldset className="atelier-options" key={group}>
      <legend>{group}</legend><div className="atelier-options-grid">
       {content.cakes.filter(option=>option.group===group&&option.active).map(option=><label className="atelier-option" key={option.id}>
        <input type="radio" name={group} value={option.id} checked={cake[group]===option.id} onChange={()=>update(group,option.id)}/>
        <span className="atelier-option-label">{option.name}<small>{option.price?money(option.price,currency):'Included'}</small></span><Check size={16} aria-hidden="true"/>
       </label>)}
       {!content.cakes.some(option=>option.group===group&&option.active)&&<p className="atelier-description">No {group.toLowerCase()} options are available right now.</p>}
      </div></fieldset>)}
     {step===3&&<>
      <div className="atelier-fields"><label>Colour palette<input value={cake.colours||''} maxLength={120} placeholder="e.g. Ivory and champagne" onChange={event=>update('colours',event.target.value)}/></label>
      <label>Cake inscription<input value={cake.inscription||''} maxLength={120} placeholder="e.g. Happy birthday, Amara" onChange={event=>update('inscription',event.target.value)}/></label></div>
      <label>Special instructions<textarea value={cake.instructions||''} maxLength={500} onChange={event=>update('instructions',event.target.value)} placeholder="Tell us about your theme or any dietary requirements"/></label>
      <div className="atelier-upload"><ImagePlus size={22}/><div><label>Inspiration photo<input type="file" disabled={uploading} accept="image/jpeg,image/png,image/webp" onChange={event=>{const file=event.target.files?.[0];if(file)void addInspiration(file);}}/></label><small>{isLive()?'Private JPG, PNG or WebP · up to 5 MB':'JPG, PNG or WebP · up to 1 MB in demo mode'}</small></div></div>
      {uploading&&<p role="status">Uploading your inspiration…</p>}
      {cake.inspiration&&<div className="atelier-attached"><span>{fileName||'Inspiration attached'}</span><button type="button" className="underlink" onClick={()=>{update('inspiration','');setFileName('');}}>Remove</button></div>}
     </>}
     {step===4&&<dl className="atelier-review">
      <div><dt>Occasion</dt><dd>{occasion}</dd></div><div><dt>Celebration date</dt><dd>{selectedDate}</dd></div>
      {cakeGroups.map(group=><div key={group}><dt>{group}</dt><dd>{choice(group)?.name||'Please choose'}</dd></div>)}
      {([['colours','Colour palette'],['inscription','Inscription'],['instructions','Special instructions']] as const).map(([key,label])=>cake[key]&&<div key={key}><dt>{label}</dt><dd>{cake[key]}</dd></div>)}
      {cake.inspiration&&<div><dt>Inspiration</dt><dd>Photo attached</dd></div>}
     </dl>}
     {error&&<p className="atelier-error" role="alert">{error}</p>}
    </div>
    <div className="atelier-actions">
     <div className="atelier-mobile-total"><span>Cake estimate</span><strong aria-live="polite">{total===null?'—':money(total,currency)}</strong></div>
     {step>0?<button type="button" className="underlink" disabled={uploading} onClick={()=>jump(step-1)}><ArrowLeft size={15}/> Back</button>:<span/>}
     <button type="submit" className="button" disabled={uploading}>{step===4?'Add cake to inquiry':'Continue'} <ArrowRight size={16}/></button>
    </div>
   </form>
   <aside className="atelier-rail" aria-label="Your cake estimate">
    <figure className="atelier-photo"><RoyalImage src="/images/rashmed-chocolate-entremet.jpg" alt="Chocolate cake with gold-leaf decoration"/><figcaption>Rashmed · Cake inspiration</figcaption></figure>
    <div className="atelier-estimate">
     <div className="atelier-estimate-total"><span>Cake estimate</span><strong aria-live="polite">{total===null?'—':money(total,currency)}</strong></div>
     <p>{total===null?'Complete your choices to see an estimate.':'Final pricing and availability are confirmed with your quote.'}</p>
     <dl>{['Size','Flavour','Frosting'].map(group=><div key={group}><dt>{group}</dt><dd>{choice(group)?.name||'Not chosen'}</dd></div>)}</dl>
    </div>
   </aside>
  </div>:<div className="atelier-unavailable"><h2>Cake inquiries are currently unavailable.</h2><p>You can still explore the catering collection.</p><button type="button" className="button" onClick={()=>go('menu')}>Explore the menu <ArrowRight size={16}/></button></div>}
 </div>;
}
