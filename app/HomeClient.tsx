"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CATEGORIES, CATEGORY_LABELS } from "../lib/types";
import type { Category, Cover, Volume } from "../lib/types";
import CoverFlow from "./CoverFlow";
import FooterSpiral from "./FooterSpiral";
import { SORT_LABELS, sortCovers } from "../lib/cover-sort";
import type { SortMode } from "../lib/cover-sort";

type Filter = "全部" | Category;
type ShuffleDirection = "initial" | "next";
export type HomeTab = "current" | "archive" | "slot";
type HomeClientProps = {
  initialItems: Cover[];
  initialFeaturedItems: Cover[];
  initialLoadFailed?: boolean;
  initialCurrentVolume?: Volume | null;
  initialTab?: HomeTab;
};

const filters: Filter[] = ["全部", ...CATEGORIES];
const filterLabels: Record<Filter, string> = { 全部: "ALL", ...CATEGORY_LABELS };
const homeTabs: Array<{id:HomeTab;label:string;english:string}> = [
  {id:"current",label:"当期卷",english:"CURRENT VOLUME"},
  {id:"archive",label:"全部馆藏",english:"THE ARCHIVE"},
  {id:"slot",label:"播客老虎机",english:"PODCAST SLOTS"},
];

function shuffleCovers(items: Cover[]) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

