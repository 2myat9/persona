import Link from "next/link";
import { logout } from "@/auth/actions";

export function SiteNav() {
  return (
    <>
      <h1 className="text-2xl font-bold">Persona</h1>
      <nav className="flex gap-4">
        <Link href="/" className="underline">
          Today
        </Link>
        <Link href="/stats" className="underline">
          Stats
        </Link>
        <Link href="/calendar" className="underline">
          Calendar
        </Link>
        <form action={logout}>
          <button type="submit" className="underline">
            Log out
          </button>
        </form>
      </nav>
    </>
  );
}
