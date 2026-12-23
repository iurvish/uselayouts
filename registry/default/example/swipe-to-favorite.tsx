"use client";

// After the swipe-to-favourite detail on family.co, as shown by Lochie Axon.
// The price is simulated; the original uses live data.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useTransform } from "motion/react";

const REVEAL = 64;
// Corner radius of a row. The yellow reaches this far under it, so it fills the curve.
const RADIUS = 16;
const BADGE_MS = 700;

const star = "M8 1.6l1.9 4 4.4.5-3.3 3 .9 4.3L8 11.2l-3.9 2.2.9-4.3-3.3-3 4.4-.5z";

function Star({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" stroke="currentColor" strokeLinejoin="round">
      <path d={star} />
    </svg>
  );
}

const ethIcon = (
  <svg viewBox="0 0 44 44" className="size-11">
    <circle cx="22" cy="22" r="22" className="fill-[#1c1c1e] dark:fill-[#3a3b42]" />
    <path d="M22 9l8 13.3-8 4.7-8-4.7zM14 24.5l8 4.7 8-4.7L22 35z" fill="#fff" />
  </svg>
);

const usdcIcon = (
  <svg viewBox="0 0 44 44" className="size-11">
    <circle cx="22" cy="22" r="22" fill="#2775ca" />
    <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
      <path d="M17 9.5a13.5 13.5 0 0 0 0 25M27 9.5a13.5 13.5 0 0 1 0 25" />
      <path d="M26.5 18c-.6-1.8-2.3-2.8-4.5-2.8-2.6 0-4.4 1.3-4.4 3.3 0 4.6 9 2.4 9 7 0 2-1.9 3.3-4.6 3.3-2.3 0-4.1-1-4.7-2.9M22 12.5v2.7M22 28.8v2.7" />
    </g>
  </svg>
);

type RowProps = { icon: React.ReactNode; name: string; holding: string; value: string; change: string };

function Row({ icon, name, holding, value, change }: RowProps) {
  const x = useMotionValue(0);
  const panel = useTransform(x, (v) => (v > 0.5 ? v + RADIUS : 0));
  const [badge, setBadge] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const favorite = () => {
    clearTimeout(timer.current);
    setBadge(true);
    timer.current = setTimeout(() => setBadge(false), BADGE_MS);
  };

  return (
    <div className="relative h-[62px] overflow-hidden rounded-2xl">
      {/* The star never moves: the row slides off it. */}
      <motion.div
        aria-hidden
        className="absolute inset-y-0 left-0 overflow-hidden bg-[#fcb53b] text-white"
        style={{ width: panel }}
      >
        <Star className="absolute left-5 top-[19px] size-6" />
      </motion.div>

      <motion.div
        role="button"
        tabIndex={0}
        aria-label={`${name}: swipe right or press Enter to favourite`}
        drag="x"
        dragConstraints={{ left: 0, right: REVEAL }}
        dragElastic={{ left: 0, right: 0.15 }}
        dragMomentum={false}
        style={{ x }}
        onDragEnd={() => {
          if (x.get() > REVEAL * 0.6) favorite();
          animate(x, 0, { type: "spring", visualDuration: 0.22, bounce: 0 });
        }}
        onKeyDown={(e) => e.key === "Enter" && favorite()}
        className="relative flex h-full cursor-grab touch-pan-y select-none items-center gap-3 rounded-2xl bg-white px-2.5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/15 dark:bg-[#222327] dark:focus-visible:ring-white/25 active:cursor-grabbing"
      >
        <span className="relative shrink-0">
          {icon}
          <AnimatePresence>
            {badge && (
              <motion.span
                className="absolute -left-0.5 top-0 grid size-[18px] place-items-center rounded-full border-2 border-white dark:border-[#222327] bg-[#fbb13c] text-white"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={{ type: "spring", visualDuration: 0.3, bounce: 0.35 }}
              >
                <Star className="size-2.5" />
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        <span className="flex min-w-0 flex-1 flex-col text-left leading-5">
          <span className="text-base font-medium text-[#222] dark:text-[#f4f4f5]">{name}</span>
          <span className="text-sm text-[#999] dark:text-[#8b8c94]">{holding}</span>
        </span>
        <span className="flex flex-col text-right tabular-nums leading-5">
          <span className="text-base font-medium text-[#222] dark:text-[#f4f4f5]">{value}</span>
          <span className="text-sm text-[#34c759]">{change}</span>
        </span>
      </motion.div>
    </div>
  );
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const BASE = 2981.61;

export default function SwipeToFavorite() {
  const [price, setPrice] = useState(BASE);
  const current = useRef(BASE);

  useEffect(() => {
    let controls: ReturnType<typeof animate> | undefined;
    const timer = setInterval(() => {
      controls = animate(current.current, BASE + Math.random() * 6, {
        duration: 0.8,
        ease: "easeOut",
        onUpdate: (v) => {
          current.current = v;
          setPrice(v);
        },
      });
    }, 2500);
    return () => {
      clearInterval(timer);
      controls?.stop();
    };
  }, []);

  // 2.91% at 2,981.61, as in the recording.
  const change = (price / (BASE / 1.0291) - 1) * 100;

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-[370px] max-w-full rounded-[22px] bg-white p-3 shadow-[0_4px_24px_rgba(0,0,0,0.06)] dark:bg-[#222327] dark:ring-1 dark:ring-white/10">
        <Row icon={ethIcon} name="Ethereum" holding="1.54 ETH" value={usd.format(price)} change={`${change.toFixed(2)}%`} />
        <Row icon={usdcIcon} name="USDC" holding="41.00 USDC" value="$41.00" change="0.00%" />
      </div>
    </MotionConfig>
  );
}