export default function HomeClient({
  initialItems,
  initialFeaturedItems,
  initialLoadFailed = false,
  initialCurrentVolume = null,
  initialTab = "current",
}: HomeClientProps) {
  const [covers, setCovers] = useState<Cover[]>(initialItems);
  const featuredCovers = initialFeaturedItems.length === 4 ? initialFeaturedItems : [];
  const [loadFailed, setLoadFailed] = useState(initialLoadFailed);
  const [retrying, setRetrying] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Filter>("全部");
  const [sortMode, setSortMode] = useState<SortMode>("latest");
  const [collected, setCollected] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try { return JSON.parse(window.localStorage.getItem("cover-post-collected") ?? "[]"); }
    catch { return []; }
  });
  const [selected, setSelected] = useState<Cover | null>(null);
  const [showCollected, setShowCollected] = useState(false);
  const [randomMode, setRandomMode] = useState(false);
  const [randomPool, setRandomPool] = useState<Cover[]>([]);
  const [randomRemaining, setRandomRemaining] = useState<Cover[]>([]);
  const [shuffleDirection, setShuffleDirection] = useState<ShuffleDirection>("initial");
  const [shuffleKey, setShuffleKey] = useState(0);
  const [flowOpen, setFlowOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<HomeTab>(initialTab);

  const selectTab = (tab: HomeTab) => {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    if (tab === "current") url.searchParams.delete("tab"); else url.searchParams.set("tab", tab);
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const next = (index + direction + homeTabs.length) % homeTabs.length;
    selectTab(homeTabs[next].id);
    document.getElementById(`home-tab-${homeTabs[next].id}`)?.focus();
  };

  const retryLoad = async () => {
    setRetrying(true);
    try {
      const response = await fetch("/api/covers?limit=50", { cache: "no-store" });
      if (!response.ok) throw new Error("covers_failed");
      const data = await response.json() as {
        items?: Cover[];
        featuredItems?: Cover[];
      };
      if (!Array.isArray(data.items)) throw new Error("invalid_covers");
      setCovers(data.items);
      setLoadFailed(false);
    } catch {
      setCovers([]);
      setLoadFailed(true);
    } finally {
      setRetrying(false);
    }
  };

  const filtered = useMemo(() => {
    const matches = covers.filter((cover) => {
      const matchesCategory = category === "全部" || cover.category === category;
      const matchesQuery = `${cover.title}${cover.author}${cover.note}`
        .toLowerCase()
        .includes(query.trim().toLowerCase());
      const matchesCollected = !showCollected || collected.includes(cover.id);
      return matchesCategory && matchesQuery && matchesCollected;
    });
    return sortCovers(matches, sortMode);
  }, [category, collected, covers, query, showCollected, sortMode]);

  const toggleCollect = (id: string) => {
    const next = collected.includes(id)
      ? collected.filter((item) => item !== id)
      : [...collected, id];
    setCollected(next);
    window.localStorage.setItem("cover-post-collected", JSON.stringify(next));
  };

  const closeDetail = useCallback(() => {
    setSelected(null);
    setRandomMode(false);
    setRandomPool([]);
    setRandomRemaining([]);
    setShuffleDirection("initial");
  }, []);

  const openDetail = (cover: Cover) => {
    setRandomMode(false);
    setRandomPool([]);
    setRandomRemaining([]);
    setShuffleDirection("initial");
    setSelected(cover);
  };

  const openRandomDetail = () => {
    if (!filtered.length) return;
    const shuffled = shuffleCovers(filtered);
    const [first, ...remaining] = shuffled;
    setRandomMode(true);
    setRandomPool([...filtered]);
    setRandomRemaining(remaining);
    setShuffleDirection("initial");
    setShuffleKey((value) => value + 1);
    setSelected(first);
  };

  const openCoverFlow = () => {
    setSelected(null);
    setRandomMode(false);
    setRandomPool([]);
    setRandomRemaining([]);
    setFlowOpen(true);
  };

  const showNextRandom = useCallback(() => {
    if (!randomMode || !selected || randomPool.length <= 1) return;

    let queue = randomRemaining;
    if (!queue.length) {
      // Start a fresh round without immediately repeating the cover currently
      // on screen. Every other cover appears once before this one can return.
      queue = shuffleCovers(randomPool.filter((cover) => cover.id !== selected.id));
    }

    const [next, ...remaining] = queue;
    setSelected(next);
    setRandomRemaining(remaining);
    setShuffleDirection("next");
    setShuffleKey((value) => value + 1);
  }, [randomMode, randomPool, randomRemaining, selected]);

  useEffect(() => {
    const handleDetailKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && selected) {
        closeDetail();
        return;
      }

      if (!randomMode || !selected || randomPool.length <= 1) return;
      const target = event.target;
      const isInteractiveTarget = target instanceof HTMLElement
        && (target.isContentEditable || Boolean(target.closest("button, a, input, textarea, select")));
      const isShuffleKey = event.key === "ArrowRight" || (event.key === " " && !isInteractiveTarget);
      if (!isShuffleKey) return;

      event.preventDefault();
      showNextRandom();
    };
    window.addEventListener("keydown", handleDetailKeyDown);
    return () => window.removeEventListener("keydown", handleDetailKeyDown);
  }, [closeDetail, randomMode, randomPool.length, selected, showNextRandom]);

  return (
    <main>
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="小宇宙集邮册首页">
          <span className="wordmark-mark">集</span>
          <span>小宇宙集邮册</span>
        </Link>
        <nav className="home-tabs" aria-label="首页内容" role="tablist">
          {homeTabs.map((tab,index)=><button id={`home-tab-${tab.id}`} key={tab.id} type="button" role="tab" aria-selected={activeTab===tab.id} aria-controls={`home-panel-${tab.id}`} tabIndex={activeTab===tab.id?0:-1} onClick={()=>selectTab(tab.id)} onKeyDown={(event)=>handleTabKeyDown(event,index)}><span>{tab.label}</span><i>{tab.english}</i></button>)}
        </nav>
        <div className="header-actions" hidden={activeTab!=="archive"}>
          <button className="outline-button flow-button" onClick={openCoverFlow} disabled={!covers.length}>
            封面流
          </button>
          <button
            className="outline-button"
            onClick={openRandomDetail}
            disabled={!filtered.length}
            title={filtered.length ? "从当前结果中随机抽取一枚" : "当前筛选没有可抽取的封面"}
          >
            随机抽一枚
          </button>
        </div>
      </header>

      <div id="home-panel-current" role="tabpanel" aria-labelledby="home-tab-current" hidden={activeTab!=="current"}>
      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">XYZ STAMP ALBUM · 2026</p>
          <h1>
            播客不只是声音的艺术，<span>表达的巧思也藏在封面里</span>，做成邮票收藏起来吧。
          </h1>
          <p className="hero-intro">
            收录小宇宙上那些让人眼前一亮，想要多看几眼的播客封面。我相信好设计会像主播们的嬉笑怒骂一样，成为我们穿越回到某个时间点的独特印记。
          </p>
          <div className="hero-actions">
            <button className="primary-button" type="button" onClick={()=>selectTab("archive")}>浏览全部馆藏 <span aria-hidden="true">→</span></button>
            <span className="archive-count">
              <b>{covers.length}</b> 枚已入册
            </span>
          </div>
        </div>
        {featuredCovers.length === 4 && <div className="hero-album" aria-label="当前卷代表封面">
          <div className="album-note">
            <span>{initialCurrentVolume?.title ?? "本期精选"}</span>
            <b>{initialCurrentVolume?.number ? `VOL. ${String(initialCurrentVolume.number).padStart(2,"0")}` : "VOL. 01"}</b>
          </div>
          <div className="album-page">
            {featuredCovers.map((cover) => (
              <div className="album-slot" key={cover.id}>
                <button
                  className="hero-stamp"
                  onClick={() => openDetail(cover)}
                  aria-label={`查看 ${cover.title}`}
                  style={{ "--accent": cover.accent } as React.CSSProperties}
                >
                  <span className="stamp-perforation">
                    <img src={cover.image} alt={`${cover.title}节目封面`} />
                  </span>
                </button>
              </div>
            ))}
          </div>
          <span className="postmark" aria-hidden="true">
            made in shanghai
            <br />
            with ♥
          </span>
        </div>}
      </section>

      {initialCurrentVolume && <section className="current-volume" id="current-volume">
        <div className="section-heading volume-heading">
          <div><p className="eyebrow">CURRENT VOLUME · {initialCurrentVolume.publishedAt ? new Date(initialCurrentVolume.publishedAt).getFullYear() : ""}</p><h2>{initialCurrentVolume.title}</h2></div>
          <p>{initialCurrentVolume.introduction}</p>
        </div>
        <div className="volume-preview-grid">
          {initialCurrentVolume.members.slice(0,12).map((cover)=><button type="button" className="volume-preview-item" key={cover.id} onClick={()=>openDetail(cover)} style={{"--accent":cover.accent} as React.CSSProperties}><span className="stamp-perforation"><img src={cover.image} alt={`${cover.title}节目封面`}/></span><span><b>{cover.issue}</b>{cover.title}</span></button>)}
        </div>
        <Link className="outline-button volume-link" href={`/volumes/${initialCurrentVolume.number}`}>查看完整本卷</Link>
      </section>}
      </div>

      <section className="collection" id="home-panel-archive" role="tabpanel" aria-labelledby="home-tab-archive" hidden={activeTab!=="archive"}>
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE ARCHIVE</p>
            <h2>全部馆藏</h2>
          </div>
          <p>
            馆藏绝非排行榜，只想要把编者眼中的视觉之美带给大家。
            <br />
            欢迎按你喜欢的设计语言或颜色翻阅，并跳转节目同步收听。
            <br />
            拥有好设计的播客，一定不会难听！
          </p>
        </div>

        <div className="filter-bar">
          <label className="search">
            <span aria-hidden="true">⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索节目、主播或设计线索"
              aria-label="搜索封面"
            />
          </label>
          <div className="category-list" aria-label="按设计语言筛选">
            {filters.map((item) => (
              <button
                key={item}
                className={category === item ? "active" : ""}
                onClick={() => setCategory(item)}
              >
                <b>{item}</b>
                <i>{filterLabels[item]}</i>
              </button>
            ))}
          </div>
          <button
            className={`saved-filter ${showCollected ? "active" : ""}`}
            onClick={() => setShowCollected((value) => !value)}
            aria-pressed={showCollected}
          >
            <span aria-hidden="true">✦</span> 我的集邮册 {collected.length}
          </button>
        </div>

        <div className="result-line">
          <span>找到 {filtered.length} 枚</span>
          <label className="sort-control">
            <span>排序方式</span>
            <select value={sortMode} onChange={(event) => setSortMode(event.target.value as SortMode)} aria-label="排序方式">
              {Object.entries(SORT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <i aria-hidden="true">⌄</i>
          </label>
        </div>

        {loadFailed ? (
          <div className="empty-state load-error" role="alert">
            <span>暂</span>
            <h3>内容暂时无法读取</h3>
            <p>没有展示旧封面。请稍后重试，读取当前已发布内容。</p>
            <button type="button" onClick={retryLoad} disabled={retrying}>
              {retrying ? "正在重试…" : "重新读取"}
            </button>
          </div>
        ) : filtered.length ? (
          <div className="cover-grid">
            {filtered.map((cover, index) => (
              <article className="cover-card" key={cover.id} style={{ "--accent": cover.accent } as React.CSSProperties}>
                <div className="card-meta">
                  <span className="card-issue">{cover.issue}</span>
                  <span>{cover.category}</span>
                </div>
                <button
                  className="cover-button"
                  onClick={() => openDetail(cover)}
                  aria-label={`查看 ${cover.title} 封面详情`}
                >
                  <span className="stamp-shadow">
                    <span className="stamp-perforation">
                      <img
                        src={cover.image}
                        alt={`${cover.title}节目封面，保持完整一比一比例`}
                        loading={index > 5 ? "lazy" : "eager"}
                        onError={(event) => { event.currentTarget.style.visibility = "hidden"; }}
                      />
                    </span>
                  </span>
                </button>
                <div className="card-caption">
                  <div>
                    <h3>{cover.title}</h3>
                    <p>{cover.author}</p>
                  </div>
                  <button
                    className={collected.includes(cover.id) ? "collect-button collected" : "collect-button"}
                    onClick={() => toggleCollect(cover.id)}
                    aria-label={
                      collected.includes(cover.id)
                        ? `把 ${cover.title} 从我的集邮册撕下`
                        : `把 ${cover.title} 贴进我的集邮册`
                    }
                  >
                    <span
                      className={collected.includes(cover.id) ? "collect-symbol is-check" : "collect-symbol is-plus"}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span>空</span>
            <h3>{covers.length ? "没有符合条件的封面" : "全册暂时为空"}</h3>
            <p>
              {covers.length
                ? "清空筛选后继续翻阅，如果有戳中你的封面，别忘了点进去「＋ 贴进我的集邮册」。"
                : "当前还没有已发布封面，内容发布后会直接出现在这里。"}
            </p>
            <button
              hidden={!covers.length}
              onClick={() => {
                setQuery("");
                setCategory("全部");
                setShowCollected(false);
              }}
            >
              清空筛选
            </button>
          </div>
        )}
      </section>

      <section className="slot-placeholder" id="home-panel-slot" role="tabpanel" aria-labelledby="home-tab-slot" hidden={activeTab!=="slot"}>
        <div className="slot-placeholder-copy"><p className="eyebrow">PODCAST SLOTS · COMING SOON</p><h2>播客老虎机</h2><p>下一种发现播客的方式正在准备中。</p><span>功能占位 · 暂未开放</span></div>
        <div className="slot-machine-placeholder" aria-hidden="true"><div><span>播</span><span>客</span><span>集</span></div><b>COMING SOON</b></div>
      </section>

      <section className="manifesto" id="about">
        <div className="manifesto-number">{covers.length.toString().padStart(3, "0")}</div>
        <div>
          <p className="eyebrow">DESIGN VALUES IN PODCASTS AS WELL</p>
          <h2>封面是声音被听见之前，先发生的相遇。</h2>
        </div>
        <div className="manifesto-body">
          <p>
            好看不存在标准，但一定有基准线。我想要在探寻中文播客的路上，不落下设计这重要的一环。如何用一张方图表达自己的无数种可能，令我好奇、令我着迷。
          </p>
          <p>
            如果说这个时代品味至上，那么播客封面是最直观的呈现。我在乎一处字体的取舍，一次构图的克制，一个不安全但成立的配色组合。这些尝试共同绘制了我理想中的播客好封面。
          </p>
          <p className="manifesto-legal">
            本站为非商业的民间设计索引，与小宇宙无官方关联。封面、节目名称及相关标识归各自创作者与节目所有；
            资料由编者人工整理，本站不会抓取小宇宙节目页面，节目链接仅用于跳转与归档关联。
            权利人如需更正或移除，请通过项目仓库联系编者。
          </p>
        </div>
      </section>

      <footer id="site-footer">
        <div className="footer-mark">集</div>
        <div>
          <b>小宇宙集邮册</b>
          <p>一份关于中文播客封面的民间观察</p>
        </div>
        <div className="footer-contributor">
          <span>CONTRIBUTOR</span>
          <div className="contributor-list">
            <div className="contributor-person">
              <a href="https://okjk.co/COXq8E" target="_blank" rel="noreferrer">花卷</a>
              <span className="contributor-avatar" aria-hidden="true" />
            </div>
            <div className="contributor-person">
              <a href="https://weibo.com/u/6196101244" target="_blank" rel="noreferrer">千寻</a>
              <span className="contributor-avatar" aria-hidden="true" />
            </div>
            <div className="contributor-person">
              <a href="#" title="链接待补" onClick={(event) => event.preventDefault()}>Kaia</a>
              <span className="contributor-avatar" aria-hidden="true" />
            </div>
          </div>
        </div>
        <button className="back-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          从头回看 ↑
        </button>
      </footer>

      <section className="footer-easter-egg" aria-hidden="true">
        <FooterSpiral />
      </section>

      {flowOpen && (
        <CoverFlow
          covers={covers}
          onClose={() => setFlowOpen(false)}
          onOpenDetails={(cover) => setSelected(cover)}
        />
      )}

      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={closeDetail}>
          <section
            className={`cover-modal${randomMode ? ` random-mode shuffle-${shuffleDirection}` : ""}`}
            data-shuffle-direction={randomMode ? shuffleDirection : undefined}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onMouseDown={(event) => event.stopPropagation()}
            style={{ "--accent": selected.accent } as React.CSSProperties}
          >
            <span className="modal-accent-bar" aria-hidden="true" />
            <button className="modal-close" onClick={closeDetail} aria-label="关闭详情">
              ×
            </button>
            <div
              key={`art-${selected.id}-${shuffleKey}`}
              className={`modal-art${randomMode ? ` shuffle-content shuffle-${shuffleDirection}` : ""}`}
            >
              <span className="stamp-perforation large">
                <img src={selected.image} alt={`${selected.title}完整节目封面`} onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
              </span>
            </div>
            <div className="modal-copy">
              <div
                key={`copy-${selected.id}-${shuffleKey}`}
                className={randomMode ? `shuffle-content shuffle-${shuffleDirection}` : undefined}
                aria-live={randomMode ? "polite" : undefined}
              >
                <p className="eyebrow">{selected.issue} · {selected.year}</p>
                {!!selected.volumes?.length && <div className="detail-volumes">收录于 {selected.volumes.map((volume,index)=><span key={volume.number}>{index>0?"、":""}<Link href={`/volumes/${volume.number}`}>VOL. {String(volume.number).padStart(2,"0")} {volume.title}</Link></span>)}</div>}
                <h2 id="modal-title">{selected.title}</h2>
                <p className="modal-author">{selected.author}</p>
                <p className="modal-note">{selected.note}</p>
                <div className="modal-facts">
                  <span><i>设计语言</i><b>{selected.category}</b></span>
                  <span><i>主色</i><b><em className="swatch" aria-hidden="true" />{selected.accent.toUpperCase()}</b></span>
                  <span><i>收录于</i><b>VOL. 01</b></span>
                </div>
              </div>
              <div className="modal-actions">
                {randomMode && (
                  <>
                    <button
                      className="shuffle-button"
                      onClick={showNextRandom}
                      disabled={randomPool.length <= 1}
                      aria-describedby={randomPool.length <= 1 ? "shuffle-hint" : undefined}
                      aria-keyshortcuts="ArrowRight Space"
                    >
                      换一换 <span aria-hidden="true">↻</span>
                    </button>
                    {randomPool.length <= 1 && (
                      <span className="shuffle-hint" id="shuffle-hint" role="status">
                        当前只有这一枚
                      </span>
                    )}
                  </>
                )}
                <button onClick={() => toggleCollect(selected.id)}>
                  {collected.includes(selected.id) ? "✓ 已贴进我的集邮册" : "＋ 贴进我的集邮册"}
                </button>
                <a href={selected.url} target="_blank" rel="noreferrer">
                  去小宇宙听节目 ↗
                </a>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
