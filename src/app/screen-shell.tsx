import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/auth/actions";
import { MenuToggle } from "./menu-toggle";
import { MuteToggle } from "./mute-toggle";
import { Starburst } from "./starburst";

/** A destination in the menu. */
type MenuItem = "today" | "stats" | "calendar" | "settings";

// The items are centred on one line, and each is tilted about its own centre
// at its own angle, so that the stack looks thrown down without drifting off
// that line.
const MENU_ITEMS: { item: MenuItem; href: string; label: string; tilt: string }[] = [
  { item: "today", href: "/", label: "Today", tilt: "-rotate-6" },
  { item: "stats", href: "/stats", label: "Stats", tilt: "-rotate-2" },
  { item: "calendar", href: "/calendar", label: "Calendar", tilt: "-rotate-[9deg]" },
  { item: "settings", href: "/settings", label: "Settings", tilt: "-rotate-3" },
];

/** The frame every screen behind the passphrase gate shares: the menu and the screen. */
export function ScreenShell({
  active,
  children,
}: {
  /** The menu item for the screen being shown. */
  active: MenuItem;
  children: ReactNode;
}) {
  // The frame is clipped, so that a lean or a shadow reaching past the edge
  // cannot scroll the page sideways.
  return (
    <div className="flex min-h-screen overflow-x-clip">
      <Menu active={active} />
      <main className="min-w-0 flex-1 py-10 pr-12 pl-10 xl:pl-16">{children}</main>
    </div>
  );
}

function Menu({ active }: { active: MenuItem }) {
  return (
    <aside data-nav-menu className="relative w-72 shrink-0 py-6 pr-8 pl-10 xl:w-96 xl:pl-14 menu-collapsed:w-32 menu-collapsed:px-3">
      {/*
        The black slab the menu sits on, leaning into the screen. Collapsed, it
        leans less, so that it stays under the whole of the narrow menu.
      */}
      <div
        aria-hidden
        className="absolute inset-y-0 -left-24 right-0 -z-10 origin-top -skew-x-6 border-r-8 border-paper bg-ink menu-collapsed:-skew-x-2"
      />

      <div className="flex justify-end gap-2 menu-collapsed:justify-start">
        <MuteToggle />
        <MenuToggle />
      </div>

      <p className="-rotate-6 font-comic text-5xl tracking-wide text-crimson menu-collapsed:hidden">
        Persona
      </p>

      <nav aria-label="Menu" className="mt-12 menu-collapsed:mt-8">
        <ul className="flex flex-col items-center gap-3">
          {MENU_ITEMS.map(({ item, href, label, tilt }) => (
            <li key={item} className={tilt}>
              <Link
                href={href}
                aria-current={item === active ? "page" : undefined}
                className={`relative inline-block -skew-x-12 px-4 font-display text-4xl uppercase leading-tight transition-transform duration-150 ease-snap focus:scale-108 motion-reduce:transition-none xl:text-5xl menu-collapsed:px-2 menu-collapsed:text-xl ${
                  item === active
                    ? "bg-paper text-ink shadow-[8px_8px_0_var(--color-crimson)] focus:bg-crimson focus:text-paper focus:shadow-[8px_8px_0_var(--color-paper)] focus:outline-none menu-collapsed:shadow-[4px_4px_0_var(--color-crimson)] menu-collapsed:focus:shadow-[4px_4px_0_var(--color-paper)]"
                    : "text-paper hover:bg-crimson focus:bg-crimson focus:outline-none"
                }`}
              >
                {item === active && (
                  <Starburst className="absolute top-1/2 -left-9 size-12 -translate-y-1/2 text-crimson menu-collapsed:hidden" />
                )}
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <form action={logout} className="mt-16 menu-collapsed:mt-8">
        <button type="submit" className="action menu-collapsed:px-2 menu-collapsed:text-base">
          Log out
        </button>
      </form>
    </aside>
  );
}
