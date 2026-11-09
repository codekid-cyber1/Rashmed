'use client';

import {useRef,useState} from 'react';
import type {Dispatch,SetStateAction} from 'react';
import {ArrowLeft,ArrowRight,CalendarDays,Check,MessageCircle} from 'lucide-react';
import {cakeGroups,estimate,minBookingDate,money} from '@/lib/royal';
import type {Content,Selection} from '@/lib/royal';
import RoyalImage from './royal-image';

export const eventOccasions=['Wedding','Birthday','Anniversary','Corporate event','Private celebration','Just because','Other'];
const cupcakeType='Cupcakes';
const cakeTypes=['Classic celebration','Wedding & multi-tier','Milestone cake','Corporate celebration',cupcakeType];
const steps=[
 {label:'Foundation',title:'Design your celebration cake',description:'Choose your style and flavour, then request a tailored quote.',groups:['Tiers','Flavour']},
 {label:'Finish',title:'Make every slice yours.',description:'Choose a shape, serving size, filling and frosting.',groups:['Shape','Size','Filling','Frosting']},
 {label:'Details',title:'Add your personal touches.',description:'Share the colours, inscription or celebration notes. If you have an inspiration photo, share it directly on WhatsApp.',groups:[]},
 {label:'Review',title:'Your cake, at a glance.',description:'Review your choices and add the design to your event inquiry.',groups:[]},
];
function tierCount(id:string,name:string){
 if(id==='tier-0'||/\b(one|1|single)\b/i.test(name))return 1;
 if(id==='tier-1'||/\b(two|2|double)\b/i.test(name))return 2;
 if(id==='tier-2'||/\b(three|3|triple)\b/i.test(name))return 3;
 return null;
}
const tierImage=(tier:number)=>'/images/rashmed-cake-tier-'+tier+'.webp';
const dateLabel=(date:string)=>date?new Date(date+'T12:00:00').toLocaleDateString('en-NG',{day:'numeric',month:'long',year:'numeric'}):'Choose a date';
type Props={content:Content;selection:Selection;setSelection:Dispatch<SetStateAction<Selection>>;go:(page:string)=>void;notify:(message:string)=>void};

