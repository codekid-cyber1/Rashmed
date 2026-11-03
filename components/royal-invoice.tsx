'use client';
import {useEffect,useState} from 'react';
import {Inquiry,Content,money,whatsappMessage} from '@/lib/royal';
import {Printer,MessageCircle,Check,ArrowLeft,Download,Copy,Share2} from 'lucide-react';

function hexToRgba(hex:string,alpha:number){
 const match=hex?.match(/[a-f\d]{2}/gi);
 if(!match||match.length<3)return `rgba(45,34,30,${alpha})`;
 const [r,g,b]=match.map(x=>parseInt(x,16));
 return `rgba(${r},${g},${b},${alpha})`;
}

function drawRoundedRect(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 if(typeof ctx.roundRect==='function'){
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  ctx.fill();
 }else{
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.lineTo(x+w-r,y);
  ctx.quadraticCurveTo(x+w,y,x+w,y+r);
  ctx.lineTo(x+w,y+h-r);
  ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  ctx.lineTo(x+r,y+h);
  ctx.quadraticCurveTo(x,y+h,x,y+h-r);
  ctx.lineTo(x,y+r);
  ctx.quadraticCurveTo(x,y,x+r,y);
  ctx.closePath();
  ctx.fill();
 }
}

function truncateText(ctx:CanvasRenderingContext2D,text:string,maxWidth:number){
 if(ctx.measureText(text).width<=maxWidth)return text;
 let t=text;
 while(t.length>0&&ctx.measureText(t+'…').width>maxWidth){
  t=t.slice(0,-1);
 }
 return t+'…';
}

