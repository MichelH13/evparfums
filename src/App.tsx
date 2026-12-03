import {useEffect,useState,useCallback,ReactNode} from 'react'
import {motion,AnimatePresence} from 'framer-motion'
import {Home,Package,ShoppingBag,Wallet,User,Plus,X,Camera,WifiOff} from 'lucide-react'
import {AreaChart,Area,XAxis,Tooltip,ResponsiveContainer} from 'recharts'
import type {Session} from '@supabase/supabase-js'
import {supabase,brl,Product} from './lib/supabase'

type Tab='home'|'products'|'sales'|'finance'|'profile'
const TABS:{k:Tab;l:string;i:typeof Home}[]=[{k:'home',l:'Início',i:Home},{k:'products',l:'Produtos',i:Package},{k:'sales',l:'Vendas',i:ShoppingBag},{k:'finance',l:'Financeiro',i:Wallet},{k:'profile',l:'Perfil',i:User}]
const num=(v:string)=>Number(v.replace(',','.'))||0
const uid=()=>crypto.randomUUID()

function Sheet({open,title,onClose,children}:{open:boolean;title:string;onClose:()=>void;children:ReactNode}){
 return <AnimatePresence>{open&&<motion.div className="fixed inset-0 z-50 bg-black/70" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose}>
  <motion.div onClick={e=>e.stopPropagation()} initial={{y:'100%'}} animate={{y:0}} exit={{y:'100%'}} transition={{type:'spring',damping:30,stiffness:300}}
   className="absolute bottom-0 inset-x-0 mx-auto max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-graphite p-5 pb-[calc(24px+env(safe-area-inset-bottom))] border-t border-gold/30">
   <div className="flex justify-between items-center mb-4"><h2 className="font-display text-2xl gold-text">{title}</h2><button aria-label="Fechar" onClick={onClose} className="p-3 -m-3"><X/></button></div>{children}
  </motion.div></motion.div>}</AnimatePresence>}
const Field=({l,children}:{l:string;children:ReactNode})=><label className="block mb-3"><span className="text-xs text-gold mb-1 block">{l}</span>{children}</label>

function Auth(){
 const [email,setE]=useState(''),[pw,setP]=useState(''),[up,setUp]=useState(false),[msg,setM]=useState(''),[b,setB]=useState(false)
 const go=async()=>{setB(true);setM('')
  const r=up?await supabase.auth.signUp({email,password:pw}):await supabase.auth.signInWithPassword({email,password:pw})
  setB(false);if(r.error)setM(r.error.message);else if(up&&!r.data.session)setM('Confirme o e-mail enviado para entrar.')}
 return <div className="min-h-dvh flex flex-col justify-center p-6 max-w-sm mx-auto">
  <h1 className="font-display text-6xl text-center gold-text">EV</h1><p className="text-center tracking-[.3em] text-xs text-gold mb-8">PARFUMS BUSINESS</p>
  <Field l="E-mail"><input className="input" type="email" inputMode="email" autoComplete="email" value={email} onChange={e=>setE(e.target.value)}/></Field>
  <Field l="Senha"><input className="input" type="password" autoComplete={up?'new-password':'current-password'} value={pw} onChange={e=>setP(e.target.value)}/></Field>
  {msg&&<p role="alert" className="text-sm text-red-300 mb-3">{msg}</p>}
  <button className="btn" disabled={b||!email||pw.length<6} onClick={go}>{up?'Criar conta':'Entrar'}</button>
  <button className="mt-4 text-sm text-gold py-3" onClick={()=>setUp(!up)}>{up?'Já tenho conta':'Criar nova conta'}</button></div>}

