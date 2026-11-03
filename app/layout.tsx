import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'Rashmed | Catering & Bespoke Cakes',description:'Exceptional event menus and beautifully crafted celebration cakes.',icons:{icon:'/favicon.svg'}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
