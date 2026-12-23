"use client";

/* Gallery of recently added components.
 *
 * globals.css puts the DARK token set on :root and makes light opt-in via .light,
 * so a panel showing a token-themed component must declare which theme it is in —
 * otherwise `text-foreground` resolves to white and disappears on a white panel. */
import { DynamicProfilePill } from "@/registry/default/example/app-profile";
import LeatherCardWallet from "@/registry/default/example/card-wallet";
import FloatingCapsuleDock from "@/registry/default/example/floating-capsule-dock";
import InviteFriendCard from "@/registry/default/example/invite-friend-card";
import ProCard from "@/registry/default/example/pro-card";
import StretchyButton from "@/registry/default/example/stretchy-button";
import TaskCard from "@/registry/default/example/task-card";
import WheelDatePicker from "@/registry/default/example/wheel-date-picker";
import FlowerMenu from "@/registry/default/example/flower-menu";
import MemoryCardStack from "@/registry/default/example/memory-card-stack";
import Paywall from "@/registry/default/example/paywall";
import Slider from "@/registry/default/example/slider";
import AlertDrawer from "./alert-drawer";
import GraphSlider from "./graph-slider";
import PaddingGlobal from "./padding-global";
import SwipeFavorite from "./swipe-favorite";
import TransactionStatus from "./transaction-status";

type Item = {
  name: string;
  note: string;
  theme: "light" | "dark";
  flush?: boolean;
  /** Extra room for components that open a panel, which the frame would otherwise clip. */
  tall?: boolean;
  /** Replaces the frame's default background. */
  surface?: string;
  render: () => React.ReactNode;
};

const ITEMS: Item[] = [
  {
    name: "Graph Slider",
    note: "Move across the graph to scrub through time. After Rauno Freiberg.",
    theme: "light",
    render: () => <GraphSlider />,
  },
  {
    name: "Transaction Status",
    note: "Loops between analyzing and safe. After Lochie Axon.",
    theme: "light",
    render: () => <TransactionStatus />,
  },
  {
    name: "Alert Drawer",
    note: "Press Continue. After Preet (@wickedmishra).",
    theme: "light",
    flush: true,
    render: () => <AlertDrawer />,
  },
  {
    name: "Swipe to Favourite",
    note: "Drag a row to the right and let go. After family.co.",
    theme: "light",
    render: () => <SwipeFavorite />,
  },
  {
    name: "App Profile",
    note: "Open the profile pill to see the bio and social links.",
    theme: "light",
    tall: true,
    surface: "bg-[#f4f4f5]",
    // The default export is a full-screen page, so only the pill is used here.
    render: () => <DynamicProfilePill />,
  },
  {
    name: "Card Wallet",
    note: "Pull a card out of the leather sleeve.",
    theme: "light",
    render: () => <LeatherCardWallet />,
  },
  {
    name: "Floating Capsule Dock",
    note: "Hover across the dock and click an item.",
    theme: "light",
    tall: true,
    render: () => <FloatingCapsuleDock />,
  },
  {
    name: "Invite Friend Card",
    note: "Step through the invite form.",
    theme: "light",
    tall: true,
    render: () => <InviteFriendCard />,
  },
  {
    name: "Task Card",
    note: "Check off tasks and change the priority or status.",
    theme: "light",
    tall: true,
    render: () => <TaskCard />,
  },
  {
    name: "Stretchy Button",
    note: "Drag the button to stretch it; release to let the spring snap it back.",
    theme: "light",
    // fullInterface would capture drags across the whole page and fight its neighbours here.
    render: () => <StretchyButton fullInterface={false} />,
  },
  {
    name: "Wheel Date Picker",
    note: "Flick a column to glide through detents. Shown on the dark token set.",
    theme: "dark",
    render: () => <WheelDatePicker />,
  },
  {
    name: "Padding Global",
    note: "Hover the card: the notch corners round in and the arrow rotates.",
    theme: "light",
    flush: true,
    render: () => <PaddingGlobal />,
  },
  {
    name: "Pro Card",
    note: "Press the hero to re-trigger the liquid wordmark.",
    theme: "light",
    // standalone would impose its own full-screen backdrop over the gallery.
    render: () => <ProCard standalone={false} showReplay={false} />,
  },
  {
    name: "Flower Menu",
    note: "Press the plus: ten satellites bloom outward on a stagger and the plus turns into a cross.",
    theme: "light",
    // Brings its own 420px panel and parchment background.
    flush: true,
    render: () => <FlowerMenu />,
  },
  {
    name: "Memory Card Stack",
    note: "Page through the stack, or expand a card. Themed off the shadcn tokens.",
    theme: "light",
    render: () => <MemoryCardStack />,
  },
  {
    name: "Paywall",
    note: "Switch plans on the segmented control and the price rolls over to match.",
    theme: "light",
    render: () => <Paywall />,
  },
  {
    name: "Slider",
    note: "Drag across the bar: the two shares track the pointer 1:1 and the brighter side is whichever is ahead.",
    theme: "light",
    render: () => <Slider />,
  },
];

export default function ExperimentsPage() {
  return (
    <main className="light min-h-dvh w-full bg-white px-6 py-16">
      <header className="mx-auto mb-16 max-w-5xl">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Experiments</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Recently added components.
        </p>
      </header>

      <div className="mx-auto flex max-w-5xl flex-col gap-16">
        {ITEMS.map((item) => (
          <section key={item.name}>
            <div className="mb-4 flex flex-col gap-1">
              <h2 className="text-sm font-medium text-neutral-900">{item.name}</h2>
              <p className="text-sm text-neutral-500">{item.note}</p>
            </div>
            <div
              className={[
                item.theme,
                "grid place-items-center overflow-hidden rounded-2xl",
                item.tall ? "min-h-[36rem]" : "min-h-80",
                item.flush ? "" : "p-10",
                item.theme === "dark"
                  ? "bg-background shadow-[0_0_0_1px_rgb(255_255_255/0.08)]"
                  : (item.surface ?? "bg-neutral-50 shadow-[0_0_0_1px_rgb(0_0_0/0.06)]"),
              ].join(" ")}
            >
              {item.render()}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
