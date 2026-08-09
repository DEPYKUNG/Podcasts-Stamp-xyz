"use client";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES } from "../../lib/types";
import type { Volume } from "../../lib/types";

type Candidate = Record<string, string | number | null>;
type ViewMode = "list" | "grid" | "gallery";

const views: Array<{id:ViewMode;label:string;hint:string}> = [
  {id:"list",label:"List",hint:"列表视图"},
  {id:"grid",label:"Grid",hint:"网格视图"},
  {id:"gallery",label:"Gallery",hint:"画廊视图"},
];

export default function AdminDashboard({viaCookie=false}:{viaCookie?:boolean}){
  const [data,setData]=useState<{candidates:Candidate[]}>({candidates:[]});
  const [podcastUrl,setPodcastUrl]=useState("");
  const [imageUrl,setImageUrl]=useState("");
  const [imagePreviewFailed,setImagePreviewFailed]=useState(false);
  const [message,setMessage]=useState("");
  const [savingId,setSavingId]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [view,setView]=useState<ViewMode>(()=>{if(typeof window!=="undefined"){const saved=window.localStorage.getItem("cover-desk-view") as ViewMode|null;if(saved&&views.some(item=>item.id===saved))return saved;}return "list";});
  const [statusFilter,setStatusFilter]=useState<"all"|"published"|"withdrawn">("all");
  const [desk,setDesk]=useState<"covers"|"volumes">("covers");

  const refresh=()=>fetch("/api/admin/candidates").then(r=>r.json()).then((next:{candidates?:Candidate[]})=>{const candidates=next.candidates??[];setData({candidates});}).catch(()=>setMessage("后台数据暂时无法读取。"));
  useEffect(refresh,[]);
  const changeView=(next:ViewMode)=>{setView(next);window.localStorage.setItem("cover-desk-view",next);};

  const counts=useMemo(()=>({published:data.candidates.filter(row=>Boolean(row.is_published)).length,withdrawn:data.candidates.filter(row=>!Boolean(row.is_published)).length}),[data.candidates]);
  const visibleCandidates=useMemo(()=>data.candidates.filter(row=>statusFilter==="all"||(statusFilter==="published"?Boolean(row.is_published):!Boolean(row.is_published))),[data.candidates,statusFilter]);
  const publishedCandidates=useMemo(()=>data.candidates.filter(row=>Boolean(row.is_published)).sort((a,b)=>String(b.discovered_at??"").localeCompare(String(a.discovered_at??""))||Number(b.id)-Number(a.id)),[data.candidates]);

  const createPodcast=async(e:React.FormEvent<HTMLFormElement>)=>{
    e.preventDefault();setBusy(true);setMessage("正在验证封面并创建精选…");
    const fd=new FormData(e.currentTarget);
    const payload={action:"create-manual",url:podcastUrl,imageUrl,title:fd.get("title"),author:fd.get("author"),description:fd.get("description"),category:fd.get("category"),designNote:fd.get("designNote"),accent:fd.get("accent"),isPublished:fd.get("isPublished")==="on"};
    const r=await fetch("/api/admin/podcasts",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});const json=await r.json();setBusy(false);
    if(!r.ok){const reasons:Record<string,string>={invalid_podcast_url:"节目链接无效，请粘贴含 24 位 ID 的小宇宙节目主页链接。",invalid_url:"封面图片链接为空、过长或格式无效。",https_required:"封面图片必须使用 HTTPS 链接。",host_not_allowed:"封面图片域名不在允许列表中。",image_unreachable:"封面图片无法访问，请确认链接仍然有效。",redirect_not_allowed:"封面图片重定向到了不允许的域名。",not_an_image:"该链接返回的不是图片，请更换封面链接。",invalid_title:"请填写有效的节目名称。",invalid_author:"请填写有效的主理人。"};setMessage(reasons[String(json.error)]??"创建失败，请检查填写内容后重试。");return;}
    setMessage(payload.isPublished?"精选已发布到馆藏。":"精选已保存为已撤下。");setPodcastUrl("");setImageUrl("");setImagePreviewFailed(false);refresh();
  };

  const save=async(row:Candidate,published?:boolean)=>{
    const id=String(row.id);const form=document.querySelector<HTMLFormElement>(`form[data-id="${id}"]`);if(!form)return;
    const fd=new FormData(form);setSavingId(id);setMessage("正在保存精选…");
    const payload={category:fd.get("category"),designNote:fd.get("designNote"),accent:fd.get("accent"),...(published===undefined?{}:{isPublished:published})};
    const r=await fetch(`/api/admin/curations/${id}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
    const json=await r.json().catch(()=>({}));setSavingId(null);setMessage(r.ok?(published===undefined?"精选内容已保存。":published?"精选已发布。":"精选已撤下。"):json.error==="featured_cover"?"请先处理旧精选兼容数据，再撤下。":json.error==="current_volume_cover"?"这张封面关系到当前卷的代表图或最低数量，请先调整当前卷。":"保存失败，请检查填写内容后重试。");if(r.ok)refresh();
  };

  const remove=async(row:Candidate)=>{
    const id=String(row.id);const title=String(row.title);
    if(!window.confirm(`确定永久删除「${title}」吗？\n\n封面、精选信息和首页展示都会被删除，此操作无法撤销。`))return;
    setSavingId(id);setMessage(`正在删除「${title}」…`);
    const r=await fetch(`/api/admin/curations/${id}`,{method:"DELETE"});const json=await r.json().catch(()=>({}));setSavingId(null);
    setMessage(r.ok?`已删除「${title}」。`:json.error==="featured_cover"?"请先从旧精选兼容数据中替换这张封面，再删除。":json.error==="current_volume_cover"?"当前卷正在使用这张封面，请先调整当前卷。":"删除失败，请稍后重试。");if(r.ok)refresh();
  };

  return <main className="admin-shell">
    <header className="admin-header"><div><p className="eyebrow">PRIVATE DESK</p><h1>播客集邮册管理台</h1></div><a href="/admin/logout">{viaCookie?"退出（密钥登录）":"退出"}</a></header>
    <nav className="admin-desk-tabs" aria-label="后台管理范围"><button className={desk==="covers"?"active":""} onClick={()=>setDesk("covers")}>封面库</button><button className={desk==="volumes"?"active":""} onClick={()=>setDesk("volumes")}>卷管理</button></nav>

    {desk==="covers"&&<>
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
    </>}
    {desk==="volumes"&&<VolumeManager candidates={publishedCandidates}/>}
  </main>;
}

function VolumeManager({candidates}:{candidates:Candidate[]}){
  const [volumes,setVolumes]=useState<Volume[]>([]);const [selectedId,setSelectedId]=useState("");const [message,setMessage]=useState("");const [saving,setSaving]=useState(false);
  const refresh=async(preferred?:string)=>{const response=await fetch("/api/admin/volumes");const json=await response.json();const next=(json.volumes??[]) as Volume[];setVolumes(next);setSelectedId(preferred&&next.some((volume)=>volume.id===preferred)?preferred:(current=>next.some((volume)=>volume.id===current)?current:(next[0]?.id??"")));};
  useEffect(()=>{fetch("/api/admin/volumes").then((response)=>response.json()).then((json)=>{const next=(json.volumes??[]) as Volume[];setVolumes(next);setSelectedId(next[0]?.id??"");});},[]);const selected=volumes.find((volume)=>volume.id===selectedId)??null;
  const update=(patch:Partial<Volume>)=>setVolumes(current=>current.map((volume)=>volume.id===selectedId?{...volume,...patch}:volume));
  const create=async()=>{const response=await fetch("/api/admin/volumes",{method:"POST"});const json=await response.json();if(response.ok)await refresh(String(json.id));};
  const addMember=(id:string)=>{if(!selected||selected.members.some((member)=>member.id===id))return;const candidate=candidates.find((row)=>String(row.id)===id);if(!candidate)return;update({members:[...selected.members,{id,title:String(candidate.title),author:String(candidate.author),category:String(candidate.curation_category??candidate.category) as Volume["members"][number]["category"],image:String(candidate.image_url),accent:String(candidate.accent),issue:"",year:0,url:String(candidate.url),note:String(candidate.design_note??""),isPublished:true} ]});};
  const move=(index:number,direction:-1|1)=>{if(!selected)return;const target=index+direction;if(target<0||target>=selected.members.length)return;const members=[...selected.members];[members[index],members[target]]=[members[target],members[index]];update({members});};
  const remove=(id:string)=>{if(!selected)return;update({members:selected.members.filter((member)=>member.id!==id),representativeIds:selected.representativeIds.map((member)=>member===id?"":member)});};
  const chooseRepresentative=(slot:number,id:string)=>{if(!selected)return;const representatives=[...selected.representativeIds];while(representatives.length<4)representatives.push("");const duplicate=representatives.indexOf(id);if(id&&duplicate>=0&&duplicate!==slot)[representatives[slot],representatives[duplicate]]=[representatives[duplicate],representatives[slot]];else representatives[slot]=id;update({representativeIds:representatives});};
  const request=async(action:string)=>{if(!selected)return;setSaving(true);const response=await fetch(`/api/admin/volumes/${selected.id}`,{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({action,title:selected.title,introduction:selected.introduction,memberIds:selected.members.map((member)=>member.id),representativeIds:selected.representativeIds})});const json=await response.json().catch(()=>({}));setSaving(false);setMessage(response.ok?"卷册已更新。":({four_required:"至少需要 4 枚成员和 4 枚不同代表封面。",published_only:"卷内只能使用已发布封面。",current_volume:"当前卷不能隐藏。"} as Record<string,string>)[String(json.error)]??"保存失败，请检查卷册内容。");if(response.ok)await refresh(selected.id);};
  const removeDraft=async()=>{if(!selected||!confirm(`确定删除草稿「${selected.title}」吗？`))return;const response=await fetch(`/api/admin/volumes/${selected.id}`,{method:"DELETE"});if(response.ok){setMessage("草稿已删除。");await refresh();}};
  return <section className="volume-desk"><div className="admin-section-title"><div><p className="eyebrow">VOLUME DESK</p><h2>卷管理</h2></div><button onClick={create}>新建草稿卷</button></div><div className="volume-admin-layout"><aside className="volume-admin-list">{volumes.map((volume)=><button key={volume.id} className={selectedId===volume.id?"active":""} onClick={()=>setSelectedId(volume.id)}><b>{volume.number?`VOL. ${String(volume.number).padStart(2,"0")}`:"草稿"} · {volume.title}</b><span>{volume.isCurrent?"当前卷":volume.status==="draft"?"未发布":volume.isVisible?"往期卷":"已隐藏"} · {volume.members.length} 枚</span></button>)}</aside>{selected?<div className="volume-editor"><div className="volume-editor-fields"><label>卷名<input value={selected.title} maxLength={80} onChange={(event)=>update({title:event.target.value})}/></label><label>卷首导语<textarea value={selected.introduction} rows={4} maxLength={1000} onChange={(event)=>update({introduction:event.target.value})}/></label></div><div className="volume-member-picker"><label>加入已发布封面<select defaultValue="" onChange={(event)=>{addMember(event.target.value);event.currentTarget.value=""}}><option value="">选择封面</option>{candidates.filter((row)=>!selected.members.some((member)=>member.id===String(row.id))).map((row)=><option key={String(row.id)} value={String(row.id)}>{String(row.title)}</option>)}</select></label></div><div className="volume-representatives"><h3>首页代表 4 枚</h3>{[0,1,2,3].map((slot)=><label key={slot}><span>{slot+1}</span><select value={selected.representativeIds[slot]??""} onChange={(event)=>chooseRepresentative(slot,event.target.value)}><option value="">选择代表封面</option>{selected.members.map((member)=><option key={member.id} value={member.id}>{member.title}</option>)}</select></label>)}</div><div className="volume-member-list"><h3>卷内编排</h3>{selected.members.map((member,index)=><div key={member.id}><img src={member.image} alt=""/><span><b>{String(index+1).padStart(2,"0")}</b>{member.title}</span><button onClick={()=>move(index,-1)} disabled={index===0} aria-label="上移">↑</button><button onClick={()=>move(index,1)} disabled={index===selected.members.length-1} aria-label="下移">↓</button><button onClick={()=>remove(member.id)} aria-label="移出本卷">×</button></div>)}</div><div className="volume-admin-preview"><span>{selected.number?`VOL. ${String(selected.number).padStart(2,"0")}`:"DRAFT"}</span><h3>{selected.title}</h3><p>{selected.introduction}</p><div>{selected.representativeIds.map((id)=>selected.members.find((member)=>member.id===id)).filter(Boolean).map((member)=><img key={member!.id} src={member!.image} alt=""/>)}</div></div><div className="volume-editor-actions"><button onClick={()=>request("save")} disabled={saving}>保存</button>{selected.status==="draft"?<><button onClick={()=>request("publish")} disabled={saving}>发布并设为当前卷</button><button className="delete-action" onClick={removeDraft}>删除草稿</button></>:<><button onClick={()=>request("set-current")} disabled={saving||selected.isCurrent}>设为当前卷</button><button onClick={()=>request(selected.isVisible?"hide":"restore")} disabled={saving||selected.isCurrent}>{selected.isVisible?"隐藏":"恢复为往期卷"}</button></>}</div><p className="admin-message" aria-live="polite">{message}</p></div>:<div className="admin-empty"><b>还没有卷</b><span>新建草稿卷开始编排。</span></div>}</div></section>;
}
