"use client";

import CreativeEditorSDK from "@cesdk/cesdk-js";
import { useEffect, useMemo, useRef, useState } from "react";
import { getCesdkConfig } from "@/lib/cesdk/config";
import { STARTER_TEMPLATES } from "@/lib/templates/starter-template";
import { useStudioStore } from "@/store/studio-store";

export function CesdkEditor() {
  const editorRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Loading editor...");
  const selectedTemplateId = useStudioStore((state) => state.selectedTemplateId);
  const selectedTemplate = useMemo(
    () => STARTER_TEMPLATES.find((item) => item.id === selectedTemplateId),
    [selectedTemplateId],
  );

  useEffect(() => {
    let disposed = false;
    let instance: Awaited<ReturnType<typeof CreativeEditorSDK.create>> | null = null;

    async function boot() {
      if (!editorRef.current) {
        return;
      }

      try {
        instance = await CreativeEditorSDK.create(editorRef.current, getCesdkConfig());
        if (disposed) return;
        instance.addDefaultAssetSources();
        instance.addDemoAssetSources({ sceneMode: "Design" });
        await instance.createDesignScene();
        setStatus("Editor ready");
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to initialize CE.SDK";
        setStatus(message);
      }
    }

    void boot();

    return () => {
      disposed = true;
      instance?.dispose();
    };
  }, []);

  return (
    <div className="h-full rounded-lg border border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 px-3 py-2 text-xs text-zinc-500">
        {selectedTemplate ? `Loaded template: ${selectedTemplate.title}` : status}
      </div>
      <div ref={editorRef} className="h-[calc(100%-36px)] min-h-[580px] w-full" />
    </div>
  );
}
