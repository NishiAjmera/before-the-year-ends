import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Before the Year Ends — Nishi Ajmera',description:'A December writing journal by Nishi Ajmera.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
