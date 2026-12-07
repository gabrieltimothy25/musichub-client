import Link from "next/link";

import { studioCoverStyle, type Studio } from "~/lib/studios";

export function StudioCard({ studio }: { studio: Studio }) {
  return (
    <Link
      href={`/studios/${studio.id}`}
      className="group block overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900 transition hover:border-neutral-600"
    >
      <div
        role="img"
        aria-label={`${studio.title} cover`}
        className="aspect-square w-full"
        style={studioCoverStyle(studio.title)}
      />
      <div className="space-y-1 p-4">
        <h3 className="font-semibold text-neutral-100">{studio.title}</h3>
        {studio.description ? (
          <p className="line-clamp-2 text-sm text-neutral-400">
            {studio.description}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
