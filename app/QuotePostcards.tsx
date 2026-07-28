"use client";

import { useEffect, useMemo, useState } from "react";
import { demoQuoteCards, QUOTE_TOPICS } from "../lib/quote-cards";
import type { QuoteCard, QuoteTopic } from "../lib/quote-cards";

type TopicFilter = "全部" | QuoteTopic;
type CardSide = "front" | "back";

const filters: TopicFilter[] = ["全部", ...QUOTE_TOPICS];
const topicLabels: Record<TopicFilter, string> = {
  全部: "ALL",
  片刻: "MOMENT",
  观点: "IDEA",
  故事: "STORY",
  方法: "METHOD",
};

export default function QuotePostcards() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<TopicFilter>("全部");
  const [showCollected, setShowCollected] = useState(false);
  const [selected, setSelected] = useState<QuoteCard | null>(null);
  const [side, setSide] = useState<CardSide>("front");
  const [collected, setCollected] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(window.localStorage.getItem("quote-postcard-collected") ?? "[]");
    } catch {
      return [];
    }
  });

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return demoQuoteCards.filter((card) => {
      const matchesTopic = topic === "全部" || card.topic === topic;
      const matchesQuery = (card.excerpt + card.podcastTitle + card.episodeTitle + card.contributor)
        .toLowerCase()
        .includes(normalizedQuery);
      const matchesCollected = !showCollected || collected.includes(card.id);
      return matchesTopic && matchesQuery && matchesCollected;
    });
  }, [collected, query, showCollected, topic]);

  useEffect(() => {
    if (!selected) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
      if (event.key.toLowerCase() === "f") {
        setSide((value) => value === "front" ? "back" : "front");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selected]);

  const toggleCollect = (id: string) => {
    const next = collected.includes(id)
      ? collected.filter((item) => item !== id)
      : [...collected, id];
    setCollected(next);
    window.localStorage.setItem("quote-postcard-collected", JSON.stringify(next));
  };

  const openCard = (card: QuoteCard) => {
    setSide("front");
    setSelected(card);
  };

  return (
    <div className="postcard-demo">
      <div className="postcard-demo-note">
        <span>DEMO · 01</span>
        <p>
          当前使用静态演示文案验证形态，所有摘录均非节目原话。
          <b> Concept credit · Kaia</b>
        </p>
      </div>

      <div className="postcard-filter-bar">
        <label className="search postcard-search">
          <span aria-hidden="true">⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索一句话、节目或贡献者"
            aria-label="搜索内容明信片"
          />
        </label>
        <div className="category-list" aria-label="按内容类型筛选">
          {filters.map((item) => (
            <button
              key={item}
              className={topic === item ? "active" : ""}
              onClick={() => setTopic(item)}
            >
              <b>{item}</b>
              <i>{topicLabels[item]}</i>
            </button>
          ))}
        </div>
        <button
          className={"saved-filter " + (showCollected ? "active" : "")}
          onClick={() => setShowCollected((value) => !value)}
          aria-pressed={showCollected}
        >
          <span aria-hidden="true">✦</span> 我的明信片 {collected.length}
        </button>
      </div>

      <div className="result-line postcard-result-line">
        <span>找到 {filtered.length} 张</span>
        <span>点击卡片，翻面查看出处</span>
      </div>

      {filtered.length ? (
        <div className="postcard-grid">
          {filtered.map((card) => (
            <article
              className="postcard-card"
              key={card.id}
              style={{ "--accent": card.accent } as React.CSSProperties}
            >
              <button className="postcard-face" onClick={() => openCard(card)}>
                <span className="postcard-topline">
                  <b>{card.issue}</b>
                  <i>{card.topic}</i>
                </span>
                <blockquote>“{card.excerpt}”</blockquote>
                <span className="postcard-source">
                  <b>{card.podcastTitle}</b>
                  <span>{card.episodeTitle}</span>
                </span>
                <span className="postcard-postmark" aria-hidden="true">XYZ<br />2026</span>
              </button>
              <div className="postcard-caption">
                <span>CONTRIBUTOR · {card.contributor}</span>
                <button
                  className={collected.includes(card.id) ? "collected" : ""}
                  onClick={() => toggleCollect(card.id)}
                  aria-label={collected.includes(card.id) ? "移出我的明信片" : "收藏这张明信片"}
                >
                  {collected.includes(card.id) ? "✓ 已收藏" : "＋ 收藏"}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span>空</span>
          <h3>这里还没有明信片</h3>
          <p>清空筛选，继续翻阅演示卡片。</p>
          <button
            onClick={() => {
              setQuery("");
              setTopic("全部");
              setShowCollected(false);
            }}
          >
            清空筛选
          </button>
        </div>
      )}

      <div className="postcard-credit">
        <span>ORIGINAL IDEA</span>
        <b>Kaia</b>
        <p>把一段值得记住的播客内容，收成一枚可以反复翻看的邮票 / 明信片。</p>
      </div>

      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setSelected(null)}>
          <section
            className="postcard-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="postcard-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
            style={{ "--accent": selected.accent } as React.CSSProperties}
          >
            <button className="modal-close" onClick={() => setSelected(null)} aria-label="关闭明信片">
              ×
            </button>
            <div className={"postcard-flip" + (side === "back" ? " is-flipped" : "")}>
              <div className="postcard-flip-inner">
                <div className="postcard-modal-side postcard-modal-front">
                  <span className="postcard-topline">
                    <b>{selected.issue}</b>
                    <i>DEMO COPY · {selected.topic}</i>
                  </span>
                  <blockquote id="postcard-modal-title">“{selected.excerpt}”</blockquote>
                  <span className="postcard-postmark large" aria-hidden="true">XYZ<br />2026</span>
                </div>
                <div className="postcard-modal-side postcard-modal-back">
                  <div className="postcard-address">
                    <p className="eyebrow">FROM THE PODCAST</p>
                    <h3>{selected.podcastTitle}</h3>
                    <p>{selected.episodeTitle}</p>
                    {selected.timestamp && <b>时间戳 · {selected.timestamp}</b>}
                  </div>
                  <div className="postcard-message">
                    <p>{selected.context}</p>
                    <span>CONTRIBUTOR</span>
                    <b>{selected.contributor}</b>
                  </div>
                </div>
              </div>
            </div>
            <div className="postcard-modal-actions">
              <button onClick={() => setSide((value) => value === "front" ? "back" : "front")}>
                {side === "front" ? "翻到背面看出处 ↻" : "翻回正面 ↻"}
              </button>
              <button
                className={collected.includes(selected.id) ? "is-collected" : ""}
                onClick={() => toggleCollect(selected.id)}
              >
                {collected.includes(selected.id) ? "✓ 已收藏" : "＋ 收藏这张"}
              </button>
              <a href={selected.url} target="_blank" rel="noreferrer">
                打开节目主页 ↗
              </a>
              <span>快捷键 F 翻面 · Esc 关闭</span>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
