"use client";

// After Rauno Freiberg's "Graph Slider" (rauno.me/craft/graph-slider).

import { useId, useLayoutEffect, useRef, useState } from "react";

const PATH =
  "M0 190H13L23 180L40 196H59L67 191L78 202L105 180L116 189L128 174L147 169L154 146L168 142L174 130L177 131L189 154L209 146L223 100L237 103L247 85L256 90L261 86L275 101L290 60L307 67L322 53H343L351 78H354L366 59";
const AREA = `${PATH}V212H0Z`;
const START = 7 * 60 + 34;
const RANGE = 61;

function formatTime(minutes: number) {
  const h = Math.floor(minutes / 60);
  return `${h}:${String(minutes % 60).padStart(2, "0")} AM`;
}

export default function GraphSlider() {
  const id = useId();
  const path = useRef<SVGPathElement>(null);
  const [progress, setProgress] = useState(1);
  const [x, setX] = useState(366);

  useLayoutEffect(() => {
    const el = path.current;
    if (el) setX(el.getPointAtLength(progress * el.getTotalLength()).x);
  }, [progress]);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setProgress(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)));
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Time"
      aria-valuemin={0}
      aria-valuemax={RANGE}
      aria-valuenow={Math.round(progress * RANGE)}
      aria-valuetext={formatTime(START + Math.round(progress * RANGE))}
      onPointerMove={move}
      onPointerDown={move}
      onKeyDown={(e) => {
        const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
        if (!step) return;
        e.preventDefault();
        setProgress((p) => Math.min(1, Math.max(0, p + step / RANGE)));
      }}
      className="relative [--area:#e8e8e8] [--area-active:#cce4fb] [--line:#c9c9c9] dark:[--area:#2e3037] dark:[--area-active:#0e3f6e] dark:[--line:#54565f] h-[217px] w-[366px] touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-[#0091ff]/40"
    >
      <div className="absolute inset-y-0 left-0 w-0" style={{ transform: `translateX(${x}px)` }}>
        <div className="absolute -left-px top-[10px] h-[207px] w-[2px] rounded-full bg-black/[0.09] dark:bg-white/[0.12]" />
        <div className="absolute top-0 flex h-6 -translate-x-1/2 items-center whitespace-nowrap rounded-full bg-[#e8e8e8] px-2.5 text-[13px] tabular-nums text-[#171717] dark:bg-[#2c2d33] dark:text-[#f4f4f5]">
          {formatTime(START + Math.round(progress * RANGE))}
        </div>
      </div>

      <svg width="366" height="213" viewBox="0 0 366 213" fill="none" className="absolute left-0 top-0 overflow-visible">
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="50" x2="0" y2="212" gradientUnits="userSpaceOnUse">
            <stop style={{ stopColor: "var(--area)" }} />
            <stop offset="1" style={{ stopColor: "var(--area)" }} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}b`} x1="0" y1="50" x2="0" y2="212" gradientUnits="userSpaceOnUse">
            <stop style={{ stopColor: "var(--area-active)" }} />
            <stop offset="1" style={{ stopColor: "var(--area-active)" }} stopOpacity="0" />
          </linearGradient>
        </defs>
        <g strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={AREA} fill={`url(#${id}g)`} />
          <path ref={path} d={PATH} style={{ stroke: "var(--line)" }} />
          <g style={{ clipPath: `inset(-10px ${366 - x}px -10px -10px)` }}>
            <path d={AREA} fill={`url(#${id}b)`} />
            <path d={PATH} stroke="#0091ff" />
          </g>
        </g>
      </svg>

      <div
        className="absolute left-0 top-0 size-[14px] rounded-full bg-[#0091ff] shadow-[0_0_0_2px_#fff,0_0_8px_2px_rgba(0,0,0,0.12)]"
        style={{ offsetPath: `path("${PATH}")`, offsetDistance: `${progress * 100}%`, offsetRotate: "0deg" }}
      />
    </div>
  );
}
