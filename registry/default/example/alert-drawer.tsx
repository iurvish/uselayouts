"use client";

// After Preet's (@wickedmishra) "Alert drawer".

import { useEffect, useId, useRef, useState } from "react";
import { MotionConfig, motion } from "motion/react";

// Button and card share these springs. Leaving is a little quicker and calmer than arriving.
const enter = { type: "spring", visualDuration: 0.45, bounce: 0.38 } as const;
const exit = { type: "spring", visualDuration: 0.35, bounce: 0.2 } as const;
// Opacity never bounces.
const fade = { duration: 0.2, ease: "easeOut" } as const;

// The card and overlay stay mounted and move between these, so a click mid-animation
// turns them around from wherever they are instead of starting again.
const overlay = {
  open: { opacity: 1, transition: fade },
  closed: { opacity: 0, transition: fade },
};
const card = {
  open: { opacity: 1, y: 0, scale: 1, transition: { ...enter, opacity: fade } },
  closed: { opacity: 0, y: 56, scale: 0.86, transition: { ...exit, opacity: fade } },
};
// Waits a beat on the way in so Continue has shrunk out of its way.
const cancel = {
  open: { opacity: 1, transition: { ...fade, delay: 0.1 } },
  closed: { opacity: 0, transition: fade },
};

const button =
  "h-[45px] cursor-pointer rounded-full text-[15px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

export default function AlertDrawer() {
  const [open, setOpen] = useState(false);
  // Keeps the button above the overlay while that is still fading out.
  const [fading, setFading] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const id = useId();
  const state = open ? "open" : "closed";

  useEffect(() => {
    if (open) dismiss.current?.focus({ preventScroll: true });
  }, [open]);

  const close = () => {
    if (!open) return;
    setFading(true);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative h-[540px] w-full overflow-hidden bg-white dark:bg-transparent" onKeyDown={(e) => e.key === "Escape" && close()}>
        <motion.div
          aria-hidden
          className={`fixed inset-0 z-[200] bg-black/40 dark:bg-black/60 ${open ? "" : "pointer-events-none"}`}
          variants={overlay}
          initial={false}
          animate={state}
          onAnimationComplete={(done) => done === "closed" && setFading(false)}
          onClick={close}
        />

        <motion.div
          role="alertdialog"
          aria-labelledby={`${id}title`}
          aria-describedby={`${id}body`}
          // Closed, it is invisible and must not take focus or clicks.
          inert={!open}
          className="absolute z-[201] bottom-[27px] left-1/2 -ml-[175px] w-[350px] origin-bottom bg-white dark:bg-[#222327] dark:ring-1 dark:ring-white/10 px-[22px] pb-[18px] pt-6 text-left shadow-[0_16px_48px_rgba(0,0,0,0.16)]"
          style={{ borderRadius: 32 }}
          variants={card}
          initial={false}
          animate={state}
        >
          <svg viewBox="0 0 38 38" className="size-[38px]" fill="none" stroke="#ff5a5f" strokeWidth="3" strokeLinecap="round" aria-hidden>
            <circle cx="19" cy="19" r="17.5" />
            <path d="M19 11v10M19 27v.01" />
          </svg>
          <button
            type="button"
            aria-label="Close"
            ref={dismiss}
            onClick={close}
            className="absolute right-[22px] top-6 grid size-[26px] cursor-pointer place-items-center rounded-full bg-[#f4f4f5] text-[#8a8a8e] outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:bg-white/10 dark:text-[#a1a1aa] dark:focus-visible:ring-white/30"
          >
            <svg viewBox="0 0 10 10" className="size-2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="m1.5 1.5 7 7m0-7-7 7" />
            </svg>
          </button>
          <h3 id={`${id}title`} className="mt-5 text-xl font-semibold leading-[26px] text-[#222] dark:text-[#f4f4f5]">
            Are you sure?
          </h3>
          <p id={`${id}body`} className="mt-3 max-w-[278px] text-sm leading-[22px] text-[#999] dark:text-[#9b9ca4]">
            You haven’t backed up your wallet yet. If you remove it, you could lose access forever. We suggest tapping
            Cancel and backing up your wallet first with a valid recovery method.
          </p>
          <motion.button
            type="button"
            variants={cancel}
            whileTap={{ scale: 0.97 }}
            onClick={close}
            className={`${button} mt-[35px] block w-[145px] bg-[#e6e7e9] text-[#222] focus-visible:ring-black/30 dark:bg-[#36373e] dark:text-[#f4f4f5] dark:focus-visible:ring-white/30 dark:focus-visible:ring-offset-[#222327]`}
          >
            Cancel
          </motion.button>
        </motion.div>

        {/* One button for both states, so it changes shape instead of handing off to a copy.
            Width and x are animated for real: a scaled layout animation would squash the pill and its label. */}
        <motion.button
          ref={trigger}
          type="button"
          onClick={() => {
            if (open) return close();
            setOpen(true);
          }}
          initial={false}
          animate={{ width: open ? 145 : 252, x: open ? 8 : -126 }}
          whileTap={{ scale: 0.97 }}
          transition={open ? enter : exit}
          className={`${button} ${open || fading ? "z-[202]" : ""} absolute bottom-[45px] left-1/2 whitespace-nowrap bg-[#ff2e34] text-white focus-visible:ring-[#ff2e34] dark:focus-visible:ring-offset-[#222327]`}
        >
          Continue
        </motion.button>
      </div>
    </MotionConfig>
  );
}
