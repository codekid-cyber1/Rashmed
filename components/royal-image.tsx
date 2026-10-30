'use client';
/* eslint-disable @next/next/no-img-element -- CMS images need a direct fallback, and bundled samples are already sized for the interface. */
import type {ImgHTMLAttributes} from 'react';

const samples:Record<string,string>={
 '1511795409834-ef04bbd61622':'event',
 '1547592180-85f173990554':'food',
 '1535254973040-607b92a28d9c':'cake',
 '1414235077428-338989a2e8c0':'table',
 '1532550907401-a500c9a57435':'chicken',
 '1473093295043-cdd812d0e601':'pasta',
 '1512621776951-a57141f2eefd':'salad',
 '1579871494447-9811cf80d66c':'sushi',
 '1513558161293-cdaf765edfd7':'drinks',
};
function source(src:ImgHTMLAttributes<HTMLImageElement>['src']){
 if(typeof src!=='string')return src;
 const match=src.match(/^https:\/\/images\.unsplash\.com\/photo-([^?]+)/);
 return match&&samples[match[1]]?'/images/'+samples[match[1]]+'.jpg':src;
}
export default function RoyalImage({src,alt,...props}:ImgHTMLAttributes<HTMLImageElement>){
 return <img {...props} src={source(src)||'/images/placeholder.svg'} alt={alt||''} onError={event=>{const image=event.currentTarget;if(!image.src.endsWith('/images/placeholder.svg'))image.src='/images/placeholder.svg';}}/>;
}