export default function RoyalCakeBuilder({content,selection,setSelection,go,notify}:Props){
 const [step,setStep]=useState(0),[furthest,setFurthest]=useState(0);
 const [cake,setCake]=useState<Record<string,string>>(()=>({...Object.fromEntries(cakeGroups.map(group=>[group,content.cakes.find(option=>option.group===group&&option.active)?.id||''])),...selection.cake}));
 const [date,setDate]=useState<string|null>(selection.cake?.date||null);
 const [occasion,setOccasion]=useState(()=>{const value=selection.cake?.occasion||selection.details.occasion||'Wedding';return value==='Corporate'?'Corporate event':eventOccasions.includes(value)?value:'Other';});
 const [error,setError]=useState('');
 const heading=useRef<HTMLHeadingElement>(null),introHeading=useRef<HTMLHeadingElement>(null);
 const earliest=minBookingDate(content,true),available=content.settings.cakeAvailable==='true';
 const selectedDate=date??(selection.details.date>=earliest?selection.details.date:earliest);
 const current=steps[step];
 const choice=(group:string)=>content.cakes.find(option=>option.group===group&&option.id===cake[group]&&option.active);
 const tier=choice('Tiers');
 const tierNumber=tier?tierCount(tier.id,tier.name):null;
 const cakeType=cake.type||cakeTypes[0];
 const cupcakes=cakeType===cupcakeType;
 const cupcakeQuantity=cake.cupcakeQuantity??'12';
 const groups=cupcakes?current.groups.filter(group=>group==='Flavour'||group==='Frosting'):current.groups;
 const reviewGroups=cupcakes?['Flavour','Frosting']:cakeGroups;
 const isCustomFlavour=cake.Flavour==='custom'||(!choice('Flavour')&&!!cake.customFlavour?.trim());
 const flavour=isCustomFlavour?(cake.customFlavour?.trim()?`${cake.customFlavour.trim()} (Custom)`:'Custom flavour'):(choice('Flavour')?.name||'Not chosen');
 const finalStep=steps.length-1;
 const currency=content.settings.currency;
 let total:number|null=null;
 try{total=estimate(content,{items:{},cake,details:{}});}catch{}
 const update=(key:string,value:string)=>{setCake(previous=>({...previous,[key]:value}));setError('');};
 const jump=(next:number)=>{
  setError('');setStep(next);
  requestAnimationFrame(()=>(next===0?introHeading.current:heading.current)?.focus());
 };
 const next=()=>{
  if(!available)return;
  if((step===0||step===finalStep)&&(!selectedDate||selectedDate<earliest||content.blockedDates.includes(selectedDate))){
   if(step===finalStep)jump(0);
   setError('Choose an available date on or after '+earliest+'.');return;
  }
  if(cupcakes&&(step===0||step===finalStep)&&(!/^\d+$/.test(cupcakeQuantity)||Number(cupcakeQuantity)<1||Number(cupcakeQuantity)>10000)){
   if(step===finalStep)jump(0);
   setError('Enter a cupcake quantity between 1 and 10,000.');return;
  }
  const missing=(step===finalStep?reviewGroups:groups).find(group=>{
   if(group==='Flavour')return isCustomFlavour?!cake.customFlavour?.trim():!choice('Flavour');
   return !choice(group);
  });
  if(missing){
   if(step===finalStep)jump(steps.findIndex(item=>item.groups.includes(missing)));
   if(missing==='Flavour'&&isCustomFlavour){
    setError('Please enter your custom flavour.');
   }else{
    setError('Choose an available '+missing.toLowerCase()+' to continue.');
   }
   return;
  }
  if(step<steps.length-1){setFurthest(previous=>Math.max(previous,step+1));jump(step+1);return;}
  if(cupcakes){
   const message=[
    'Hello Rashmed, I’d like a quote for cupcakes.',
    'Quantity: '+cupcakeQuantity,
    'Occasion: '+occasion,
    'Event date: '+dateLabel(selectedDate),
    'Flavour: '+flavour,
    'Frosting: '+choice('Frosting')?.name,
    cake.colours?.trim()&&'Colours: '+cake.colours.trim(),
    cake.inscription?.trim()&&'Inscription: '+cake.inscription.trim(),
    cake.instructions?.trim()&&'Notes: '+cake.instructions.trim(),
    'Reference photo: (I will send any reference image in this chat)'
   ].filter(Boolean).join('\n');
   window.open('https://wa.me/'+content.settings.whatsapp+'?text='+encodeURIComponent(message),'_blank','noopener,noreferrer');
   return;
  }
  if(total===null){setError('Review your cake options before continuing.');return;}
  setSelection(previous=>({...previous,cake:{...cake,type:cakeType,occasion,date:selectedDate},details:{...previous.details,date:selectedDate,occasion}}));
  notify('Your cake has been added to your event.');
  go('booking');
 };
 return <div className="wrap atelier-booking"><div className="atelier-grid">
  <header className="atelier-intro">
   <span className="eyebrow">The Rashmed Cake Atelier</span><h1 ref={introHeading} tabIndex={-1}>Design your celebration cake</h1>
   <p>Choose your style and flavour, then request a tailored quote.</p>
  </header>
  {available?<>
   <figure className="atelier-photo">
    <RoyalImage src={cupcakes?'/images/rashmed-cupcakes.webp':tierImage(tierNumber||1)} alt={cupcakes?'Ivory buttercream cupcakes with sugar flowers and gold leaf':tierNumber?`${tierNumber}-tier ivory cake with sugar flowers and gold leaf`:'Ivory celebration cake inspiration'} width={900} height={1125}/>
    <figcaption>{cupcakes?'Cupcakes · Design inspiration':tierNumber?tier?.name+' · Design inspiration':'Design inspiration'}</figcaption>
   </figure>
   <aside className="atelier-estimate" aria-label="Order summary">
    <h2>Order summary</h2>
    <dl aria-live="polite"><div><dt>Cake type</dt><dd>{cakeType}</dd></div><div><dt>Occasion</dt><dd>{occasion}</dd></div><div><dt>Event date</dt><dd>{dateLabel(selectedDate)}</dd></div>{cupcakes?<div><dt>Quantity</dt><dd>{cupcakeQuantity||'Not entered'}</dd></div>:<div><dt>Number of tiers</dt><dd>{tier?.name||'Not chosen'}</dd></div>}<div><dt>Flavour</dt><dd>{flavour}</dd></div></dl>
   </aside>
   <form className="atelier-form" onSubmit={event=>{event.preventDefault();next();}}>
    {step>0&&<ol className="atelier-progress" aria-label="Cake design steps">
     {steps.map((item,index)=><li key={item.label}><button type="button" disabled={index>furthest} aria-current={step===index?'step':undefined} onClick={()=>jump(index)}><span>{index<step?<Check size={14}/>:String(index+1).padStart(2,'0')}</span>{item.label}</button></li>)}
    </ol>}
    <div className="atelier-form-body">
     {step>0&&<><span className="eyebrow">Step {step+1} of {steps.length} · {current.label}</span>
     <h2 ref={heading} tabIndex={-1}>{cupcakes&&step===finalStep?'Your cupcakes, at a glance.':current.title}</h2><p className="atelier-description">{cupcakes&&step===1?'Choose a frosting to complement your cupcake flavour.':cupcakes&&step===finalStep?'Review your choices, then request your quote on WhatsApp.':current.description}</p></>}
     {step===0&&<><div className="atelier-foundation">
      <fieldset className="atelier-card"><legend><span>01</span> Cake type</legend><label><span className="sr-only">Cake type</span><select value={cakeType} onChange={event=>update('type',event.target.value)}>{cakeTypes.map(value=><option key={value}>{value}</option>)}</select></label></fieldset>
      <fieldset className="atelier-card"><legend><span>02</span> Occasion &amp; event date</legend><div className="atelier-fields">
       <label><span className="sr-only">Occasion</span><select value={occasion} onChange={event=>setOccasion(event.target.value)}>{eventOccasions.map(value=><option key={value}>{value}</option>)}</select></label>
       <label><span className="sr-only">Celebration date</span><input type="date" required min={earliest} value={selectedDate} onChange={event=>{setDate(event.target.value);setError('');}}/></label>
      </div></fieldset>
      {cupcakes?<fieldset className="atelier-card"><legend><span>03</span> Cupcake quantity</legend><label><span className="sr-only">Cupcake quantity</span><input type="number" inputMode="numeric" min="1" max="10000" required value={cupcakeQuantity} onChange={event=>update('cupcakeQuantity',event.target.value)}/></label></fieldset>:<fieldset className="atelier-card"><legend><span>03</span> Number of tiers</legend><div className="atelier-tier-grid">
       {content.cakes.filter(option=>option.group==='Tiers'&&option.active).map(option=>{
        const count=tierCount(option.id,option.name);
        return <label className="atelier-tier" key={option.id}><input type="radio" name="Tiers" value={option.id} checked={cake.Tiers===option.id} onChange={()=>update('Tiers',option.id)}/>{count&&<RoyalImage src={tierImage(count)} alt="" width={900} height={1125}/>}<span>{option.name}</span>{cake.Tiers===option.id&&<Check size={13} aria-hidden="true"/>}</label>;
       })}
      </div></fieldset>}
      <fieldset className="atelier-card"><legend><span>04</span> Flavour</legend>
       <div style={{display:'flex',gap:'8px',marginBottom:'10px'}}>
        <button type="button" className={!isCustomFlavour?'button small':'outline small'} style={{flex:1,padding:'8px 10px',fontSize:'11px',textAlign:'center'}} onClick={()=>{const first=content.cakes.find(option=>option.group==='Flavour'&&option.active)?.id||'';setCake(prev=>({...prev,Flavour:first,customFlavour:''}));setError('');}}>Select menu flavour</button>
        <button type="button" className={isCustomFlavour?'button small':'outline small'} style={{flex:1,padding:'8px 10px',fontSize:'11px',textAlign:'center'}} onClick={()=>{setCake(prev=>({...prev,Flavour:'custom',customFlavour:prev.customFlavour||''}));setError('');}}>Write custom flavour</button>
       </div>
       {isCustomFlavour?(
        <label><span className="sr-only">Custom flavour</span><input value={cake.customFlavour||''} maxLength={120} placeholder="Enter your custom flavour" autoFocus onChange={event=>update('customFlavour',event.target.value)}/></label>
       ):(
        <label><span className="sr-only">Cake flavour</span><select value={cake.Flavour||''} onChange={event=>{if(event.target.value==='custom'){setCake(prev=>({...prev,Flavour:'custom',customFlavour:''}));}else{setCake(prev=>({...prev,Flavour:event.target.value,customFlavour:''}));}setError('');}}><option value="" disabled>Choose a flavour</option>{content.cakes.filter(option=>option.group==='Flavour'&&option.active).map(option=><option key={option.id} value={option.id}>{option.name}</option>)}<option value="custom">— Or write your own custom flavour —</option></select></label>
       )}
      </fieldset>
     </div><p className="atelier-note"><CalendarDays size={16}/> <span>Earliest available date: <strong>{dateLabel(earliest)}</strong>. Availability is confirmed with your quote.</span></p></>}
     {step>0&&groups.map(group=><fieldset className="atelier-options" key={group}>
      <legend>{group}</legend><div className="atelier-options-grid">
       {content.cakes.filter(option=>option.group===group&&option.active).map(option=><label className="atelier-option" key={option.id}>
        <input type="radio" name={group} value={option.id} checked={cake[group]===option.id} onChange={()=>update(group,option.id)}/>
        <span className="atelier-option-label">{option.name}{!cupcakes&&<small>{option.price?money(option.price,currency):'Included'}</small>}</span><Check size={16} aria-hidden="true"/>
       </label>)}
       {!content.cakes.some(option=>option.group===group&&option.active)&&<p className="atelier-description">No {group.toLowerCase()} options are available right now.</p>}
      </div></fieldset>)}
     {step===2&&<>
      <div className="atelier-fields"><label>Colour palette<input value={cake.colours||''} maxLength={120} placeholder="e.g. Ivory and champagne" onChange={event=>update('colours',event.target.value)}/></label>
      <label>Cake inscription<input value={cake.inscription||''} maxLength={120} placeholder="e.g. Happy birthday, Amara" onChange={event=>update('inscription',event.target.value)}/></label></div>
      <label>Special instructions<textarea value={cake.instructions||''} maxLength={500} onChange={event=>update('instructions',event.target.value)} placeholder="Tell us about your theme or any dietary requirements"/></label>
      <div className="atelier-upload" role="note" style={{alignItems:'flex-start'}}>
       <MessageCircle size={22} style={{color:'var(--accent,#987647)',flexShrink:0,marginTop:'2px'}}/>
       <div>
        <strong style={{display:'block',fontSize:'13px',marginBottom:'3px'}}>Have a cake reference or inspiration photo?</strong>
        <p className="atelier-description" style={{margin:0,fontSize:'12px',lineHeight:1.5}}>
         You can send your cake reference photo or moodboard directly with us on WhatsApp when requesting your quote.
        </p>
       </div>
      </div>
     </>}
     {step===finalStep&&<dl className="atelier-review">
      <div><dt>Cake type</dt><dd>{cakeType}</dd></div>
      <div><dt>Occasion</dt><dd>{occasion}</dd></div><div><dt>Celebration date</dt><dd>{selectedDate}</dd></div>
      {cupcakes&&<div><dt>Quantity</dt><dd>{cupcakeQuantity}</dd></div>}
      {reviewGroups.map(group=><div key={group}><dt>{group}</dt><dd>{group==='Flavour'?flavour:(choice(group)?.name||'Please choose')}</dd></div>)}
      {([['colours','Colour palette'],['inscription','Inscription'],['instructions','Special instructions']] as const).map(([key,label])=>cake[key]&&<div key={key}><dt>{label}</dt><dd>{cake[key]}</dd></div>)}
      <div><dt>Reference photo</dt><dd>Share via WhatsApp</dd></div>
     </dl>}
     {error&&<p className="atelier-error" role="alert">{error}</p>}
    </div>
    <div className="atelier-actions">
     {cupcakes?<div className="atelier-price atelier-quote" aria-live="polite"><strong>Priced on request</strong><small>Get a tailored quote for your quantity and design.</small></div>:<div className="atelier-price"><span>{step===0?'Estimated base price':'Cake estimate'}</span><strong aria-live="polite">{total===null?'—':money(total,currency)}</strong><small>{total===null?'Complete your choices to see an estimate.':isCustomFlavour?'Custom flavours are priced separately in your quote.':'Final pricing is confirmed with your quote.'}</small></div>}
     {step>0&&<button type="button" className="underlink" onClick={()=>jump(step-1)}><ArrowLeft size={15}/> Back</button>}
     <button type="submit" className="button">{step===finalStep?(cupcakes?'Request quote on WhatsApp':'Add cake to inquiry'):step===0?'Begin your design journey':'Continue'} <ArrowRight size={17}/></button>
    </div>
   </form>
  </>:<div className="atelier-unavailable"><h2>Cake inquiries are currently unavailable.</h2><p>You can still explore the catering collection.</p><button type="button" className="button" onClick={()=>go('menu')}>Explore the menu <ArrowRight size={16}/></button></div>}
 </div></div>;
}
