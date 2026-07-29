"use client";

import { useEffect, useRef, useState } from "react";

export default function FooterSpiral() {
  const rootRef = useRef<HTMLDivElement>(null);
  const runningRef = useRef(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const footer = document.getElementById("site-footer");
    if (!root || !footer) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let returnTimer = 0;
    let resetTimer = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || runningRef.current) return;
        runningRef.current = true;
        setVisible(true);

        returnTimer = window.setTimeout(() => {
          footer.scrollIntoView({
            behavior: reduceMotion ? "auto" : "smooth",
            block: "end",
          });

          resetTimer = window.setTimeout(() => {
            setVisible(false);
            runningRef.current = false;
          }, reduceMotion ? 80 : 620);
        }, reduceMotion ? 320 : 4300);
      },
      { rootMargin: "0px 0px -18%", threshold: 0.36 },
    );

    observer.observe(root);
    return () => {
      observer.disconnect();
      window.clearTimeout(returnTimer);
      window.clearTimeout(resetTimer);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={`footer-spiral${visible ? " is-visible" : ""}`}
      aria-hidden="true"
    >
      <svg viewBox="-20 -30 680 580" role="presentation">
        <path
          className="footer-spiral__track"
          pathLength="1"
          d="M326 252c0-20-16-36-36-36s-36 16-36 36 16 36 36 36c51 0 92-41 92-92s-41-92-92-92c-84 0-152 68-152 152s68 152 152 152c118 0 214-96 214-214S412-20 294-20C142-20 18 103 18 255s124 276 276 276c79 0 151-33 205-85"
        />
        <path
          className="footer-spiral__arrow"
          pathLength="1"
          d="M468 434l31 12-18 28"
        />
        <circle className="footer-spiral__node footer-spiral__node--one" cx="290" cy="104" r="7" />
        <circle className="footer-spiral__node footer-spiral__node--two" cx="138" cy="256" r="7" />
        <circle className="footer-spiral__node footer-spiral__node--three" cx="294" cy="408" r="7" />
      </svg>
    </div>
  );
}
