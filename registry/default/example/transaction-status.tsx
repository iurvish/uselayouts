"use client";

// After Lochie Axon's "Analyzing Transaction" → "Transaction Safe" micro animation.

import { useEffect, useRef, useState } from "react";
import { Figtree } from "next/font/google";
import { AnimatePresence, MotionConfig, motion } from "motion/react";

const font = Figtree({ subsets: ["latin"], weight: ["600"], display: "swap" });

const HOLD = 1750;
const WORDS = ["Analyzing", "Transaction", "Safe"];
// Matches the gap-[6px] between the words.
const SPACE = 6;
// Left padding + icon + icon gap, and right padding.
const LEAD = 28 + 32 + 14;
const TRAIL = 34;

// Timed from the recording: a 0.3s slide, the old word gone early, the new one arriving late.
const move = { duration: 0.3, ease: [0.3, 0, 0.2, 1] } as const;
const fadeIn = { duration: 0.14, delay: 0.08, ease: "linear" } as const;
const fadeOut = { duration: 0.11, ease: "linear" } as const;

export default function TransactionStatus() {
  const [safe, setSafe] = useState(true);
  const [widths, setWidths] = useState<number[]>();
  const words = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const measure = () => setWidths(words.current.map((el) => el?.getBoundingClientRect().width ?? 0));
    const observer = new ResizeObserver(measure);
    words.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setSafe((s) => !s), HOLD);
    return () => clearTimeout(timer);
  }, [safe]);

  const [analyzing = 0, transaction = 0, done = 0] = widths ?? [];
  const text = safe ? transaction + SPACE + done : analyzing + SPACE + transaction;

  return (
    <MotionConfig transition={move} reducedMotion="user">
      {/* Off-screen copies that stay mounted, so a late font load is measured too. */}
      <div aria-hidden className={`${font.className} invisible absolute left-0 top-0 whitespace-nowrap text-[29px] leading-none`}>
        {WORDS.map((word, i) => (
          <span
            key={word}
            ref={(el) => {
              words.current[i] = el;
            }}
            className="inline-block"
          >
            {word}
          </span>
        ))}
      </div>
      <motion.div
        // Remount once the words are measured, so the first frame does not animate from zero.
        key={widths ? "ready" : "measuring"}
        role="status"
        aria-label={safe ? "Transaction Safe" : "Analyzing Transaction"}
        className={`${font.className} relative h-[76px] rounded-full text-[29px] leading-none transition-colors delay-50 duration-150 ease-linear ${
          safe
            ? "bg-[#b8f5e4] text-[#00c781] dark:bg-[#0d3b2e] dark:text-[#2fe0a0]"
            : "bg-[#d3f4fe] text-[#00b2f5] dark:bg-[#0b3344] dark:text-[#3cc8ff]"
        } ${widths ? "" : "invisible"}`}
        initial={false}
        animate={{ width: LEAD + text + TRAIL }}
        transition={{ width: move }}
      >
        <span className="absolute left-[28px] top-[22px] size-8">
          <AnimatePresence initial={false}>
            <motion.span
              key={safe ? "check" : "spinner"}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1, transition: fadeIn }}
              exit={{ opacity: 0, scale: 0.6, transition: fadeOut }}
            >
              {safe ? (
                <svg viewBox="0 0 32 32" className="size-8">
                  <circle cx="16" cy="16" r="16" fill="currentColor" />
                  <path d="m9.5 16.5 4.5 4.5 8.5-9" fill="none" className="stroke-white dark:stroke-[#0d3b2e]" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 32 32" className="size-8 animate-spin [animation-duration:450ms]" fill="none" stroke="currentColor" strokeWidth="4.5">
                  <circle cx="16" cy="16" r="13" opacity="0.3" />
                  <path d="M16 3a13 13 0 0 1 13 13" strokeLinecap="round" />
                </svg>
              )}
            </motion.span>
          </AnimatePresence>
        </span>

        {/* All three words sit on one line that slides as a unit, so they can never cross. */}
        <motion.span
          aria-hidden
          className="absolute top-[23px] flex gap-[6px] whitespace-nowrap"
          style={{ left: LEAD }}
          initial={false}
          animate={{ x: safe ? -(analyzing + SPACE) : 0 }}
        >
          {WORDS.map((word, i) => {
            const visible = i === 1 || (i === 0 ? !safe : safe);
            return (
              <motion.span
                key={word}
                initial={false}
                animate={{ opacity: visible ? 1 : 0 }}
                transition={visible ? fadeIn : fadeOut}
              >
                {word}
              </motion.span>
            );
          })}
        </motion.span>
      </motion.div>
    </MotionConfig>
  );
}
