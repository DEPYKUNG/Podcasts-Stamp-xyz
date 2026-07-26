"use client";

import { useEffect, useMemo, useState } from "react";
import { seedCovers } from "../lib/covers";
import type { Cover } from "../lib/types";

const legacyCovers: Cover[] = [
  {
    id: "zhengmian",
    title: "正面连接",
    author: "正面连接编辑部",
    category: "社会",
    image: "/covers/zhengmian.jpg",
    accent: "#a94f43",
    issue: "NO. 001",
    year: 2021,
    url: "https://www.xiaoyuzhoufm.com/podcast/61a3847fc9d6793ec50e0e65",
    note: "克制的米色、留白和六边形结构，让复杂议题有了安静的入口。",
  },
  {
    id: "xiaodou",
    title: "小豆园子",
    author: "小豆园子",
    category: "生活",
    image: "/covers/xiaodou.jpg",
    accent: "#e65f2f",
    issue: "NO. 002",
    year: 2024,
    url: "https://www.xiaoyuzhoufm.com/podcast/6666bf8794977a26ef594cd5",
    note: "像一张正在播放的手作海报，撞色边框把日常聊天变得活泼。",
  },
  {
    id: "xiaotianzhang",
    title: "小天章",
    author: "章泽天与朋友们",
    category: "生活",
    image: "/covers/xiaotianzhang.jpg",
    accent: "#e9b42a",
    issue: "NO. 003",
    year: 2025,
    url: "https://www.xiaoyuzhoufm.com/podcast/689a1c1616cbfc56f6893235",
    note: "极简人像与高饱和文字形成一本独立杂志般的视觉张力。",
  },
  {
    id: "ritan",
    title: "日谈公园",
    author: "李志明、冯广健、小日",
    category: "生活",
    image: "/covers/ritan.jpg",
    accent: "#d64232",
    issue: "NO. 004",
    year: 2016,
    url: "https://www.xiaoyuzhoufm.com/podcast/5e280faa418a84a0461f9ad8",
    note: "一枚像城市公园指示牌的经典标识，简单、热闹，又很耐看。",
  },
  {
    id: "zhankai",
    title: "展开讲讲",
    author: "洞姐、康堤、王总",
    category: "文化",
    image: "/covers/zhankai.jpg",
    accent: "#6f4bb8",
    issue: "NO. 005",
    year: 2020,
    url: "https://www.xiaoyuzhoufm.com/podcast/5e280faa418a84a0461f9bfb",
    note: "大胆的手写字体和明亮底色，把“聊天”直接变成一种视觉动作。",
  },
  {
    id: "ritan-story",
    title: "日谈物语",
    author: "冯广健、李淼、小日",
    category: "叙事",
    image: "/covers/ritan-story.jpg",
    accent: "#7e302a",
    issue: "NO. 006",
    year: 2018,
    url: "https://www.xiaoyuzhoufm.com/podcast/5e285247418a84a046271f33",
    note: "复古剧场感的构图，像一张从旧书里掉出来的悬疑节目单。",
  },
  {
    id: "buhe",
    title: "不合时宜",
    author: "若含、Qing、不合时宜团队",
    category: "社会",
    image: "/covers/buhe.jpg",
    accent: "#24636c",
    issue: "NO. 007",
    year: 2019,
    url: "https://www.xiaoyuzhoufm.com/podcast/5e280fb8418a84a0461fd076",
    note: "旧报纸般的绿与黑，在规整方形里保留了一点故意的不合时宜。",
  },
  {
    id: "shengdong",
    title: "声东击西",
    author: "声动活泼",
    category: "社会",
    image: "/covers/shengdong.jpg",
    accent: "#e44538",
    issue: "NO. 008",
    year: 2016,
    url: "https://www.xiaoyuzhoufm.com/podcast/5e2831ed418a84a046231c00",
    note: "强烈几何与高识别度红色，让全球议题看上去像一封航空信。",
  },
  {
    id: "huzuo",
    title: "忽左忽右",
    author: "JustPod",
    category: "文化",
    image: "/covers/huzuo.jpg",
    accent: "#111111",
    issue: "NO. 009",
    year: 2018,
    url: "https://www.xiaoyuzhoufm.com/podcast/5e4ee557418a84a0466737b7",
    note: "黑白文字构成方向感，像一枚永远在重新校准坐标的印章。",
  },
  {
    id: "tiaodao",
    title: "跳岛FM",
    author: "跳岛编辑部",
    category: "文化",
    image: "/covers/tiaodao.jpg",
    accent: "#306b58",
    issue: "NO. 010",
    year: 2020,
    url: "https://www.xiaoyuzhoufm.com/podcast/5e7bab45418a84a0460b58f6",
    note: "文学、海岛和跳跃感被压进一枚小小方图，像一张远方寄来的邮票。",
  },
  {
    id: "wenhua",
    title: "文化有限",
    author: "大壹、星光、超哥",
    category: "文化",
    image: "/covers/wenhua.jpg",
    accent: "#5362a4",
    issue: "NO. 011",
    year: 2019,
    url: "https://www.xiaoyuzhoufm.com/podcast/5e4515bd418a84a046e2b11a",
    note: "冷静的排版让“有限”成为边界，也让每次阅读与谈话有了余地。",
  },
  {
    id: "passenger",
    title: "宇宙乘客",
    author: "小姨小姨",
    category: "生活",
    image: "/covers/passenger.jpg",
    accent: "#5176bd",
    issue: "NO. 012",
    year: 2020,
    url: "https://www.xiaoyuzhoufm.com/podcast/5e74da7f418a84a046fc6139",
    note: "柔软的蓝与具象图形，把私人表达包裹成一张宇宙登机牌。",
  },
];

