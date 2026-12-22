"use client";

// After Preet's (@wickedmishra) "Alert drawer".

import { useId, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";

// Button, card and overlay move as one unit, so they share these. Leaving is quicker than arriving.
const ease = [0.32, 0.72, 0, 1] as const;
const enter = { duration: 0.3, ease };
const exit = { duration: 0.2, ease };

const button =
  "h-[45px] cursor-pointer rounded-full text-[15px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

export default function AlertDrawer() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative h-[540px] w-full overflow-hidden bg-white" onKeyDown={(e) => e.key === "Escape" && close()}>
        <AnimatePresence>
          {open && (
            <motion.div
              key="overlay"
              aria-hidden
              className="absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: enter }}
              exit={{ opacity: 0, transition: exit }}
              onClick={close}
            />
          )}

          {open && (
            <motion.div
              key="card"
              role="alertdialog"
              aria-labelledby={`${id}title`}
              aria-describedby={`${id}body`}
              className="absolute bottom-[27px] left-1/2 -ml-[175px] w-[350px] origin-bottom bg-white px-[22px] pb-[18px] pt-6 text-left shadow-[0_16px_48px_rgba(0,0,0,0.16)]"
              style={{ borderRadius: 32 }}
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: enter }}
              exit={{ opacity: 0, y: 24, scale: 0.97, transition: exit }}
            >
              <svg viewBox="0 0 38 38" className="size-[38px]" fill="none" stroke="#ff5a5f" strokeWidth="3" strokeLinecap="round" aria-hidden>
                <circle cx="19" cy="19" r="17.5" />
                <path d="M19 11v10M19 27v.01" />
              </svg>
              <button
                type="button"
                aria-label="Close"
                autoFocus
                onClick={close}
                className="absolute right-[22px] top-6 grid size-[26px] cursor-pointer place-items-center rounded-full bg-[#f4f4f5] text-[#8a8a8e] outline-none focus-visible:ring-2 focus-visible:ring-black/20"
              >
                <svg viewBox="0 0 10 10" className="size-2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="m1.5 1.5 7 7m0-7-7 7" />
                </svg>
              </button>
              <h3 id={`${id}title`} className="mt-5 text-xl font-semibold leading-[26px] text-[#222]">
                Are you sure?
              </h3>
              <p id={`${id}body`} className="mt-3 max-w-[278px] text-sm leading-[22px] text-[#999]">
                You haven’t backed up your wallet yet. If you remove it, you could lose access forever. We suggest tapping
                Cancel and backing up your wallet first with a valid recovery method.
              </p>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={close}
                className={`${button} mt-[35px] block w-[145px] bg-[#e6e7e9] text-[#222] focus-visible:ring-black/30`}
              >
                Cancel
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* One button for both states, so it changes shape instead of handing off to a copy. */}
        <motion.button
          ref={trigger}
          layout
          layoutDependency={open}
          type="button"
          onClick={() => (open ? close() : setOpen(true))}
          whileTap={{ scale: 0.97 }}
          transition={{ layout: open ? enter : exit }}
          className={`${button} absolute bottom-[45px] left-1/2 bg-[#ff2e34] text-white focus-visible:ring-[#ff2e34] ${
            open ? "ml-2 w-[145px]" : "-ml-[126px] w-[252px]"
          }`}
          style={{ borderRadius: 999 }}
        >
          <motion.span layout="position" transition={{ layout: open ? enter : exit }} className="block">
            Continue
          </motion.span>
        </motion.button>
      </div>
    </MotionConfig>
  );
}
