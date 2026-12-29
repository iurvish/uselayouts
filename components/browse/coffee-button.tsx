import { cn } from "@/lib/utils";

const COFFEE_URL = "https://buymeacoffee.com/iurvish";

/** Hidden for now. Set to true to bring the badge back on browse and open pages. */
const SHOW_COFFEE_BUTTON: boolean = false;

export function CoffeeButton() {
  if (!SHOW_COFFEE_BUTTON) return null;

  return (
    <a
      href={COFFEE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "pointer-events-auto block rounded-lg",
        "transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the official badge, served by Buy Me a Coffee */}
      <img
        src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png"
        alt="Buy me a coffee"
        width={160}
        height={45}
        className="h-10 w-auto md:h-[45px]"
      />
    </a>
  );
}
