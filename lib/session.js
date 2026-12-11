import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
export const cookie=(req,name)=>req.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);
export function setCookie(name,value,age){return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=${age}`;}
function key(){if(!process.env.SESSION_SECRET||process.env.SESSION_SECRET.length<32)throw Error('SESSION_SECRET must be at least 32 characters.');return createHash('sha256').update(process.env.SESSION_SECRET).digest();}
export function seal(value){const iv=randomBytes(12);const c=createCipheriv('aes-256-gcm',key(),iv);const enc=Buffer.concat([c.update(JSON.stringify(value)),c.final()]);return Buffer.concat([iv,c.getAuthTag(),enc]).toString('base64url');}
export function session(req){try{const raw=Buffer.from(cookie(req,'dw_session')||'','base64url');const d=createDecipheriv('aes-256-gcm',key(),raw.subarray(0,12));d.setAuthTag(raw.subarray(12,28));const x=JSON.parse(Buffer.concat([d.update(raw.subarray(28)),d.final()]));return x.exp>Date.now()?x:null;}catch{return null;}}
export const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
