import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl">
        MusicHub
      </h1>
      <p className="max-w-md text-lg text-neutral-400">
        A shared studio for musicians who record separately.
      </p>
      <Link
        href="/studios"
        className="rounded-full bg-neutral-100 px-6 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-white"
      >
        Continue as Maya
      </Link>
    </main>
  );
}
