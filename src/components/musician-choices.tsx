"use client";

import Link from "next/link";

import { primaryButtonClass } from "~/lib/button-styles";
import { musicians } from "~/lib/musicians";
import { useStudioStore } from "~/lib/studio-store";

export function MusicianChoices({ href = "/studios" }: { href?: string }) {
  const { chooseMusician } = useStudioStore();

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {musicians.map((musician) => (
        <Link
          key={musician.id}
          href={href}
          onClick={() => chooseMusician(musician)}
          className={primaryButtonClass}
        >
          Continue as {musician.name}
        </Link>
      ))}
    </div>
  );
}

export function ChooseMusician({
  message,
  href,
}: {
  message: string;
  href?: string;
}) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Choose a musician</h1>
      <p className="text-sm text-neutral-400">{message}</p>
      <MusicianChoices href={href} />
    </div>
  );
}
