"use client";

import { useEffect, useRef } from "react";

export function BriefingLayout({ children }: { children: React.ReactNode }) {
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = grid.current;
    const column = root?.querySelector<HTMLElement>("[data-missing-column]");
    const details = root?.querySelector<HTMLDetailsElement>("details");
    if (!root || !column || !details) return;

    let closedHeight = 0;
    const measure = () => {
      if (!details.open) closedHeight = column.getBoundingClientRect().height;
    };
    const observer = new ResizeObserver(measure);
    observer.observe(column);
    measure();
    const toggle = () => {
      if (details.open && window.matchMedia("(min-width: 48rem)").matches && closedHeight) {
        column.style.alignSelf = "start";
        column.style.minHeight = `${closedHeight}px`;
      } else {
        column.style.alignSelf = "";
        column.style.minHeight = "";
      }
    };
    const resize = () => {
      if (!window.matchMedia("(min-width: 48rem)").matches) {
        column.style.alignSelf = "";
        column.style.minHeight = "";
      } else if (details.open) toggle();
    };
    details.addEventListener("toggle", toggle);
    window.addEventListener("resize", resize);
    return () => {
      observer.disconnect();
      details.removeEventListener("toggle", toggle);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <div ref={grid} className="grid items-stretch gap-5 md:grid-cols-[minmax(0,1fr)_minmax(250px,300px)]">{children}</div>;
}