/* ---------- Início ---------- */
function HomeScreen({rev,act}:{rev:number;act:(a:string)=>void}){
 const [d,setD]=useState<any>(null)
 useEffect(()=>{supabase.rpc('dashboard').then(r=>setD(r.data))},[rev])
 if(!d)return <p className="text-center text-gold p-10">Carregando…</p>
 const saldo=d.received-d.invested-d.expenses,lucro=d.revenue-d.cogs-d.expenses
 const K=({l,v,big}:{l:string;v:string;big?:boolean})=><div className={`card p-4 ${big?'col-span-2':''}`}><p className="text-xs text-gold">{l}</p><p className={`font-display font-bold ${big?'text-4xl gold-text':'text-2xl'}`}>{v}</p></div>
 return <div>
  <motion.div initial={{rotateX:12,opacity:0}} animate={{rotateX:0,opacity:1}} style={{perspective:800}} className="grid grid-cols-2 gap-3">
   <K big l="Saldo disponível" v={brl(saldo)}/><K l="Faturamento" v={brl(d.revenue)}/><K l="Lucro líquido" v={brl(lucro)}/>
   <K l="Investimento acumulado" v={brl(d.invested)}/><K l="Despesas" v={brl(d.expenses)}/><K l="Estoque disponível" v={`${d.stock} un.`}/></motion.div>
  <div className="grid grid-cols-2 gap-3 mt-4">{[['sale','Registrar venda'],['product','Cadastrar produto'],['purchase','Registrar compra'],['expense','Registrar despesa']].map(([k,l])=>
   <button key={k} onClick={()=>act(k)} className="card min-h-24 p-3 flex flex-col items-center justify-center gap-1 active:scale-95 transition"><Plus className="text-gold"/><span className="text-sm font-semibold">{l}</span></button>)}</div></div>}

/* ---------- Produtos ---------- */
function useProducts(rev:number){const [p,setP]=useState<Product[]>([])
 useEffect(()=>{supabase.from('products').select('*').order('name').then(r=>setP((r.data as Product[])||[]))},[rev]);return p}
function ProductsScreen({rev}:{rev:number}){const ps=useProducts(rev)
 return <div className="space-y-3">{ps.length===0&&<p className="text-center text-gold/70 p-8">Nenhum produto ainda. Toque em + no Início para cadastrar.</p>}
  {ps.map(p=><div key={p.id} className="card p-3 flex gap-3 items-center">
   {p.photo_url?<img src={p.photo_url} alt={p.name} className="w-16 h-16 rounded-xl object-cover"/>:<div className="w-16 h-16 rounded-xl bg-ink grid place-items-center"><Package className="text-gold/50"/></div>}
   <div className="flex-1 min-w-0"><p className="font-semibold truncate">{p.name}</p><p className="text-xs text-gold/80">{p.brand||'—'} · custo {brl(p.cost)}</p></div>
   <div className="text-right"><p className="font-bold">{brl(p.price)}</p><p className={`text-xs ${p.stock<3?'text-red-300':'text-gold'}`}>{p.stock} un.</p></div></div>)}</div>}

function ProductForm({done}:{done:()=>void}){
 const [n,setN]=useState(''),[br,setBr]=useState(''),[c,setC]=useState(''),[pr,setPr]=useState(''),[f,setF]=useState<File|null>(null),[b,setB]=useState(false),[err,setErr]=useState('')
 const save=async()=>{setB(true);setErr('');let url:string|null=null
  if(f){const u=(await supabase.auth.getUser()).data.user!;const path=`${u.id}/${uid()}.jpg`
   const up=await supabase.storage.from('perfumes').upload(path,f,{contentType:f.type});if(up.error){setErr(up.error.message);setB(false);return}
   url=supabase.storage.from('perfumes').getPublicUrl(path).data.publicUrl}
  const r=await supabase.from('products').insert({name:n.trim(),brand:br.trim()||null,cost:num(c),price:num(pr),photo_url:url});setB(false)
  if(r.error)setErr(r.error.message);else done()}
 return <>
  <label className="card h-36 mb-3 grid place-items-center text-gold cursor-pointer overflow-hidden">
   {f?<img src={URL.createObjectURL(f)} className="w-full h-full object-cover" alt=""/>:<span className="flex flex-col items-center gap-1"><Camera/>Foto (câmera ou galeria)</span>}
   <input type="file" accept="image/*" className="hidden" onChange={e=>setF(e.target.files?.[0]||null)}/></label>
  <Field l="Nome do perfume"><input className="input" value={n} onChange={e=>setN(e.target.value)}/></Field>
  <Field l="Marca"><input className="input" value={br} onChange={e=>setBr(e.target.value)}/></Field>
  <div className="grid grid-cols-2 gap-3"><Field l="Custo (R$)"><input className="input" inputMode="decimal" value={c} onChange={e=>setC(e.target.value)}/></Field>
   <Field l="Preço de venda (R$)"><input className="input" inputMode="decimal" value={pr} onChange={e=>setPr(e.target.value)}/></Field></div>
  {err&&<p role="alert" className="text-red-300 text-sm mb-2">{err}</p>}
  <button className="btn" disabled={b||!n.trim()||num(pr)<=0} onClick={save}>{b?'Salvando…':'Salvar produto'}</button></>}

