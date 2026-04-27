import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-start justify-center gap-8 px-6 py-16">
      <span className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600">
        Carousel Studio Foundation
      </span>
      <div className="space-y-4">
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900">
          Build carousel creatives with CE.SDK + OpenAI
        </h1>
        <p className="max-w-2xl text-zinc-600">
          This foundation ships a studio shell, AI endpoints, local project
          persistence, and export-ready workflows for your Canva-style app.
        </p>
      </div>
      <div className="flex gap-3">
        <Link
          href="/studio"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700"
        >
          Open Studio
        </Link>
        <a
          href="https://img.ly/docs/cesdk/nextjs/get-started/overview-e18f40/"
          target="_blank"
          rel="noreferrer"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
        >
          CE.SDK Docs
        </a>
      </div>
    </main>
  );
}
