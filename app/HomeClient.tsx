"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CATEGORIES, CATEGORY_LABELS } from "../lib/types";
import type { Category, Cover } from "../lib/types";
import CoverFlow from "./CoverFlow";
import FooterSpiral from "./FooterSpiral";
import { SORT_LABELS, sortCovers } from "../lib/cover-sort";
import type { SortMode } from "../lib/cover-sort";

type Filter = "全部" | Category;
type ShuffleDirection = "initial" | "next";
type DetailSide = "front" | "back";
type HomeClientProps = {
  initialItems: Cover[];
  initialFeaturedItems: Cover[];
  initialLoadFailed?: boolean;
};

const filters: Filter[] = ["全部", ...CATEGORIES];
const filterLabels: Record<Filter, string> = { 全部: "ALL", ...CATEGORY_LABELS };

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
}: HomeClientProps) {
  const [covers, setCovers] = useState<Cover[]>(initialItems);
  const [featuredCovers, setFeaturedCovers] = useState<Cover[]>(
    initialFeaturedItems.length === 4 ? initialFeaturedItems : [],
  );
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
  const [detailSide, setDetailSide] = useState<DetailSide>("front");
  const [showCollected, setShowCollected] = useState(false);
  const [randomMode, setRandomMode] = useState(false);
  const [randomPool, setRandomPool] = useState<Cover[]>([]);
  const [randomRemaining, setRandomRemaining] = useState<Cover[]>([]);
  const [shuffleDirection, setShuffleDirection] = useState<ShuffleDirection>("initial");
  const [shuffleKey, setShuffleKey] = useState(0);
  const [flowOpen, setFlowOpen] = useState(false);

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
      setFeaturedCovers(data.featuredItems?.length === 4 ? data.featuredItems : []);
      setLoadFailed(false);
    } catch {
      setCovers([]);
      setFeaturedCovers([]);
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
    setDetailSide("front");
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
    setDetailSide("front");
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
    setDetailSide("front");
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
        <a className="wordmark" href="#top" aria-label="小宇宙集邮册首页">
          <span className="wordmark-mark">集</span>
          <span>小宇宙集邮册</span>
        </a>
        <nav aria-label="主导航">
          <a href="#collection">全册</a>
          <a href="#collection" onClick={() => setShowCollected(true)}>我的册</a>
          <a href="#about">关于</a>
        </nav>
        <div className="header-actions">
          <button className="outline-button flow-button" onClick={openCoverFlow} disabled={!covers.length}>
            翻册
          </button>
          <button
            className="outline-button"
            onClick={openRandomDetail}
            disabled={!filtered.length}
            title={filtered.length ? "从当前结果中随机抽取一枚" : "当前筛选没有可抽取的封面"}
          >
            拆一枚
          </button>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">XYZ SOUND POST OFFICE · 2026</p>
          <h1>
            把听过的声音，<span>留成一枚邮票</span>，再翻出来时它还会发光。
          </h1>
          <p className="hero-intro">
            一份关于中文播客封面的民间观察。挑一枚你想多看几眼的封面，贴进自己的册子，也顺手去小宇宙听听它的声音。
          </p>
          <div className="hero-actions">
            <a className="primary-button" href="#collection">
              翻开本期 <span aria-hidden="true">↓</span>
            </a>
            <span className="archive-count">
              <b>{collected.length}</b> 枚在我的册
            </span>
          </div>
        </div>
        {featuredCovers.length === 4 && <div className="hero-album" aria-label="集邮册内页预览">
          <div className="album-note">
            <span>本期精选</span>
            <b>VOL. 01</b>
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
            SOUND MAIL
            <br />
            SHANGHAI
          </span>
        </div>}
      </section>

      <section className="collection" id="collection">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE ALBUM</p>
              <h2>{showCollected ? "我的册" : "全册"}</h2>
            </div>
            <p>
            本册不是排行榜，只想把编者眼中的视觉之美留给大家。
            <br />
            欢迎按设计语言翻阅；遇到想留下的，就盖一枚邮戳。
            <br />
            再跳转节目，听听封面背后的声音。
            </p>
          </div>

        <div className="album-view-tabs" role="tablist" aria-label="集邮册视图">
          <button
            type="button"
            role="tab"
            aria-selected={!showCollected}
            className={!showCollected ? "active" : ""}
            onClick={() => setShowCollected(false)}
          >
            <b>全册</b><span>全部精选</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={showCollected}
            className={showCollected ? "active" : ""}
            onClick={() => setShowCollected(true)}
          >
            <b>我的册</b><span>{collected.length} 枚邮票</span>
          </button>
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
          <span className="filter-note">{showCollected ? "只看已贴进我的册" : "按设计语言翻阅"}</span>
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
              <article
                className="cover-card"
                data-collected={collected.includes(cover.id) ? "true" : "false"}
                key={cover.id}
                style={{ "--accent": cover.accent } as React.CSSProperties}
              >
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
                {collected.includes(cover.id) && (
                  <span className="card-postmark" aria-label="已贴进我的册">
                    COLLECTED
                    <br />
                    SOUND MAIL
                  </span>
                )}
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
                        ? `把 ${cover.title} 从我的册移除`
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
              <button
                type="button"
                className={`stamp-flip-stage is-${detailSide}`}
                onClick={() => setDetailSide((side) => side === "front" ? "back" : "front")}
                aria-label={detailSide === "front" ? "翻到邮票背面" : "翻回邮票正面"}
              >
                <span className="stamp-flip-card">
                  <span className="stamp-flip-face stamp-flip-front">
                    <span className="stamp-perforation large">
                      <img src={selected.image} alt={`${selected.title}完整节目封面`} onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                    </span>
                  </span>
                  <span className="stamp-flip-face stamp-flip-back">
                    <span className="stamp-back-sheet">
                      <span className="stamp-back-kicker">SOUND MAIL · POSTMARK</span>
                      <strong>{selected.issue}</strong>
                      <span className="stamp-back-seal">{selected.year}</span>
                      <p>{selected.note}</p>
                      <span className="stamp-back-rule" />
                      <small>{selected.category} · {selected.author}</small>
                    </span>
                  </span>
                </span>
              </button>
            </div>
            <div className="modal-copy">
              <div
                key={`copy-${selected.id}-${shuffleKey}`}
                className={randomMode ? `shuffle-content shuffle-${shuffleDirection}` : undefined}
                aria-live={randomMode ? "polite" : undefined}
              >
                <p className="eyebrow">{selected.issue} · {selected.year}</p>
                <h2 id="modal-title">{selected.title}</h2>
                <p className="modal-author">{selected.author}</p>
                <p className="modal-note">{selected.note}</p>
                <div className="modal-facts">
                  <span><i>设计语言</i><b>{selected.category}</b></span>
                  <span><i>主色</i><b><em className="swatch" aria-hidden="true" />{selected.accent.toUpperCase()}</b></span>
                  <span><i>收录于</i><b>VOL. 01</b></span>
                </div>
                <p className="modal-flip-hint">点击邮票{detailSide === "front" ? "翻到背面" : "翻回正面"}</p>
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
                <button className="modal-flip-button" onClick={() => setDetailSide((side) => side === "front" ? "back" : "front")}>
                  {detailSide === "front" ? "看邮票背面" : "看邮票正面"}
                </button>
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
