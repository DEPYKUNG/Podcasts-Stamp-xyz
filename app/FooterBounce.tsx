"use client";

import { useEffect, useRef } from "react";

export default function FooterBounce() {
  const triggerRef = useRef<HTMLDivElement>(null);
  const runningRef = useRef(false);

  useEffect(() => {
    const trigger = triggerRef.current;
    const footer = document.getElementById("site-footer");
    if (!trigger || !footer) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let returnTimer = 0;
    let resetTimer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || runningRef.current) return;
      runningRef.current = true;
      footer.classList.add("is-bouncing");
      returnTimer = window.setTimeout(() => {
        footer.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "end" });
        resetTimer = window.setTimeout(() => {
          footer.classList.remove("is-bouncing");
          runningRef.current = false;
        }, reduceMotion ? 80 : 620);
      }, reduceMotion ? 120 : 900);
    }, { rootMargin: "0px 0px -10%", threshold: 0.5 });

    observer.observe(trigger);
    return () => {
      observer.disconnect();
      window.clearTimeout(returnTimer);
      window.clearTimeout(resetTimer);
      footer.classList.remove("is-bouncing");
    };
  }, []);

  return <div ref={triggerRef} className="footer-bounce-trigger" aria-hidden="true" />;
}
