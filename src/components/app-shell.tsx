import Link from "next/link";
import { type ReactNode } from "react";

import { maya } from "~/lib/musicians";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-20 flex-col items-center gap-6 border-r border-neutral-800 bg-neutral-900 px-2 py-6">
        <Link
          href="/"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-lg font-black text-neutral-950"
          aria-label="MusicHub home"
        >
          M
        </Link>
        <nav aria-label="Main">
          <Link
            href="/studios"
            className="rounded-lg px-2 py-1 text-xs font-medium text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100"
          >
            My Studios
          </Link>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end border-b border-neutral-800 px-6 py-4">
          <div className="text-right">
            <p className="text-xs text-neutral-500">Active musician</p>
            <p className="text-sm font-medium">{maya.name}</p>
          </div>
        </header>

        <main className="flex-1 px-6 py-10 sm:px-10">{children}</main>
      </div>
    </div>
  );
}
