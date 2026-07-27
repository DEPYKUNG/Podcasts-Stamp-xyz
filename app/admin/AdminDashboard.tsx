"use client";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES } from "../../lib/types";

type Candidate = Record<string, string | number | null>;
type ViewMode = "list" | "grid" | "gallery";

const views: Array<{id:ViewMode;label:string;hint:string}> = [
  {id:"list",label:"List",hint:"列表视图"},
  {id:"grid",label:"Grid",hint:"网格视图"},
  {id:"gallery",label:"Gallery",hint:"画廊视图"},
];

export default function AdminDashboard({viaCookie=false}:{viaCookie?:boolean}){
  const [data,setData]=useState<{candidates:Candidate[]}>({candidates:[]});
  const [featuredIds,setFeaturedIds]=useState<string[]>([]);
  const [featuredSaving,setFeaturedSaving]=useState(false);
  const [podcastUrl,setPodcastUrl]=useState("");
  const [imageUrl,setImageUrl]=useState("");
  const [imagePreviewFailed,setImagePreviewFailed]=useState(false);
  const [message,setMessage]=useState("");
  const [savingId,setSavingId]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [view,setView]=useState<ViewMode>(()=>{if(typeof window!=="undefined"){const saved=window.localStorage.getItem("cover-desk-view") as ViewMode|null;if(saved&&views.some(item=>item.id===saved))return saved;}return "list";});
  const [statusFilter,setStatusFilter]=useState<"all"|"published"|"withdrawn">("all");

  const refresh=()=>fetch("/api/admin/candidates").then(r=>r.json()).then((next:{candidates?:Candidate[]})=>{const candidates=next.candidates??[];setData({candidates});setFeaturedIds(candidates.filter(row=>Number(row.featured_slot)>0).sort((a,b)=>Number(a.featured_slot)-Number(b.featured_slot)).map(row=>String(row.id)));}).catch(()=>setMessage("后台数据暂时无法读取。"));
  useEffect(refresh,[]);
  const changeView=(next:ViewMode)=>{setView(next);window.localStorage.setItem("cover-desk-view",next);};

  const counts=useMemo(()=>({published:data.candidates.filter(row=>Boolean(row.is_published)).length,withdrawn:data.candidates.filter(row=>!Boolean(row.is_published)).length}),[data.candidates]);
  const visibleCandidates=useMemo(()=>data.candidates.filter(row=>statusFilter==="all"||(statusFilter==="published"?Boolean(row.is_published):!Boolean(row.is_published))),[data.candidates,statusFilter]);
  const publishedCandidates=useMemo(()=>data.candidates.filter(row=>Boolean(row.is_published)).sort((a,b)=>String(a.title).localeCompare(String(b.title),"zh-Hans")),[data.candidates]);

  const changeFeatured=(slot:number,id:string)=>{setFeaturedIds(current=>{const next=[...current];const duplicate=next.indexOf(id);if(duplicate>=0&&duplicate!==slot)[next[slot],next[duplicate]]=[next[duplicate],next[slot]];else next[slot]=id;return next;});};
  const saveFeatured=async()=>{if(featuredIds.length!==4||new Set(featuredIds).size!==4)return;setFeaturedSaving(true);setMessage("正在更新本期精选…");const r=await fetch("/api/admin/featured",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({ids:featuredIds})});setFeaturedSaving(false);setMessage(r.ok?"本期精选已更新。":"更新失败，请确认四个版位都选择了已发布节目。");if(r.ok)refresh();};

  const createPodcast=async(e:React.FormEvent<HTMLFormElement>)=>{
    e.preventDefault();setBusy(true);setMessage("正在验证封面并创建精选…");
    const fd=new FormData(e.currentTarget);
    const payload={action:"create-manual",url:podcastUrl,imageUrl,title:fd.get("title"),author:fd.get("author"),description:fd.get("description"),category:fd.get("category"),designNote:fd.get("designNote"),accent:fd.get("accent"),isPublished:fd.get("isPublished")==="on"};
    const r=await fetch("/api/admin/podcasts",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});const json=await r.json();setBusy(false);
    if(!r.ok){const reasons:Record<string,string>={invalid_podcast_url:"节目链接无效，请粘贴含 24 位 ID 的小宇宙节目主页链接。",invalid_url:"封面图片链接为空、过长或格式无效。",https_required:"封面图片必须使用 HTTPS 链接。",host_not_allowed:"封面图片域名不在允许列表中。",image_unreachable:"封面图片无法访问，请确认链接仍然有效。",redirect_not_allowed:"封面图片重定向到了不允许的域名。",not_an_image:"该链接返回的不是图片，请更换封面链接。",invalid_title:"请填写有效的节目名称。",invalid_author:"请填写有效的主理人。"};setMessage(reasons[String(json.error)]??"创建失败，请检查填写内容后重试。");return;}
    setMessage(payload.isPublished?"精选已发布到首页。":"精选已保存为已撤下。");setPodcastUrl("");setImageUrl("");setImagePreviewFailed(false);refresh();
  };

  const save=async(row:Candidate,published?:boolean)=>{
    const id=String(row.id);const form=document.querySelector<HTMLFormElement>(`form[data-id="${id}"]`);if(!form)return;
    const fd=new FormData(form);setSavingId(id);setMessage("正在保存精选…");
    const payload={category:fd.get("category"),designNote:fd.get("designNote"),accent:fd.get("accent"),...(published===undefined?{}:{isPublished:published})};
    const r=await fetch(`/api/admin/curations/${id}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
    const json=await r.json().catch(()=>({}));setSavingId(null);setMessage(r.ok?(published===undefined?"精选内容已保存。":published?"精选已发布。":"精选已撤下。"):json.error==="featured_cover"?"请先从「本期精选」中替换这张封面，再撤下。":"保存失败，请检查填写内容后重试。");if(r.ok)refresh();
  };

  const remove=async(row:Candidate)=>{
    const id=String(row.id);const title=String(row.title);
    if(!window.confirm(`确定永久删除「${title}」吗？\n\n封面、精选信息和首页展示都会被删除，此操作无法撤销。`))return;
    setSavingId(id);setMessage(`正在删除「${title}」…`);
    const r=await fetch(`/api/admin/curations/${id}`,{method:"DELETE"});const json=await r.json().catch(()=>({}));setSavingId(null);
    setMessage(r.ok?`已删除「${title}」。`:json.error==="featured_cover"?"请先从「本期精选」中替换这张封面，再删除。":"删除失败，请稍后重试。");if(r.ok)refresh();
  };

  return <main className="admin-shell">
    <header className="admin-header"><div><p className="eyebrow">PRIVATE DESK</p><h1>封面收录台</h1></div><a href="/admin/logout">{viaCookie?"退出（密钥登录）":"退出"}</a></header>

    <section className="admin-create">
      <div className="admin-create-heading"><div><p className="eyebrow">MANUAL ENTRY</p><h2>新建精选播客封面</h2></div><p>人工填写节目资料与封面链接。<br/>本站不会访问或抓取小宇宙节目页。</p></div>
      <form className="create-editor manual-create-editor" onSubmit={createPodcast}>
        <div className="create-cover"><div className="cover-preview">{imageUrl&&!imagePreviewFailed?<img src={imageUrl} alt="待创建的节目封面预览" onLoad={()=>setImagePreviewFailed(false)} onError={()=>setImagePreviewFailed(true)}/>:<div className="cover-placeholder"><b>{imagePreviewFailed?"封面预览失败":"封面预览"}</b><span>{imagePreviewFailed?"请检查图片链接":"填入链接后显示"}</span></div>}</div><span>封面链接会在创建时由服务端验证</span></div>
        <div className="create-fields"><label>小宇宙节目主页链接<input type="url" value={podcastUrl} onChange={e=>setPodcastUrl(e.target.value)} required placeholder="https://www.xiaoyuzhoufm.com/podcast/…"/><small>仅用于提取节目 ID、跳转与归档关联，不会请求该页面。</small></label><label>封面图片链接<input type="url" value={imageUrl} onChange={e=>{setImageUrl(e.target.value);setImagePreviewFailed(false)}} required placeholder="https://bts-image.xyzcdn.net/….jpg"/><small>支持 image.xyzcdn.net、static.xiaoyuzhoufm.com 和 bts-image.xyzcdn.net。</small></label><label>节目名称<input name="title" required maxLength={160}/></label><label>主理人<input name="author" required maxLength={160}/></label><label>节目简介<textarea name="description" rows={3} maxLength={4000} placeholder="人工填写节目简介"/></label>
          <div className="create-field-row"><label>设计语言<select name="category" defaultValue={CATEGORIES[0]}>{CATEGORIES.map(item=><option key={item}>{item}</option>)}</select></label><label className="accent-field">强调色<input name="accent" type="color" defaultValue="#b74735"/></label></div>
          <label>入选设计说明<textarea name="designNote" rows={3} placeholder="这张封面为什么值得被收藏？" required/></label><div className="create-actions"><label className="publish-check"><input name="isPublished" type="checkbox" defaultChecked/> 创建后立即发布</label><button disabled={busy}>{busy?"正在保存…":"创建精选"}</button></div>
        </div>
      </form>
      <p className="admin-message" aria-live="polite">{message}</p>
    </section>

    <section className="featured-desk">
      <div className="admin-section-title"><div><p className="eyebrow">FEATURED FOUR</p><h2>本期精选</h2></div><p>四个版位对应首页从左到右的展示顺序。<br/>选择重复节目时会自动交换位置。</p></div>
      <div className="featured-slots">{[0,1,2,3].map(slot=>{const selected=publishedCandidates.find(row=>String(row.id)===featuredIds[slot]);return <label className="featured-slot" key={slot}><span className="featured-slot-number">{String(slot+1).padStart(2,"0")}</span>{selected?<img src={String(selected.image_url??"")} alt=""/>:<div className="featured-slot-empty">待选择</div>}<select value={featuredIds[slot]??""} onChange={event=>changeFeatured(slot,event.target.value)} aria-label={`本期精选第 ${slot+1} 位`}><option value="" disabled>选择已发布节目</option>{publishedCandidates.map(row=><option key={String(row.id)} value={String(row.id)}>{String(row.title)}</option>)}</select></label>})}</div>
      <div className="featured-actions"><span>首页固定展示 4 枚，不随全册排序变化。</span><button onClick={saveFeatured} disabled={featuredSaving||featuredIds.length!==4||new Set(featuredIds).size!==4}>{featuredSaving?"正在保存…":"保存本期精选"}</button></div>
    </section>

    <section className="collection-desk">
      <div className="admin-section-title"><div><h2>已有精选</h2><div className="status-filters" aria-label="按发布状态筛选"><button className={statusFilter==="all"?"active":""} onClick={()=>setStatusFilter("all")}>全部 {data.candidates.length}</button><button className={statusFilter==="published"?"active published":"published"} onClick={()=>setStatusFilter("published")}>已发布 {counts.published}</button><button className={statusFilter==="withdrawn"?"active withdrawn":"withdrawn"} onClick={()=>setStatusFilter("withdrawn")}>已撤下 {counts.withdrawn}</button></div></div>
        <div className="view-switcher" aria-label="切换精选视图">{views.map(item=><button key={item.id} className={view===item.id?"active":""} onClick={()=>changeView(item.id)} aria-pressed={view===item.id}><b>{item.label}</b><span>{item.hint}</span></button>)}</div>
      </div>
      <div className={`candidate-collection view-${view}`}>{visibleCandidates.map(row=>{const id=String(row.id);const saving=savingId===id;const published=Boolean(row.is_published);return <form className="candidate-card" data-id={id} key={id} onSubmit={e=>{e.preventDefault();save(row);}} style={{"--card-accent":String(row.accent??"#b74735")} as React.CSSProperties}>
        <div className="candidate-cover"><img src={String(row.image_url||"")} alt={`${String(row.title)}节目封面`} onError={e=>{e.currentTarget.style.visibility="hidden"}}/><span className={`status-badge ${published?"published":"withdrawn"}`}>{published?"已发布":"已撤下"}</span></div>
        <div className="candidate-main"><div className="candidate-heading"><div><b>{String(row.title)}</b><span>{String(row.author)}</span></div></div><label className="candidate-note"><span>设计说明</span><textarea name="designNote" defaultValue={String(row.design_note??"")} placeholder="这张封面为什么值得收藏？" rows={view==="list"?1:3}/></label></div>
        <div className="candidate-fields"><label><span>设计语言</span><select name="category" defaultValue={String(row.curation_category??row.category??CATEGORIES[0])}>{CATEGORIES.map(item=><option key={item}>{item}</option>)}</select></label><label className="color-control"><span>强调色</span><input name="accent" type="color" defaultValue={String(row.accent??"#b74735")}/></label></div>
        <div className="candidate-actions"><button type="submit" disabled={saving}>保存</button><button type="button" className={published?"withdraw-action":"publish-action"} disabled={saving} onClick={()=>save(row,!published)}>{published?"撤下":"发布"}</button><button type="button" className="delete-action" disabled={saving} onClick={()=>remove(row)}>删除</button></div>
      </form>})}</div>
      {!visibleCandidates.length&&<div className="admin-empty"><b>这个状态下还没有封面</b><span>切换筛选条件继续查看。</span></div>}
    </section>
  </main>;
}