export default function RoyalInvoice({
 inquiry,
 content,
 onEdit
}:{
 inquiry:Inquiry;
 content:Content;
 onEdit:()=>void;
}){
 const [imageSrc,setImageSrc]=useState<string>('');
 const [imageBlob,setImageBlob]=useState<Blob|null>(null);
 const [copied,setCopied]=useState(false);
 const [sharing,setSharing]=useState(false);

 const details=inquiry.snapshot.details;
 const royalPhone=(content.settings.whatsapp||'').replace(/[^0-9]/g,'');
 const clientPhone=(details.phone||'').replace(/[^0-9]/g,'');

 const renderInvoiceImage=()=>{
  const scale=2; // Sharp 2x retina
  const width=820;
  const items=inquiry.snapshot.priced_items||[];
  const hasCake=!!(inquiry.snapshot.priced_cake&&inquiry.snapshot.priced_cake.length);
  const cakeLines=hasCake?2:0;
  
  const baseHeight=590;
  const itemsHeight=items.length*48+cakeLines*32;
  const totalHeight=Math.max(760,baseHeight+itemsHeight);

  const canvas=document.createElement('canvas');
  canvas.width=width*scale;
  canvas.height=totalHeight*scale;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;

  ctx.scale(scale,scale);

  // Exact website theme colors
  const bg=content.theme.background||'#faf8f5';
  const ink=content.theme.foreground||'#2d221e';
  const accent=content.theme.accent||'#987647';
  const surface=content.theme.surface||'#eee8df';
  const fontDisplay=content.theme.font||'Georgia';
  const fontSans='DM Sans, -apple-system, BlinkMacSystemFont, Arial, sans-serif';

  const lineSubtle=hexToRgba(ink,0.12);
  const textMuted=hexToRgba(ink,0.65);
  const textSubtle=hexToRgba(ink,0.48);

  // Canvas background
  ctx.fillStyle=bg;
  ctx.fillRect(0,0,width,totalHeight);

  // Outer border
  ctx.strokeStyle=lineSubtle;
  ctx.lineWidth=1;
  ctx.strokeRect(18,18,width-36,totalHeight-36);

  // Luxury top accent bar
  ctx.fillStyle=accent;
  ctx.fillRect(45,36,width-90,3.5);

  // Brand header
  ctx.fillStyle=ink;
  ctx.font=`600 36px ${fontDisplay}, serif`;
  ctx.textAlign='left';
  ctx.fillText(content.settings.name||'Rashmed',45,82);

  // Tagline
  ctx.fillStyle=accent;
  ctx.font=`600 9px ${fontSans}`;
  ctx.fillText((content.settings.tagline||'CATERING & BESPOKE CAKES').toUpperCase(),46,100);

  // Location & contact
  ctx.fillStyle=textMuted;
  ctx.font=`11px ${fontSans}`;
  const contactText=`${content.settings.location||'Nigeria'}  ·  +${content.settings.whatsapp}${content.settings.email?`  ·  ${content.settings.email}`:''}`;
  ctx.fillText(contactText,46,118);

  // Header right - Invoice Title & Reference
  ctx.textAlign='right';
  ctx.fillStyle=accent;
  ctx.font=`700 9px ${fontSans}`;
  ctx.fillText('EVENT INVOICE',width-45,72);

  ctx.fillStyle=ink;
  ctx.font=`700 16px ${fontSans}`;
  ctx.fillText(`Ref: #${inquiry.reference}`,width-45,93);

  ctx.fillStyle=textMuted;
  ctx.font=`11px ${fontSans}`;
  const dateFormatted=new Date(inquiry.created_at||Date.now()).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  ctx.fillText(`Issued: ${dateFormatted}`,width-45,110);

  // Status badge
  ctx.fillStyle=surface;
  drawRoundedRect(ctx,width-165,120,120,22,11);
  ctx.strokeStyle=hexToRgba(accent,0.4);
  ctx.stroke();

  ctx.fillStyle=accent;
  ctx.font=`700 8.5px ${fontSans}`;
  ctx.textAlign='center';
  ctx.fillText((inquiry.status||'INQUIRY · PENDING').toUpperCase(),width-105,134);

  // Divider
  ctx.strokeStyle=lineSubtle;
  ctx.beginPath();
  ctx.moveTo(45,154);
  ctx.lineTo(width-45,154);
  ctx.stroke();

  // Client Details Card (Left)
  const cardW=(width-90-20)/2;
  const cardH=118;
  const cardY=168;

  ctx.fillStyle=surface;
  drawRoundedRect(ctx,45,cardY,cardW,cardH,10);
  ctx.strokeStyle=lineSubtle;
  ctx.stroke();

  ctx.textAlign='left';
  ctx.fillStyle=accent;
  ctx.font=`700 8.5px ${fontSans}`;
  ctx.fillText('CLIENT INFORMATION',60,cardY+24);

  ctx.fillStyle=ink;
  ctx.font=`600 12px ${fontSans}`;
  ctx.fillText(truncateText(ctx,details.name||'Valued Client',cardW-30),60,cardY+46);

  ctx.fillStyle=textMuted;
  ctx.font=`11px ${fontSans}`;
  ctx.fillText(`Phone: ${details.phone||'N/A'}`,60,cardY+66);
  if(details.email){
   ctx.fillText(`Email: ${truncateText(ctx,details.email,cardW-30)}`,60,cardY+84);
   ctx.fillText(`Location: ${truncateText(ctx,details.location||'N/A',cardW-30)}`,60,cardY+102);
  }else{
   ctx.fillText(`Location: ${truncateText(ctx,details.location||'N/A',cardW-30)}`,60,cardY+86);
  }

  // Event Details Card (Right)
  const cardRightX=45+cardW+20;
  ctx.fillStyle=surface;
  drawRoundedRect(ctx,cardRightX,cardY,cardW,cardH,10);
  ctx.strokeStyle=lineSubtle;
  ctx.stroke();

  ctx.fillStyle=accent;
  ctx.font=`700 8.5px ${fontSans}`;
  ctx.fillText('EVENT SPECIFICATIONS',cardRightX+15,cardY+24);

  ctx.fillStyle=ink;
  ctx.font=`600 12px ${fontSans}`;
  ctx.fillText(`Event Date: ${details.date||'Pending confirmation'}`,cardRightX+15,cardY+46);

  ctx.fillStyle=textMuted;
  ctx.font=`11px ${fontSans}`;
  ctx.fillText(`Guests: ${details.guests||'50'} guests  ·  Occasion: ${details.occasion||'Event'}`,cardRightX+15,cardY+66);
  if(details.dietary){
   ctx.fillText(`Dietary: ${truncateText(ctx,details.dietary,cardW-30)}`,cardRightX+15,cardY+84);
   if(details.notes)ctx.fillText(`Notes: ${truncateText(ctx,details.notes,cardW-30)}`,cardRightX+15,cardY+102);
  }else if(details.notes){
   ctx.fillText(`Notes: ${truncateText(ctx,details.notes,cardW-30)}`,cardRightX+15,cardY+86);
  }

  // Products Table Header
  const tableY=305;
  ctx.fillStyle=surface;
  drawRoundedRect(ctx,45,tableY,width-90,32,6);

  ctx.fillStyle=accent;
  ctx.font=`700 9px ${fontSans}`;
  ctx.textAlign='left';
  ctx.fillText('ITEM & DESCRIPTION',58,tableY+20);

  ctx.textAlign='center';
  ctx.fillText('QTY',width-270,tableY+20);

  ctx.textAlign='right';
  ctx.fillText('UNIT PRICE',width-140,tableY+20);
  ctx.fillText('AMOUNT',width-58,tableY+20);

  // Table Body Rows
  let rowY=tableY+54;

  items.forEach(item=>{
   ctx.textAlign='left';
   ctx.fillStyle=ink;
   ctx.font=`600 12.5px ${fontSans}`;
   ctx.fillText(truncateText(ctx,item.name,width-370),58,rowY);

   if(item.allergens){
    ctx.fillStyle=textSubtle;
    ctx.font=`9.5px ${fontSans}`;
    ctx.fillText(`Allergens: ${truncateText(ctx,item.allergens,width-370)}`,58,rowY+14);
   }

   ctx.textAlign='center';
   ctx.fillStyle=ink;
   ctx.font=`12px ${fontSans}`;
   ctx.fillText(String(item.quantity),width-270,rowY);

   ctx.textAlign='right';
   ctx.fillStyle=textMuted;
   ctx.font=`12px ${fontSans}`;
   ctx.fillText(money(item.unit_price,content.settings.currency),width-140,rowY);

   ctx.fillStyle=ink;
   ctx.font=`600 12.5px ${fontSans}`;
   ctx.fillText(money(item.quantity*item.unit_price,content.settings.currency),width-58,rowY);

   // Row divider
   ctx.strokeStyle=hexToRgba(ink,0.07);
   ctx.beginPath();
   ctx.moveTo(45,rowY+24);
   ctx.lineTo(width-45,rowY+24);
   ctx.stroke();

   rowY+=46;
  });

  // Cake row if present
  if(hasCake){
   const cakePrice=inquiry.snapshot.priced_cake!.reduce((acc,c)=>acc+(c.price||0),0);
   ctx.textAlign='left';
   ctx.fillStyle=ink;
   ctx.font=`600 12.5px ${fontSans}`;
   ctx.fillText('Bespoke Celebration Cake',58,rowY);

   ctx.fillStyle=textSubtle;
   ctx.font=`9.5px ${fontSans}`;
   const cakeSummary=inquiry.snapshot.priced_cake!.map(c=>`${c.group}: ${c.name}`).join(' · ');
   ctx.fillText(truncateText(ctx,cakeSummary,width-370),58,rowY+14);

   if(inquiry.snapshot.cake?.inscription){
    ctx.fillText(`Inscription: "${truncateText(ctx,inquiry.snapshot.cake.inscription,width-400)}"`,58,rowY+27);
   }

   ctx.textAlign='center';
   ctx.fillStyle=ink;
   ctx.font=`12px ${fontSans}`;
   ctx.fillText('1',width-270,rowY);

   ctx.textAlign='right';
   ctx.fillStyle=textMuted;
   ctx.font=`12px ${fontSans}`;
   ctx.fillText(money(cakePrice,content.settings.currency),width-140,rowY);

   ctx.fillStyle=ink;
   ctx.font=`600 12.5px ${fontSans}`;
   ctx.fillText(money(cakePrice,content.settings.currency),width-58,rowY);

   ctx.strokeStyle=hexToRgba(ink,0.07);
   ctx.beginPath();
   ctx.moveTo(45,rowY+36);
   ctx.lineTo(width-45,rowY+36);
   ctx.stroke();

   rowY+=56;
  }

  // Grand Total Box
  rowY+=10;
  ctx.fillStyle=surface;
  drawRoundedRect(ctx,45,rowY,width-90,52,8);
  ctx.strokeStyle=hexToRgba(accent,0.3);
  ctx.stroke();

  ctx.textAlign='left';
  ctx.fillStyle=accent;
  ctx.font=`700 10.5px ${fontSans}`;
  ctx.fillText('ESTIMATED TOTAL (INDICATIVE QUOTE)',65,rowY+31);

  ctx.textAlign='right';
  ctx.fillStyle=ink;
  ctx.font=`700 22px ${fontSans}`;
  ctx.fillText(money(inquiry.total,content.settings.currency),width-65,rowY+33);

  // Notice & Footer Terms
  rowY+=75;
  ctx.textAlign='left';
  ctx.fillStyle=textMuted;
  ctx.font=`10px ${fontSans}`;
  ctx.fillText(`Notice: ${content.settings.policy||'Prices shown are illustrative estimates. Final quote confirmed directly by Rashmed.'}`,45,rowY);
  ctx.fillText(`${content.settings.deliveryNotice||'Delivery and setup are quoted for your location.'}`,45,rowY+16);

  // Bottom brand signature
  ctx.strokeStyle=hexToRgba(accent,0.25);
  ctx.beginPath();
  ctx.moveTo(45,totalHeight-55);
  ctx.lineTo(width-45,totalHeight-55);
  ctx.stroke();

  ctx.fillStyle=accent;
  ctx.font=`600 9px ${fontSans}`;
  ctx.fillText(`Prepared by ${content.settings.name||'Rashmed'} Atelier`,45,totalHeight-38);

  ctx.textAlign='right';
  ctx.fillStyle=textSubtle;
  ctx.font=`9px ${fontSans}`;
  ctx.fillText(`© ${new Date().getFullYear()} ${content.settings.name||'Rashmed'}. All rights reserved.`,width-45,totalHeight-38);

  setImageSrc(canvas.toDataURL('image/png'));
  canvas.toBlob(blob=>{
   if(blob)setImageBlob(blob);
  },'image/png');
 };

 useEffect(()=>{
  if(typeof window!=='undefined'){
   if(document.fonts){
    document.fonts.ready.then(renderInvoiceImage);
   }else{
    renderInvoiceImage();
   }
  }
 },[inquiry,content]);

 const handleDownload=()=>{
  if(!imageSrc)return;
  const link=document.createElement('a');
  link.href=imageSrc;
  link.download=`Rashmed-Invoice-${inquiry.reference}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
 };

 const handleShareImageToWhatsApp=async(targetPhone=royalPhone)=>{
  if(!imageBlob)return;
  setSharing(true);
  const filename=`Rashmed-Invoice-${inquiry.reference}.png`;
  const file=new File([imageBlob],filename,{type:'image/png'});

  // 1. Mobile & Web Share API with file support: directly sends the real image file to WhatsApp!
  if(typeof navigator!=='undefined'&&navigator.canShare&&navigator.canShare({files:[file]})){
   try{
    await navigator.share({
     files:[file],
     title:`Rashmed Invoice #${inquiry.reference}`,
     text:`Rashmed Event Invoice #${inquiry.reference} for ${details.name} (${money(inquiry.total,content.settings.currency)})`
    });
    setSharing(false);
    return;
   }catch(err:any){
    if(err.name!=='AbortError'){
     console.warn('Native share failed:',err);
    }
   }
  }

  // 2. Desktop clipboard: copy the PNG image directly to clipboard so Ctrl+V in WhatsApp Web pastes the image!
  let copiedToClipboard=false;
  try{
   if(typeof navigator!=='undefined'&&navigator.clipboard&&(window as any).ClipboardItem){
    await navigator.clipboard.write([
     new (window as any).ClipboardItem({'image/png':imageBlob})
    ]);
    copiedToClipboard=true;
    setCopied(true);
    setTimeout(()=>setCopied(false),8000);
   }
  }catch(err){
   console.warn('Clipboard image write error:',err);
  }

  // 3. Open WhatsApp chat with clean prompt
  const cleanPhone=(targetPhone||'').replace(/[^0-9]/g,'');
  const caption=copiedToClipboard
   ?`*RASHMED — EVENT INVOICE #${inquiry.reference}*\nClient: ${details.name}\nTotal: ${money(inquiry.total,content.settings.currency)}\n\n(Invoice image is copied to clipboard — press Ctrl+V / Paste to send image)\nThis is an inquiry, subject to confirmation.`
   :`*RASHMED — EVENT INVOICE #${inquiry.reference}*\nClient: ${details.name}\nTotal: ${money(inquiry.total,content.settings.currency)}\nThis is an inquiry, subject to confirmation.`;
  
  const waUrl=cleanPhone
   ?`https://wa.me/${cleanPhone}?text=${encodeURIComponent(caption)}`
   :`https://wa.me/?text=${encodeURIComponent(caption)}`;

  if(typeof window!=='undefined'){
   window.open(waUrl,'_blank');
  }
  setSharing(false);
 };

 const handlePrint=()=>{
  if(typeof window!=='undefined'){
   window.print();
  }
 };

 return (
  <div className="invoice-screen">
   <div className="invoice-actions no-print">
    <div className="invoice-status-banner">
     <Check size={18}/>
     <div>
      <strong>Inquiry Created & Invoice Image Ready</strong>
      <small>Reference: #{inquiry.reference}</small>
     </div>
    </div>
    <div className="invoice-action-buttons">
     <button className="button" onClick={()=>handleShareImageToWhatsApp(royalPhone)} type="button" disabled={!imageBlob||sharing}>
      <MessageCircle size={16}/> Send Invoice Image to WhatsApp
     </button>
     <button className="button secondary" onClick={handleDownload} type="button" disabled={!imageSrc}>
      <Download size={16}/> Download Image (PNG)
     </button>
     {clientPhone&&<button className="button outline" onClick={()=>handleShareImageToWhatsApp(clientPhone)} type="button" disabled={!imageBlob||sharing}>
      <Share2 size={16}/> Send copy to client
     </button>}
     <button className="button outline" onClick={handlePrint} type="button">
      <Printer size={16}/> Print
     </button>
     <button className="text-btn" onClick={onEdit} type="button">
      <ArrowLeft size={14}/> Back to inquiry
     </button>
    </div>
   </div>

   {copied&&(
    <div className="invoice-clipboard-notice no-print" role="status">
     <Check size={16}/>
     <div>
      <strong>Invoice Image Copied to Clipboard!</strong>
      <span> WhatsApp Web is open. Simply press <b>Ctrl + V</b> (or Right Click &gt; Paste) in the chat to send the invoice image.</span>
     </div>
    </div>
   )}

   <div className="invoice-image-presentation">
    <div className="invoice-image-header-bar no-print">
     <span><Check size={14}/> High-Resolution Invoice Image (Rashmed Color Palette)</span>
     <small>Tap or right-click to copy, save or drag directly into WhatsApp</small>
    </div>
    {imageSrc?(
     <div className="invoice-image-card">
      <img
       src={imageSrc}
       alt={`Invoice #${inquiry.reference}`}
       className="invoice-rendered-image"
      />
     </div>
    ):(
     <div className="invoice-image-loading">
      <span>Rendering luxury invoice image in website palette…</span>
     </div>
    )}
   </div>
  </div>
 );
}
