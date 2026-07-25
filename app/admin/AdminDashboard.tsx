"use client";
import { useEffect, useMemo, useState } from "react";

type Candidate = Record<string, string | number | null>;
type PodcastPreview = { id:string; title:string; author:string; description:string; url:string; image:{url:string;width?:number;height?:number;format?:string} };
type ViewMode = "list" | "grid" | "gallery";

const views: Array<{id:ViewMode;label:string;hint:string}> = [
  {id:"list",label:"List",hint:"列表视图"},
  {id:"grid",label:"Grid",hint:"网格视图"},
  {id:"gallery",label:"Gallery",hint:"画廊视图"},
];

export default function AdminDashboard(){
  const [data,setData]=useState<{candidates:Candidate[];runs:Candidate[]}>({candidates:[],runs:[]});
  const [podcastUrl,setPodcastUrl]=useState("");
  const [preview,setPreview]=useState<PodcastPreview|null>(null);
  const [message,setMessage]=useState("");
  const [savingId,setSavingId]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [view,setView]=useState<ViewMode>(()=>{if(typeof window!=="undefined"){const saved=window.localStorage.getItem("cover-desk-view") as ViewMode|null;if(saved&&views.some(item=>item.id===saved))return saved;}return "list";});
  const [statusFilter,setStatusFilter]=useState<"all"|"published"|"withdrawn">("all");

  const refresh=()=>fetch("/api/admin/candidates").then(r=>r.json()).then(setData).catch(()=>setMessage("后台数据暂时无法读取。"));
  useEffect(refresh,[]);
  const changeView=(next:ViewMode)=>{setView(next);window.localStorage.setItem("cover-desk-view",next);};

  const counts=useMemo(()=>({published:data.candidates.filter(row=>Boolean(row.is_published)).length,withdrawn:data.candidates.filter(row=>!Boolean(row.is_published)).length}),[data.candidates]);
  const visibleCandidates=useMemo(()=>data.candidates.filter(row=>statusFilter==="all"||(statusFilter==="published"?Boolean(row.is_published):!Boolean(row.is_published))),[data.candidates,statusFilter]);

  const readPodcast=async(e:React.FormEvent)=>{
    e.preventDefault();setBusy(true);setMessage("正在读取节目封面…");setPreview(null);
    const r=await fetch("/api/admin/podcasts",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"preview",url:podcastUrl})});
    const json=await r.json();setBusy(false);
    if(!r.ok){const reason=String(json.error??"");setMessage(reason.includes("ACCESS_STOP")?"小宇宙暂时限制了读取请求，请稍后再试。":"无法读取该节目，请确认链接后重试。");return;}
    setPreview(json.podcast);setMessage("已读取。确认信息后即可发布。");
  };

  const createPodcast=async(e:React.FormEvent<HTMLFormElement>)=>{
    e.preventDefault();if(!preview)return;setBusy(true);setMessage("正在创建精选…");
    const fd=new FormData(e.currentTarget);
    const payload={action:"create",url:podcastUrl,title:fd.get("title"),author:fd.get("author"),category:fd.get("category"),issue:fd.get("issue"),designNote:fd.get("designNote"),accent:fd.get("accent"),sortOrder:Number(fd.get("sortOrder")),isPublished:fd.get("isPublished")==="on"};
    const r=await fetch("/api/admin/podcasts",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});setBusy(false);
    if(!r.ok){setMessage("创建失败，请检查填写内容后重试。");return;}
    setMessage(payload.isPublished?"精选已发布到首页。":"精选已保存为已撤下。");setPreview(null);setPodcastUrl("");refresh();
  };

  const save=async(row:Candidate,published?:boolean)=>{
    const id=String(row.id);const form=document.querySelector<HTMLFormElement>(`form[data-id="${id}"]`);if(!form)return;
    const fd=new FormData(form);setSavingId(id);setMessage("正在保存精选…");
    const payload={issue:fd.get("issue"),category:fd.get("category"),designNote:fd.get("designNote"),accent:fd.get("accent"),sortOrder:Number(fd.get("sortOrder")),...(published===undefined?{}:{isPublished:published})};
    const r=await fetch(`/api/admin/curations/${id}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
    setSavingId(null);setMessage(r.ok?(published===undefined?"精选内容已保存。":published?"精选已发布。":"精选已撤下。"):"保存失败，请检查填写内容后重试。");if(r.ok)refresh();
  };

  const remove=async(row:Candidate)=>{
    const id=String(row.id);const title=String(row.title);
    if(!window.confirm(`确定永久删除「${title}」吗？\n\n封面、精选信息和首页展示都会被删除，此操作无法撤销。`))return;
    setSavingId(id);setMessage(`正在删除「${title}」…`);
    const r=await fetch(`/api/admin/curations/${id}`,{method:"DELETE"});setSavingId(null);
    setMessage(r.ok?`已删除「${title}」。`:"删除失败，请稍后重试。");if(r.ok)refresh();
  };

  return <main className="admin-shell">
    <header className="admin-header"><div><p className="eyebrow">PRIVATE DESK</p><h1>封面收录台</h1></div><a href="/signout-with-chatgpt?return_to=%2F">退出</a></header>

    <section className="admin-create">
      <div className="admin-create-heading"><div><p className="eyebrow">QUICK PUBLISH</p><h2>新建精选播客封面</h2></div><p>粘贴节目主页，读取封面后直接发布。<br/>不需要等待自动采集。</p></div>
      <form className="url-reader" onSubmit={readPodcast}><input type="url" value={podcastUrl} onChange={e=>setPodcastUrl(e.target.value)} required placeholder="https://www.xiaoyuzhoufm.com/podcast/…" aria-label="小宇宙节目主页链接"/><button disabled={busy}>{busy?"读取中…":"读取节目"}</button></form>
      <p className="admin-message" aria-live="polite">{message}</p>
      {preview&&<form className="create-editor" onSubmit={createPodcast}>
        <div className="create-cover"><img src={preview.image.url} alt={`${preview.title}节目封面`}/><span>{preview.image.width&&preview.image.height?`${preview.image.width} × ${preview.image.height}`:"原始封面"}</span></div>
        <div className="create-fields"><label>节目名称<input name="title" defaultValue={preview.title} required/></label><label>主理人<input name="author" defaultValue={preview.author}/></label>
          <div className="create-field-row"><label>展示编号<input name="issue" defaultValue={`NO. ${String(data.candidates.length+1).padStart(3,"0")}`} placeholder="NO. 013"/></label><label>排序<input name="sortOrder" type="number" defaultValue={data.candidates.length+1} min="1"/></label><label>分类<select name="category" defaultValue="生活"><option>文化</option><option>生活</option><option>社会</option><option>叙事</option></select></label><label className="accent-field">强调色<input name="accent" type="color" defaultValue="#b74735"/></label></div>
          <label>入选设计说明<textarea name="designNote" rows={3} placeholder="这张封面为什么值得被收藏？" required/></label><div className="create-actions"><label className="publish-check"><input name="isPublished" type="checkbox" defaultChecked/> 创建后立即发布</label><button disabled={busy}>{busy?"正在保存…":"创建精选"}</button></div>
        </div>
      </form>}
    </section>

    <section className="collection-desk">
      <div className="admin-section-title"><div><h2>已有精选</h2><div className="status-filters" aria-label="按发布状态筛选"><button className={statusFilter==="all"?"active":""} onClick={()=>setStatusFilter("all")}>全部 {data.candidates.length}</button><button className={statusFilter==="published"?"active published":"published"} onClick={()=>setStatusFilter("published")}>已发布 {counts.published}</button><button className={statusFilter==="withdrawn"?"active withdrawn":"withdrawn"} onClick={()=>setStatusFilter("withdrawn")}>已撤下 {counts.withdrawn}</button></div></div>
        <div className="view-switcher" aria-label="切换精选视图">{views.map(item=><button key={item.id} className={view===item.id?"active":""} onClick={()=>changeView(item.id)} aria-pressed={view===item.id}><b>{item.label}</b><span>{item.hint}</span></button>)}</div>
      </div>
      <div className={`candidate-collection view-${view}`}>{visibleCandidates.map(row=>{const id=String(row.id);const saving=savingId===id;const published=Boolean(row.is_published);return <form className="candidate-card" data-id={id} key={id} onSubmit={e=>{e.preventDefault();save(row);}} style={{"--card-accent":String(row.accent??"#b74735")} as React.CSSProperties}>
        <div className="candidate-cover"><img src={String(row.image_url||"")} alt={`${String(row.title)}节目封面`} onError={e=>{e.currentTarget.style.visibility="hidden"}}/><span className={`status-badge ${published?"published":"withdrawn"}`}>{published?"已发布":"已撤下"}</span></div>
        <div className="candidate-main"><div className="candidate-heading"><div><b>{String(row.title)}</b><span>{String(row.author)}</span></div><span className="candidate-issue">{String(row.issue??"未编号")}</span></div><label className="candidate-note"><span>设计说明</span><textarea name="designNote" defaultValue={String(row.design_note??"")} placeholder="这张封面为什么值得收藏？" rows={view==="list"?1:3}/></label></div>
        <div className="candidate-fields"><label><span>编号</span><input name="issue" defaultValue={String(row.issue??"")} placeholder="NO. 013"/></label><label><span>分类</span><select name="category" defaultValue={String(row.curation_category??row.category??"生活")}><option>文化</option><option>生活</option><option>社会</option><option>叙事</option></select></label><label className="color-control"><span>强调色</span><input name="accent" type="color" defaultValue={String(row.accent??"#b74735")}/></label><label><span>排序</span><input name="sortOrder" type="number" defaultValue={Number(row.sort_order??9999)} min="1"/></label></div>
        <div className="candidate-actions"><button type="submit" disabled={saving}>保存</button><button type="button" className={published?"withdraw-action":"publish-action"} disabled={saving} onClick={()=>save(row,!published)}>{published?"撤下":"发布"}</button><button type="button" className="delete-action" disabled={saving} onClick={()=>remove(row)}>删除</button></div>
      </form>})}</div>
      {!visibleCandidates.length&&<div className="admin-empty"><b>这个状态下还没有封面</b><span>切换筛选条件继续查看。</span></div>}
    </section>
    <details className="crawl-details"><summary>自动采集记录（辅助功能）</summary><div className="run-list">{data.runs.map(run=><div key={String(run.id)}><b>{String(run.status)}</b><span>{String(run.started_at)}</span><span>请求 {String(run.request_count)} · 新增 {String(run.added_count)} · 失败 {String(run.failed_count)}</span><small>{String(run.error_summary??"")}</small></div>)}</div></details>
  </main>;
}