/* ---------- Vendas / Compra / Despesa ---------- */
function SaleForm({rev,done}:{rev:number;done:()=>void}){
 const ps=useProducts(rev),[cart,setCart]=useState<Record<string,number>>({}),[pay,setPay]=useState('pix'),[cust,setCust]=useState(''),[b,setB]=useState(false),[err,setErr]=useState('')
 const [key]=useState(uid) // chave de idempotência: reenvio/duplo toque nunca duplica a venda
 const items=Object.entries(cart).filter(([,q])=>q>0),total=items.reduce((s,[id,q])=>s+q*(ps.find(p=>p.id===id)?.price||0),0)
 const step=(p:Product,d:number)=>setCart(c=>({...c,[p.id]:Math.max(0,Math.min(p.stock,(c[p.id]||0)+d))}))
 const save=async()=>{setB(true);setErr('')
  let cid:string|null=null
  if(cust.trim()){const r=await supabase.from('customers').insert({name:cust.trim()}).select('id').single();if(r.error){setErr(r.error.message);setB(false);return};cid=r.data.id}
  const r=await supabase.rpc('register_sale',{p_client:key,p_customer:cid,p_payment:pay,p_items:items.map(([product_id,qty])=>({product_id,qty}))});setB(false)
  if(r.error)setErr(r.error.message);else done()}
 return <>
  <div className="space-y-2 mb-3">{ps.filter(p=>p.stock>0).map(p=><div key={p.id} className="card p-3 flex items-center gap-2">
   <div className="flex-1 min-w-0"><p className="truncate font-semibold text-sm">{p.name}</p><p className="text-xs text-gold">{brl(p.price)} · {p.stock} em estoque</p></div>
   <button className="w-11 h-11 rounded-xl bg-ink text-xl" onClick={()=>step(p,-1)} aria-label="Menos">−</button><span className="w-6 text-center font-bold">{cart[p.id]||0}</span>
   <button className="w-11 h-11 rounded-xl bg-gold text-ink text-xl" onClick={()=>step(p,1)} aria-label="Mais">+</button></div>)}
   {ps.every(p=>p.stock===0)&&<p className="text-gold/70 text-center p-4">Sem produtos em estoque.</p>}</div>
  <Field l="Cliente (opcional)"><input className="input" value={cust} onChange={e=>setCust(e.target.value)}/></Field>
  <Field l="Forma de pagamento"><select className="input" value={pay} onChange={e=>setPay(e.target.value)}>
   {[['pix','Pix'],['dinheiro','Dinheiro'],['credito','Crédito'],['debito','Débito'],['fiado','Fiado (a receber)']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>
  {err&&<p role="alert" className="text-red-300 text-sm mb-2">{err}</p>}
  <button className="btn" disabled={b||total<=0} onClick={save}>{b?'Registrando…':`Finalizar venda · ${brl(total)}`}</button></>}
function PurchaseForm({rev,done}:{rev:number;done:()=>void}){
 const ps=useProducts(rev),[pid,setPid]=useState(''),[q,setQ]=useState(''),[c,setC]=useState(''),[b,setB]=useState(false),[err,setErr]=useState(''),[key]=useState(uid)
 const save=async()=>{setB(true);const r=await supabase.rpc('register_purchase',{p_client:key,p_product:pid,p_qty:parseInt(q),p_cost:num(c)});setB(false);r.error?setErr(r.error.message):done()}
 return <><Field l="Produto"><select className="input" value={pid} onChange={e=>setPid(e.target.value)}><option value="">Selecione</option>{ps.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
  <div className="grid grid-cols-2 gap-3"><Field l="Quantidade"><input className="input" inputMode="numeric" pattern="[0-9]*" value={q} onChange={e=>setQ(e.target.value.replace(/\D/g,''))}/></Field>
   <Field l="Custo unitário (R$)"><input className="input" inputMode="decimal" value={c} onChange={e=>setC(e.target.value)}/></Field></div>
  {err&&<p role="alert" className="text-red-300 text-sm mb-2">{err}</p>}
  <button className="btn" disabled={b||!pid||!(parseInt(q)>0)} onClick={save}>{b?'Salvando…':'Registrar compra'}</button></>}
function ExpenseForm({done}:{done:()=>void}){
 const [d,setD]=useState(''),[a,setA]=useState(''),[cat,setCat]=useState('Operacional'),[b,setB]=useState(false),[err,setErr]=useState(''),[key]=useState(uid)
 const save=async()=>{setB(true);const r=await supabase.from('expenses').insert({client_id:key,description:d.trim(),amount:num(a),category:cat});setB(false);r.error?setErr(r.error.code==='23505'?'Despesa já registrada.':r.error.message):done()}
 return <><Field l="Descrição"><input className="input" value={d} onChange={e=>setD(e.target.value)}/></Field>
  <Field l="Valor (R$)"><input className="input" inputMode="decimal" value={a} onChange={e=>setA(e.target.value)}/></Field>
  <Field l="Categoria"><select className="input" value={cat} onChange={e=>setCat(e.target.value)}>{['Operacional','Marketing','Frete','Embalagem','Outros'].map(c=><option key={c}>{c}</option>)}</select></Field>
  {err&&<p role="alert" className="text-red-300 text-sm mb-2">{err}</p>}
  <button className="btn" disabled={b||!d.trim()||num(a)<=0} onClick={save}>{b?'Salvando…':'Registrar despesa'}</button></>}

function SalesScreen({rev}:{rev:number}){const [s,setS]=useState<any[]>([])
 useEffect(()=>{supabase.from('sales').select('id,total,payment,created_at,customers(name)').order('created_at',{ascending:false}).limit(50).then(r=>setS(r.data||[]))},[rev])
 return <div className="space-y-2">{s.length===0&&<p className="text-center text-gold/70 p-8">Nenhuma venda registrada.</p>}
  {s.map(v=><div key={v.id} className="card p-3 flex justify-between"><div><p className="font-semibold">{v.customers?.name||'Venda balcão'}</p>
   <p className="text-xs text-gold">{new Date(v.created_at).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})} · {v.payment}</p></div><p className="font-bold">{brl(v.total)}</p></div>)}</div>}
function FinanceScreen({rev}:{rev:number}){const [f,setF]=useState<any[]>([])
 useEffect(()=>{supabase.rpc('daily_flow',{p_days:14}).then(r=>setF((r.data||[]).map((x:any)=>({d:x.day.slice(8)+'/'+x.day.slice(5,7),Entradas:+x.revenue,Saídas:+x.outflow}))))},[rev])
 return <div className="card p-4"><p className="font-display text-xl gold-text mb-2">Fluxo de caixa · 14 dias</p>
  <div style={{width:'100%',height:220}}><ResponsiveContainer><AreaChart data={f}><XAxis dataKey="d" tick={{fill:'#c9a24b',fontSize:10}} interval={2} axisLine={false} tickLine={false}/>
   <Tooltip contentStyle={{background:'#1c1c1f',border:'1px solid #c9a24b55',borderRadius:12}} formatter={(v:number)=>brl(v)}/>
   <Area dataKey="Entradas" stroke="#c9a24b" fill="#c9a24b44"/><Area dataKey="Saídas" stroke="#8b8b93" fill="#8b8b9333"/></AreaChart></ResponsiveContainer></div></div>}

/* ---------- App ---------- */
export default function App(){
 const [s,setS]=useState<Session|null|undefined>(undefined),[tab,setTab]=useState<Tab>('home'),[sheet,setSheet]=useState<string|null>(null),[rev,setRev]=useState(0),[on,setOn]=useState(navigator.onLine)
 useEffect(()=>{supabase.auth.getSession().then(r=>setS(r.data.session));const {data}=supabase.auth.onAuthStateChange((_,x)=>setS(x))
  const u=()=>setOn(true),d=()=>setOn(false);addEventListener('online',u);addEventListener('offline',d);return()=>{data.subscription.unsubscribe();removeEventListener('online',u);removeEventListener('offline',d)}},[])
 const done=useCallback(()=>{setSheet(null);setRev(r=>r+1)},[])
 if(s===undefined)return null
 if(!s)return <Auth/>
 const titles:Record<string,string>={sale:'Registrar venda',product:'Cadastrar produto',purchase:'Registrar compra',expense:'Registrar despesa'}
 return <div className="min-h-dvh max-w-lg mx-auto pt-[env(safe-area-inset-top)]">
  {!on&&<div className="bg-red-900/70 text-sm p-2 flex gap-2 justify-center"><WifiOff size={16}/>Sem conexão. Registros financeiros exigem internet.</div>}
  <header className="px-5 pt-5 pb-3"><p className="font-display text-3xl gold-text">EV PARFUMS</p><p className="text-[11px] tracking-[.3em] text-gold">BUSINESS</p></header>
  <main className="px-4 pb pt-2"><AnimatePresence mode="wait"><motion.div key={tab} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.18}}>
   {tab==='home'&&<HomeScreen rev={rev} act={setSheet}/>}
   {tab==='products'&&<><ProductsScreen rev={rev}/><button className="btn mt-4" onClick={()=>setSheet('product')}>Cadastrar produto</button><button className="btn mt-2 !bg-none !bg-graphite2 !text-champagne" onClick={()=>setSheet('purchase')}>Registrar compra</button></>}
   {tab==='sales'&&<><button className="btn mb-3" onClick={()=>setSheet('sale')}>Nova venda</button><SalesScreen rev={rev}/></>}
   {tab==='finance'&&<><FinanceScreen rev={rev}/><button className="btn mt-4" onClick={()=>setSheet('expense')}>Registrar despesa</button></>}
   {tab==='profile'&&<div className="card p-5"><p className="text-xs text-gold">Conta</p><p className="mb-4 break-all">{s.user.email}</p><button className="btn" onClick={()=>supabase.auth.signOut()}>Sair</button></div>}
  </motion.div></AnimatePresence></main>
  <nav className="fixed bottom-0 inset-x-0 z-40 bg-ink/95 backdrop-blur border-t border-gold/25 pb-[env(safe-area-inset-bottom)]"><div className="max-w-lg mx-auto grid grid-cols-5">
   {TABS.map(({k,l,i:I})=><button key={k} onClick={()=>setTab(k)} aria-current={tab===k} className={`min-h-16 flex flex-col items-center justify-center gap-1 text-[11px] ${tab===k?'text-gold font-bold':'text-champagne/60'}`}><I size={22}/>{l}</button>)}</div></nav>
  <Sheet open={!!sheet} title={sheet?titles[sheet]:''} onClose={()=>setSheet(null)}>
   {sheet==='sale'&&<SaleForm rev={rev} done={done}/>}{sheet==='product'&&<ProductForm done={done}/>}{sheet==='purchase'&&<PurchaseForm rev={rev} done={done}/>}{sheet==='expense'&&<ExpenseForm done={done}/>}</Sheet></div>}