const categories = ["全部", "文化", "生活", "社会", "叙事"] as const;

export default function Home() {
  const [covers, setCovers] = useState<Cover[]>(seedCovers.length ? seedCovers : legacyCovers);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("全部");
  const [collected, setCollected] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try { return JSON.parse(window.localStorage.getItem("cover-post-collected") ?? "[]"); }
    catch { return []; }
  });
  const [selected, setSelected] = useState<Cover | null>(null);
  const [showCollected, setShowCollected] = useState(false);

  useEffect(() => {
    fetch("/api/covers?limit=50")
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data: { items?: Cover[] }) => {
        if (data.items?.length) setCovers(data.items.map((item) => ({
          ...item,
          year: seedCovers.find((seed) => seed.id === item.id)?.year ?? item.year,
        })));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const filtered = useMemo(() => {
    return covers.filter((cover) => {
      const matchesCategory = category === "全部" || cover.category === category;
      const matchesQuery = `${cover.title}${cover.author}${cover.note}`
        .toLowerCase()
        .includes(query.trim().toLowerCase());
      const matchesCollected = !showCollected || collected.includes(cover.id);
      return matchesCategory && matchesQuery && matchesCollected;
    });
  }, [category, collected, covers, query, showCollected]);

  const toggleCollect = (id: string) => {
    const next = collected.includes(id)
      ? collected.filter((item) => item !== id)
      : [...collected, id];
    setCollected(next);
    window.localStorage.setItem("cover-post-collected", JSON.stringify(next));
  };

  const surpriseMe = () => {
    const pool = filtered.length ? filtered : covers;
    setSelected(pool[Math.floor(Math.random() * pool.length)]);
  };

  return (
    <main>
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="节目封面邮局首页">
          <span className="wordmark-mark">封</span>
          <span>节目封面邮局</span>
        </a>
        <nav aria-label="主导航">
          <a href="#collection">封面册</a>
          <a href="#about">关于</a>
        </nav>
        <button className="outline-button" onClick={surpriseMe}>
          随机抽一枚
        </button>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">PODCAST COVER ARCHIVE · 2026</p>
          <h1>
            把好看的声音，
            <br />
            收进一本<span>封面邮册</span>。
          </h1>
          <p className="hero-intro">
            收集小宇宙里让人停下来的节目封面。每一枚都保持原始的 1×1 方图，
            不裁切，不加滤镜，只把设计完整地留在这里。
          </p>
          <div className="hero-actions">
            <a className="primary-button" href="#collection">
              开始翻阅 <span aria-hidden="true">↓</span>
            </a>
            <span className="archive-count">
              <b>{covers.length}</b> 枚已归档
            </span>
          </div>
        </div>
        <div className="hero-album" aria-label="精选节目封面预览">
          <div className="album-note">
            <span>本期精选</span>
            <b>VOL. 01</b>
          </div>
          {covers.slice(0, 4).map((cover, index) => (
            <button
              className={`hero-stamp hero-stamp-${index + 1}`}
              key={cover.id}
              onClick={() => setSelected(cover)}
              aria-label={`查看 ${cover.title}`}
            >
              <span className="stamp-perforation">
                <img src={cover.image} alt={`${cover.title}节目封面`} />
              </span>
            </button>
          ))}
          <span className="postmark" aria-hidden="true">
            SHANGHAI
            <br />
            25 VII 26
          </span>
        </div>
      </section>

      <section className="collection" id="collection">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE COLLECTION</p>
            <h2>封面册</h2>
          </div>
          <p>
            不是排行榜，只是一份持续生长的视觉索引。
            <br />
            点击任意封面，看看它为什么值得被收藏。
          </p>
        </div>

        <div className="filter-bar">
          <label className="search">
            <span aria-hidden="true">⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索节目、主理人或设计线索"
              aria-label="搜索封面"
            />
          </label>
          <div className="category-list" aria-label="封面分类">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? "active" : ""}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <button
            className={`saved-filter ${showCollected ? "active" : ""}`}
            onClick={() => setShowCollected((value) => !value)}
          >
            <span aria-hidden="true">✦</span> 我的邮册 {collected.length || ""}
          </button>
        </div>

        <div className="result-line">
          <span>找到 {filtered.length} 枚封面</span>
          <span>完整方图 · 原比例展示</span>
        </div>

        {filtered.length ? (
          <div className="cover-grid">
            {filtered.map((cover, index) => (
              <article className="cover-card" key={cover.id}>
                <div className="card-meta">
                  <span>{cover.issue}</span>
                  <span>{cover.year}</span>
                </div>
                <button
                  className="cover-button"
                  onClick={() => setSelected(cover)}
                  aria-label={`查看 ${cover.title} 封面详情`}
                >
                  <span className="stamp-shadow" style={{ "--accent": cover.accent } as React.CSSProperties}>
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
                        ? `将 ${cover.title} 移出邮册`
                        : `将 ${cover.title} 收入邮册`
                    }
                  >
                    {collected.includes(cover.id) ? "✓" : "+"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span>空</span>
            <h3>这一页还没有贴上封面</h3>
            <p>换个关键词，或者回到「全部」继续翻阅。</p>
            <button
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
          <p className="eyebrow">A SMALL ARCHIVE WITH A BIG WISH</p>
          <h2>封面是声音被听见之前，<br />先发生的一次相遇。</h2>
        </div>
        <p>
          这里想保存的不是“最好看”的标准答案，而是中文播客如何用一张方图表达自己的无数种可能。
          每张封面都属于它的创作者与节目，这里只做非商业的设计索引，并链接回原节目。
          节目信息与封面由管理员人工整理，节目链接仅用于跳转与归档关联。本站不会抓取小宇宙节目页面，
          与小宇宙无官方关联。权利人如需更正或移除，
          请通过项目仓库联系维护者。
        </p>
      </section>

      <footer>
        <div className="footer-mark">封</div>
        <div>
          <b>节目封面邮局</b>
          <p>一份关于中文播客封面的民间观察</p>
        </div>
        <p className="footer-note">MADE FOR THE LOVE OF PODCAST COVERS</p>
        <button className="back-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          回到顶部 ↑
        </button>
      </footer>

      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setSelected(null)}>
          <section
            className="cover-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setSelected(null)} aria-label="关闭详情">
              ×
            </button>
            <div className="modal-art" style={{ backgroundColor: `${selected.accent}18` }}>
              <span className="stamp-perforation large">
                <img src={selected.image} alt={`${selected.title}完整节目封面`} onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
              </span>
            </div>
            <div className="modal-copy">
              <p className="eyebrow">{selected.issue} · {selected.category} · {selected.year}</p>
              <h2 id="modal-title">{selected.title}</h2>
              <p className="modal-author">{selected.author}</p>
              <p className="modal-note">{selected.note}</p>
              <div className="modal-facts">
                <span><b>1 : 1</b> 原图比例</span>
                <span><b>NO CROP</b> 完整展示</span>
              </div>
              <div className="modal-actions">
                <button onClick={() => toggleCollect(selected.id)}>
                  {collected.includes(selected.id) ? "✓ 已收入我的邮册" : "＋ 收入我的邮册"}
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
