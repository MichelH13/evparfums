import {createClient} from '@supabase/supabase-js'
export const supabase=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY)
export const brl=(n:number)=>(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
export type Product={id:string;name:string;brand:string|null;cost:number;price:number;stock:number;photo_url:string|null}
