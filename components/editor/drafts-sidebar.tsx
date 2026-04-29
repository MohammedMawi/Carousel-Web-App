"use client";

import { useEffect, useMemo, useState } from "react";
import type { DraftSnapshot } from "@/lib/drafts/storage";
import { STARTER_TEMPLATES } from "@/lib/templates/starter-template";

type DraftsSidebarProps = {
  isOpen: boolean;
  drafts: DraftSnapshot[];
  activeDraftId: string | null;
  onClose: () => void;
  onLoad: (draftId: string) => void;
  onDelete: (draftId: string) => void;
  onRename: (draftId: string, title: string) => void;
  onOverwriteDraft: (draftId: string) => void;
  onSaveNew: () => void;
};

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown update time";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function DraftsSidebar({
  isOpen,
  drafts,
  activeDraftId,
  onClose,
  onLoad,
  onDelete,
  onRename,
  onOverwriteDraft,
  onSaveNew,
}: DraftsSidebarProps) {
  const [openMenuDraftId, setOpenMenuDraftId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    type: "delete" | "overwrite";
    draftId: string;
    draftTitle: string;
  } | null>(null);

  const confirmCopy = useMemo(() => {
    if (!confirmState) return null;
    if (confirmState.type === "delete") {
      return {
        title: "Delete draft?",
        description: `This will permanently delete "${confirmState.draftTitle}".`,
        actionLabel: "Delete Draft",
        actionClass: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
      };
    }
    return {
      title: "Overwrite this draft from canvas?",
      description: `This will replace "${confirmState.draftTitle}" with the carousel currently on the canvas.`,
      actionLabel: "Overwrite from Canvas",
      actionClass: "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100",
    };
  }, [confirmState]);

  useEffect(() => {
    if (!openMenuDraftId) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-draft-menu-root='true']")) return;
      setOpenMenuDraftId(null);
    };

    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [openMenuDraftId]);

  return (
    <div
      className={`fixed inset-0 z-40 transition ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        onClick={onClose}
        className={`absolute inset-0 bg-black/20 transition ${isOpen ? "opacity-100" : "opacity-0"}`}
        aria-label="Close drafts sidebar"
      />

      <aside
        className={`absolute right-0 top-0 h-full w-full max-w-md border-l border-zinc-200 bg-white p-4 shadow-xl transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900">Load Drafts</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
          >
            Close
          </button>
        </div>

        <div className="mb-3 flex gap-2">
          <button
            type="button"
            onClick={onSaveNew}
            className="rounded-xl bg-[#7c3aed] px-3 py-2 text-xs font-semibold text-white hover:opacity-95"
          >
            Save as New
          </button>
        </div>

        <div className="h-[calc(100%-98px)] space-y-2 overflow-y-auto pr-1">
          {drafts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-zinc-300 p-3 text-sm text-zinc-500">
              No saved drafts yet. Save one to build your history.
            </p>
          ) : (
            drafts.map((draft) => {
              const templateTitle =
                STARTER_TEMPLATES.find((template) => template.id === draft.selectedTemplateId)?.title ??
                draft.selectedTemplateId;
              const isActive = draft.id === activeDraftId;
              return (
                <div
                  key={draft.id}
                  className={`rounded-xl border p-3 ${
                    isActive ? "border-[#7c3aed] bg-violet-50/40" : "border-zinc-200 bg-white"
                  }`}
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="line-clamp-1 text-sm font-semibold text-zinc-900">{draft.title}</p>
                      <p className="text-xs text-zinc-500">Updated {formatUpdatedAt(draft.updatedAt)}</p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {draft.slides.length} slides · {templateTitle}
                      </p>
                    </div>
                    <div className="relative" data-draft-menu-root="true">
                      <button
                        type="button"
                        aria-label="Open draft actions"
                        onClick={() =>
                          setOpenMenuDraftId((current) => (current === draft.id ? null : draft.id))
                        }
                        className="rounded-md border border-zinc-200 px-2 py-1 text-sm leading-none text-zinc-600 hover:bg-zinc-50"
                      >
                        ⋮
                      </button>
                      {openMenuDraftId === draft.id && (
                        <div className="absolute right-0 top-8 z-20 min-w-[180px] rounded-lg border border-zinc-200 bg-white p-1 shadow-lg">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuDraftId(null);
                              const nextTitle = window.prompt("Rename draft", draft.title);
                              if (!nextTitle) return;
                              onRename(draft.id, nextTitle);
                            }}
                            className="block w-full rounded-md px-2 py-1.5 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                          >
                            Rename
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuDraftId(null);
                              setConfirmState({
                                type: "overwrite",
                                draftId: draft.id,
                                draftTitle: draft.title,
                              });
                            }}
                            className="block w-full rounded-md px-2 py-1.5 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                          >
                            Overwrite from Canvas
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuDraftId(null);
                              setConfirmState({
                                type: "delete",
                                draftId: draft.id,
                                draftTitle: draft.title,
                              });
                            }}
                            className="block w-full rounded-md px-2 py-1.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onLoad(draft.id)}
                      className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      Load
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {confirmState && confirmCopy && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/25 p-4">
            <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-4 shadow-xl">
              <h3 className="text-sm font-semibold text-zinc-900">{confirmCopy.title}</h3>
              <p className="mt-1 text-xs text-zinc-600">{confirmCopy.description}</p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmState(null)}
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmState.type === "delete") {
                      onDelete(confirmState.draftId);
                    } else {
                      onOverwriteDraft(confirmState.draftId);
                    }
                    setConfirmState(null);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${confirmCopy.actionClass}`}
                >
                  {confirmCopy.actionLabel}
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
