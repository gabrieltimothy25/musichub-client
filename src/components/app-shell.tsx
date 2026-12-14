"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode } from "react";

import { secondaryButtonClass } from "~/lib/button-styles";
import { useStudioStore } from "~/lib/studio-store";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { activeMusician, clearActiveMusician } = useStudioStore();

  function switchMusician() {
    clearActiveMusician();
    router.push("/");
  }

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
        <nav aria-label="Main" className="flex flex-col items-center gap-3">
          {[
            { href: "/studios", label: "My Studios" },
            { href: "/musicians", label: "Musician directory" },
            { href: "/notifications", label: "Notifications" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-2 py-1 text-center text-xs font-medium text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-4 border-b border-neutral-800 px-6 py-4">
          {activeMusician ? (
            <>
              <div className="text-right">
                <p className="text-xs text-neutral-500">Active musician</p>
                <p className="text-sm font-medium">{activeMusician.name}</p>
              </div>
              <button
                type="button"
                onClick={switchMusician}
                className={secondaryButtonClass}
              >
                Switch musician
              </button>
            </>
          ) : null}
        </header>

        <main className="flex-1 px-6 py-10 sm:px-10">{children}</main>
      </div>
    </div>
  );
}
