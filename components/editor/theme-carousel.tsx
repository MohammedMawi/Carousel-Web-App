"use client";

import { useEffect, useRef } from "react";
import type { StarterTemplate } from "@/lib/templates/starter-template";

type ThemeCarouselProps = {
  templates: StarterTemplate[];
  selectedTemplateId: string;
  onSelect: (templateId: string) => void;
  onEdit: (templateId: string) => void;
  onCreateNew: () => void;
};

export function ThemeCarousel({
  templates,
  selectedTemplateId,
  onSelect,
  onEdit,
  onCreateNew,
}: ThemeCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ left: 0, behavior: "auto" });
  }, [templates.length]);

  const scrollBy = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const amount = Math.min(280, el.clientWidth * 0.6) * direction;
    el.scrollBy({ left: amount, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <p className="mb-2 text-sm font-medium text-[var(--cs-text)]">Theme</p>

      <div className="grid grid-cols-[auto_1fr_auto] items-start gap-1">
        <button
          type="button"
          aria-label="Scroll themes left"
          onClick={() => scrollBy(-1)}
          className="mt-12 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--cs-border)] bg-white text-[var(--cs-muted)] shadow-sm hover:bg-[var(--cs-surface-soft)]"
        >
          ‹
        </button>

        <div
          ref={scrollerRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth py-1 [scrollbar-width:thin]"
        >
          <button
            type="button"
            onClick={onCreateNew}
            className="group flex w-[104px] flex-shrink-0 snap-start flex-col gap-1.5 text-left transition hover:opacity-100"
          >
            <div className="relative h-[132px] w-full overflow-hidden rounded-2xl border-2 border-[var(--cs-border)] bg-[var(--cs-surface-soft)] shadow-sm transition group-hover:border-[var(--cs-primary)]/35">
              <div className="flex h-full items-center justify-center">
                <span className="text-6xl font-light leading-none text-[var(--cs-primary)]">+</span>
              </div>
            </div>
            <span className="line-clamp-1 px-0.5 text-center text-[11px] font-medium text-[var(--cs-muted)]">
              Create Theme
            </span>
          </button>

          {templates.map((template) => {
            const [bg, text, accent] = template.scene.colors;
            const active = template.id === selectedTemplateId;
            return (
              <div
                key={template.id}
                className={`group relative flex w-[104px] flex-shrink-0 snap-start flex-col gap-1.5 text-left transition ${
                  active ? "opacity-100" : "opacity-90 hover:opacity-100"
                }`}
              >
                <button
                  type="button"
                  aria-label={`Edit ${template.title}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    onEdit(template.id);
                  }}
                  className="absolute right-1.5 top-1.5 z-10 rounded-md border border-[var(--cs-border)] bg-white/95 px-1.5 py-0.5 text-[10px] font-medium text-[var(--cs-text)] opacity-0 shadow-sm transition group-hover:opacity-100 hover:bg-white"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onSelect(template.id)}
                  className="w-full text-left"
                >
                <div
                  className={`relative h-[132px] w-full overflow-hidden rounded-2xl border-2 shadow-sm transition ${
                    active
                      ? "border-[var(--cs-primary)] ring-2 ring-[var(--cs-primary)]/25"
                      : "border-[var(--cs-border)] group-hover:border-[var(--cs-primary)]/30"
                  }`}
                  style={{ backgroundColor: bg }}
                >
                  <div className="flex h-full flex-col p-2.5 pt-3">
                    <div
                      className="mb-2 h-1 w-10 rounded-full"
                      style={{ backgroundColor: accent }}
                    />
                    <p
                      className="line-clamp-2 text-[9px] font-semibold leading-tight"
                      style={{ color: text }}
                    >
                      {template.scene.headline}
                    </p>
                    <p
                      className="mt-1 line-clamp-3 text-[7px] leading-snug opacity-90"
                      style={{ color: text }}
                    >
                      {template.scene.body}
                    </p>
                  </div>
                </div>
                <span
                  className={`line-clamp-1 px-0.5 text-center text-[11px] font-medium ${
                    active ? "text-[var(--cs-primary)]" : "text-[var(--cs-muted)]"
                  }`}
                >
                  {template.title}
                </span>
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          aria-label="Scroll themes right"
          onClick={() => scrollBy(1)}
          className="mt-12 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--cs-border)] bg-white text-[var(--cs-muted)] shadow-sm hover:bg-[var(--cs-surface-soft)]"
        >
          ›
        </button>
      </div>
    </div>
  );
}
