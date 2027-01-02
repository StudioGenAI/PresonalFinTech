import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import type { PortfolioData, TransactionType } from "./types";
import { addAssetAccount, addHolding, addTransaction, demoData, loadPortfolio } from "./lib/repository";
import { refreshMarketPrices } from "./lib/market-data";
import { shouldClearPortfolio } from "./lib/auth-state";
import { localDate } from "./lib/ui-helpers";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { AuthScreen } from "./components/AuthScreen";
import { Sidebar } from "./components/Sidebar";
import { Overview } from "./components/Overview";
import { Holdings } from "./components/Holdings";
import { Transactions } from "./components/Transactions";
import { Accounts } from "./components/Accounts";
import { RecordModal, type ModalKind, type RecordFormState } from "./components/RecordModal";

const emptyData: PortfolioData = { holdings: [], transactions: [], accounts: [] };
const blankForm = (): RecordFormState => ({name:"",symbol:"",assetClass:"Equity",quantity:"",cost:"",price:"",value:"",type:"Buy",amount:"",date:localDate(),description:""});

export default function App() {
  const [session,setSession] = useState<Session|null>(null);
  const [ready,setReady] = useState(!isSupabaseConfigured);
  const [data,setData] = useState<PortfolioData>(isSupabaseConfigured ? emptyData : demoData);
  const [active,setActive] = useState("Overview");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [modal,setModal] = useState<ModalKind>(null);
  const [form,setForm] = useState<RecordFormState>(blankForm);
  const [query,setQuery] = useState("");
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [loading,setLoading] = useState(isSupabaseConfigured);
  const [saving,setSaving] = useState(false);
  const [priceRefreshing,setPriceRefreshing] = useState(false);
  const [authBusy,setAuthBusy] = useState(false);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [authMode,setAuthMode] = useState<"signin"|"signup">("signin");

  useEffect(() => {
    if (!supabase) return;
    let live = true;
    let initialSessionResolved = false;
    let authStateObserved = false;
    let previousUserId: string | null = null;
    const { data: listener } = supabase.auth.onAuthStateChange((_event,next) => {
      if (!live) return;
      authStateObserved = true;
      const nextUserId = next?.user.id ?? null;
      if (shouldClearPortfolio(previousUserId, nextUserId)) setData(emptyData);
      previousUserId = nextUserId;
      setError("");
      setNotice("");
      setSession(next);
      if (initialSessionResolved) setReady(true);
    });
    supabase.auth.getSession().then(({data:result,error:sessionError}) => {
      if (!live) return;
      if (sessionError) setError(sessionError.message);
      initialSessionResolved = true;
      if (!authStateObserved) previousUserId = result.session?.user.id ?? null;
      setSession(result.session);
      setReady(true);
    }).catch(e => {
      if (live) { setError(e instanceof Error ? e.message : "Could not restore your session."); setReady(true); }
    });
    return () => { live = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (isSupabaseConfigured && !session) {
      setData(emptyData);
      setLoading(false);
      return;
    }
    let live = true;
    setLoading(true);
    setError("");
    loadPortfolio(session?.user.id).then(result => {
      if (live) setData(result);
    }).catch(e => {
      if (live) { setData(emptyData); setError(e instanceof Error ? e.message : "Could not load your portfolio."); }
    }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [ready,session?.user.id]);

  const filtered = useMemo(() => data.holdings.filter(h => (h.symbol+" "+h.name+" "+h.assetClass).toLowerCase().includes(query.toLowerCase())), [data.holdings,query]);
  function openModal(kind: Exclude<ModalKind,null>) {
    setForm({...blankForm(),assetClass:kind==="cash"?"Bank":"Equity"});
    setError("");
    setModal(kind);
  }
  async function authenticate(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setError(""); setNotice("");
    try {
      const result = authMode === "signin"
        ? await supabase.auth.signInWithPassword({email,password})
        : await supabase.auth.signUp({email,password});
      if (result.error) setError(result.error.message);
      else if (authMode === "signup") { setNotice("Check your email to confirm your account."); setPassword(""); }
    } catch(e) { setError(e instanceof Error ? e.message : "Authentication failed."); }
    finally { setAuthBusy(false); }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      setError("Preview mode is read-only. Connect Supabase and sign in to save records.");
      return;
    }
    if (!session?.user.id || !modal) {
      setError("Sign in to save records.");
      return;
    }
    setSaving(true); setError("");
    try {
      if (modal === "holding") {
        const quantity=Number(form.quantity), cost=Number(form.cost), price=Number(form.price);
        if (!form.name.trim() || !form.symbol.trim() || ![quantity,cost,price].every(n=>Number.isFinite(n)&&n>0)) throw new Error("Enter a name, ticker, quantity, cost and price greater than zero.");
        await addHolding(session.user.id,{name:form.name.trim(),symbol:form.symbol.trim(),assetClass:form.assetClass,quantity,averageCost:cost,currentPrice:price,currency:"INR"});
      } else if (modal === "cash") {
        const value=Number(form.value);
        if (!form.name.trim() || !Number.isFinite(value) || value<=0) throw new Error("Enter an account name and positive value.");
        await addAssetAccount(session.user.id,{name:form.name.trim(),assetClass:form.assetClass,value,currency:"INR"});
      } else {
        const amount=Number(form.amount);
        if (!form.description.trim() || !Number.isFinite(amount) || amount<=0) throw new Error("Enter a description and positive amount.");
        await addTransaction(session.user.id,{date:form.date,type:form.type as TransactionType,symbol:form.symbol||undefined,description:form.description.trim(),amount});
      }
      setData(await loadPortfolio(session.user.id));
      setModal(null); setForm(blankForm()); setNotice("Record saved.");
    } catch(e) { setError(e instanceof Error ? e.message : "Could not save record."); }
    finally { setSaving(false); }
  }
  async function refresh() {
    if (!session) return;
    setLoading(true); setError("");
    try { setData(await loadPortfolio(session.user.id)); }
    catch(e) { setError(e instanceof Error ? e.message : "Could not refresh portfolio."); }
    finally { setLoading(false); }
  }
  async function refreshPrices() {
    if (!session) return;
    setPriceRefreshing(true); setError(""); setNotice("");
    try {
      const result=await refreshMarketPrices();
      setData(await loadPortfolio(session.user.id));
      setNotice(`Market prices updated for ${result.updated} holdings; ${result.skipped} skipped.`);
    } catch(e) { setError(e instanceof Error ? e.message : "Could not refresh market prices."); }
    finally { setPriceRefreshing(false); }
  }
  function exportCsv() {
    const rows=[["Symbol","Name","Asset class","Quantity","Average cost","Current price","Market value","Gain/Loss","Price source","Price updated at"],...data.holdings.map(h=>[h.symbol,h.name,h.assetClass,h.quantity,h.averageCost,h.currentPrice,h.quantity*h.currentPrice,h.quantity*(h.currentPrice-h.averageCost),h.priceSource||"manual",h.priceUpdatedAt||""])];
    const csv=rows.map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const anchor=document.createElement("a"); anchor.href=url; anchor.download="atlas-holdings.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  if (!ready) return <main className="loading-screen">Loading…</main>;
  if (isSupabaseConfigured && !session) return <AuthScreen mode={authMode} email={email} password={password} busy={authBusy} error={error} notice={notice} onEmailChange={setEmail} onPasswordChange={setPassword} onModeChange={()=>{setAuthMode(authMode==="signin"?"signup":"signin");setError("");setNotice("");}} onSubmit={authenticate}/>;

  return <div className="app-shell">
    <Sidebar active={active} email={session?.user.email||"Preview mode"} mobileOpen={mobileOpen} transactionCount={data.transactions.length} onNavigate={page=>{setActive(page);setMobileOpen(false);}} onSignOut={()=>{void supabase?.auth.signOut();}} onClose={()=>setMobileOpen(false)}/>
    <main className="main-area"><header className="topbar"><button className="icon-btn mobile-menu" aria-label="Open navigation" onClick={()=>setMobileOpen(true)}>☰</button><span>{active}</span><span className="topbar-email">{session?.user.email||"Preview data"}</span></header>
      <section className="content">
        {(error||notice)&&<div className={`message ${error?"message-error":""}`} role={error?"alert":"status"}><span>{error||notice}</span>{error&&<button className="text-button" onClick={refresh}>Retry</button>}<button className="icon-btn" aria-label="Dismiss message" onClick={()=>{setError("");setNotice("");}}>×</button></div>}
        {loading ? <div className="panel loading-panel">Loading portfolio…</div> : <>
          {active==="Overview"&&<Overview data={data} onAdd={openModal}/>}
          {active==="Investments"&&<Holdings holdings={filtered} query={query} onQuery={setQuery} onRefresh={refreshPrices} refreshing={priceRefreshing} onExport={exportCsv} onAdd={()=>openModal("holding")} canRefresh={Boolean(session)}/>}
          {active==="Transactions"&&<Transactions data={data} onAdd={()=>openModal("transaction")}/>}
          {active==="Accounts"&&<Accounts data={data} onAdd={()=>openModal("cash")}/>}
        </>}
        {!isSupabaseConfigured&&<p className="preview-note">Preview mode · Sample values only. Connect Supabase to save private records.</p>}
      </section>
    </main>
    {modal&&<RecordModal kind={modal} form={form} onChange={setForm} onSubmit={save} onClose={()=>setModal(null)} error={error} busy={saving}/>}
  </div>;
}
