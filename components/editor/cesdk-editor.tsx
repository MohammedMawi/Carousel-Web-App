"use client";

import CreativeEditor from "@cesdk/cesdk-js/react";
import {
  BlurAssetSource,
  ColorPaletteAssetSource,
  CropPresetsAssetSource,
  DemoAssetSources,
  EffectsAssetSource,
  FiltersAssetSource,
  PagePresetsAssetSource,
  StickerAssetSource,
  TextAssetSource,
  TextComponentAssetSource,
  TypefaceAssetSource,
  UploadAssetSources,
  VectorShapeAssetSource,
} from "@cesdk/cesdk-js/plugins";
import type CreativeEditorSDK from "@cesdk/cesdk-js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SLIDE_LAYOUT_TEMPLATES, type SlideLayoutId, type SlotFrame } from "@/lib/layouts/slide-layouts";
import type { StarterTemplate } from "@/lib/templates/starter-template";

type CesdkEditorProps = {
  slides: Array<{
    header: string;
    body: string;
    layoutTemplateId: SlideLayoutId;
  }>;
  activeSlideIndex: number;
  selectedTemplate: StarterTemplate | null;
  onActiveSlideChange: (index: number) => void;
  socialHandle: string;
  availableImageUris: string[];
  onImageSelectionChange: (target: SelectedImageTarget | null) => void;
  replaceImageRequest: ReplaceImageRequest | null;
};

type SelectedImageTarget = {
  blockId: number;
  slideIndex: number;
  slotIndex: number;
};

type ReplaceImageRequest = {
  requestId: number;
  blockId: number;
  imageUri: string;
};

type RgbaColor = { r: number; g: number; b: number; a: number };

type AbsoluteFrame = {
  x: number;
  y: number;
  w: number;
  h: number;
};

type FontAsset = {
  regularUri: string;
  boldUri?: string;
};

const FONT_ASSET_BY_NAME: Record<string, FontAsset> = {
  Fraunces: {
    regularUri:
      "https://fonts.gstatic.com/s/fraunces/v38/6NUh8FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0K7iN7hzFUPJH58nib1603gg7S2nfgRYIcUByTCf7T.woff2",
  },
  Inter: {
    regularUri: "https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2",
    boldUri: "https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2",
  },
  Poppins: {
    regularUri: "https://fonts.gstatic.com/s/poppins/v24/pxiEyp8kv8JHgFVrJJfecg.woff2",
    boldUri: "https://fonts.gstatic.com/s/poppins/v24/pxiByp8kv8JHgFVrLCz7Z1xlFQ.woff2",
  },
  "DM Sans": {
    regularUri: "https://fonts.gstatic.com/s/dmsans/v17/rP2Yp2ywxg089UriI5-g4vlH9VoD8Cmcqbu0-K4.woff2",
    boldUri: "https://fonts.gstatic.com/s/dmsans/v17/rP2Yp2ywxg089UriI5-g4vlH9VoD8Cmcqbu0-K4.woff2",
  },
  Merriweather: {
    regularUri:
      "https://fonts.gstatic.com/s/merriweather/v33/u-4D0qyriQwlOrhSvowK_l5UcA6zuSYEqOzpPe3HOZJ5eX1WtLaQwmYiScCmDxhtNOKl8yDrOSAaFF31.woff2",
  },
  "Canva Sans": {
    regularUri: "https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2",
    boldUri: "https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2",
  },
};

function pickRandomImageUri(imageUris: string[]) {
  if (!imageUris.length) return null;
  const randomIndex = Math.floor(Math.random() * imageUris.length);
  return imageUris[randomIndex];
}

function resolveImageUri(imageUri: string) {
  if (/^https?:\/\//i.test(imageUri)) return imageUri;
  const normalizedPath = imageUri.startsWith("/") ? imageUri : `/${imageUri}`;
  if (typeof window === "undefined") return normalizedPath;
  return new URL(normalizedPath, window.location.origin).toString();
}

function hexToColor(hex: string): RgbaColor {
  const cleaned = hex.replace("#", "");
  const normalized =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : cleaned;
  const value = Number.parseInt(normalized, 16);
  return {
    r: ((value >> 16) & 255) / 255,
    g: ((value >> 8) & 255) / 255,
    b: (value & 255) / 255,
    a: 1,
  };
}

function toAbsoluteFrame(slot: SlotFrame, pageWidth: number, pageHeight: number): AbsoluteFrame {
  return {
    x: Math.round(slot.x * pageWidth),
    y: Math.round(slot.y * pageHeight),
    w: Math.round(slot.w * pageWidth),
    h: Math.round(slot.h * pageHeight),
  };
}

function appendImagePlaceholder(
  editor: CreativeEditorSDK,
  page: number,
  frame: AbsoluteFrame,
  textColor: RgbaColor,
  label: string,
) {
  const imagePlaceholder = editor.engine.block.create("graphic");
  editor.engine.block.setShape(imagePlaceholder, editor.engine.block.createShape("rect"));
  const imageFill = editor.engine.block.createFill("color");
  editor.engine.block.setColor(imageFill, "fill/color/value", {
    r: 1,
    g: 1,
    b: 1,
    a: 0.15,
  });
  editor.engine.block.setFill(imagePlaceholder, imageFill);
  editor.engine.block.setPositionXMode(imagePlaceholder, "Absolute");
  editor.engine.block.setPositionYMode(imagePlaceholder, "Absolute");
  editor.engine.block.setPosition(imagePlaceholder, frame.x, frame.y);
  editor.engine.block.setWidth(imagePlaceholder, frame.w);
  editor.engine.block.setHeight(imagePlaceholder, frame.h);
  editor.engine.block.appendChild(page, imagePlaceholder);

  const imagePlaceholderLabel = editor.engine.block.create("text");
  editor.engine.block.setString(imagePlaceholderLabel, "text/text", label);
  editor.engine.block.setColor(imagePlaceholderLabel, "fill/solid/color", textColor);
  editor.engine.block.setFloat(imagePlaceholderLabel, "text/fontSize", 24);
  editor.engine.block.setEnum(imagePlaceholderLabel, "text/horizontalAlignment", "Center");
  editor.engine.block.setPositionXMode(imagePlaceholderLabel, "Absolute");
  editor.engine.block.setPositionYMode(imagePlaceholderLabel, "Absolute");
  editor.engine.block.setPosition(imagePlaceholderLabel, frame.x, frame.y);
  editor.engine.block.setWidth(imagePlaceholderLabel, frame.w);
  editor.engine.block.setHeight(imagePlaceholderLabel, frame.h);
  editor.engine.block.appendChild(page, imagePlaceholderLabel);
}

function appendImageBlock(
  editor: CreativeEditorSDK,
  page: number,
  frame: AbsoluteFrame,
  imageUri: string,
): number {
  const resolvedImageUri = resolveImageUri(imageUri);
  const imageBlock = editor.engine.block.create("graphic");
  editor.engine.block.setShape(imageBlock, editor.engine.block.createShape("rect"));
  const imageFill = editor.engine.block.createFill("image");
  editor.engine.block.setString(imageFill, "fill/image/imageFileURI", resolvedImageUri);
  editor.engine.block.setFill(imageBlock, imageFill);
  editor.engine.block.setPositionXMode(imageBlock, "Absolute");
  editor.engine.block.setPositionYMode(imageBlock, "Absolute");
  editor.engine.block.setPosition(imageBlock, frame.x, frame.y);
  editor.engine.block.setWidth(imageBlock, frame.w);
  editor.engine.block.setHeight(imageBlock, frame.h);
  editor.engine.block.appendChild(page, imageBlock);
  return imageBlock;
}

function appendRandomImageOrPlaceholder(
  editor: CreativeEditorSDK,
  page: number,
  frame: AbsoluteFrame,
  textColor: RgbaColor,
  label: string,
  imageUris: string[],
): number | null {
  const randomImageUri = pickRandomImageUri(imageUris);
  if (!randomImageUri) {
    appendImagePlaceholder(editor, page, frame, textColor, label);
    return null;
  }
  try {
    return appendImageBlock(editor, page, frame, randomImageUri);
  } catch {
    appendImagePlaceholder(editor, page, frame, textColor, label);
    return null;
  }
}

function applyTextFont(
  editor: CreativeEditorSDK,
  blockId: number,
  requestedFontName: string,
  weight: "normal" | "bold" = "normal",
) {
  const fontAsset = FONT_ASSET_BY_NAME[requestedFontName];
  try {
    if (fontAsset) {
      const fontFileUri =
        weight === "bold" ? (fontAsset.boldUri ?? fontAsset.regularUri) : fontAsset.regularUri;
      const typefaceFonts: {
        uri: string;
        subFamily: string;
        weight: "normal" | "bold";
        style: "normal";
      }[] = [
        {
          uri: fontAsset.regularUri,
          subFamily: "Regular",
          weight: "normal",
          style: "normal",
        },
      ];
      if (fontAsset.boldUri) {
        typefaceFonts.push({
          uri: fontAsset.boldUri,
          subFamily: "Bold",
          weight: "bold",
          style: "normal",
        });
      }
      editor.engine.block.setFont(blockId, fontFileUri, {
        name: requestedFontName,
        fonts: typefaceFonts,
      });
      return;
    }
    editor.engine.block.setTypeface(blockId, {
      name: requestedFontName,
      fonts: editor.engine.block.getTypeface(blockId).fonts,
    });
  } catch {
    // Keep current/default typeface if requested font cannot be resolved by CE.SDK.
  }
}

export function CesdkEditor({
  slides,
  activeSlideIndex,
  selectedTemplate,
  onActiveSlideChange,
  socialHandle,
  availableImageUris,
  onImageSelectionChange,
  replaceImageRequest,
}: CesdkEditorProps) {
  const [statusLabel, setStatusLabel] = useState("Loading editor...");
  const cesdkRef = useRef<CreativeEditorSDK | null>(null);
  const isHydratingSlidesRef = useRef(false);
  const isSceneHydratedRef = useRef(false);
  const renderChainRef = useRef<Promise<void>>(Promise.resolve());
  const latestRenderRequestRef = useRef(0);
  const imageBlockMetaRef = useRef<Map<number, { slideIndex: number; slotIndex: number }>>(new Map());
  const selectionUnsubscribeRef = useRef<null | (() => void)>(null);
  const lastReplaceRequestRef = useRef<number | null>(null);
  const availableImageUrisRef = useRef<string[]>(availableImageUris);

  const headingFont = useMemo(() => selectedTemplate?.scene.headingFont ?? "Fraunces", [selectedTemplate]);
  const bodyFont = useMemo(() => selectedTemplate?.scene.bodyFont ?? "Canva Sans", [selectedTemplate]);

  // Stable config object — only rebuilds if the license env var changes (never in practice).
  const config = useMemo(
    () => ({
      license: process.env.NEXT_PUBLIC_CESDK_LICENSE,
      userId: "carousel-local-user",
    }),
    [],
  );

  const handleLoadingStateChange = useCallback((state: string) => {
    setStatusLabel(state);
  }, []);

  const handleError = useCallback((err: { message: string }) => {
    setStatusLabel(`Error: ${err.message}`);
  }, []);

  useEffect(() => {
    availableImageUrisRef.current = availableImageUris;
  }, [availableImageUris]);

  const initEditor = useCallback(async (cesdk: CreativeEditorSDK) => {
    cesdkRef.current = cesdk;
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TextComponentAssetSource());
    await cesdk.addPlugin(new VectorShapeAssetSource());
    await cesdk.addPlugin(new StickerAssetSource());
    await cesdk.addPlugin(new EffectsAssetSource());
    await cesdk.addPlugin(new FiltersAssetSource());
    await cesdk.addPlugin(new BlurAssetSource());
    await cesdk.addPlugin(new PagePresetsAssetSource());
    await cesdk.addPlugin(new CropPresetsAssetSource());
    await cesdk.addPlugin(new UploadAssetSources());
    await cesdk.addPlugin(new DemoAssetSources());
    await cesdk.actions.run("scene.create", {
      page: { width: 1080, height: 1350, unit: "Pixel" },
    });
    isSceneHydratedRef.current = false;
    if (selectionUnsubscribeRef.current) {
      selectionUnsubscribeRef.current();
    }
    selectionUnsubscribeRef.current = cesdk.engine.block.onSelectionChanged(() => {
      const selected = cesdk.engine.block.findAllSelected();
      if (selected.length !== 1) {
        onImageSelectionChange(null);
        return;
      }
      const blockId = selected[0];
      const meta = imageBlockMetaRef.current.get(blockId);
      if (!meta) {
        onImageSelectionChange(null);
        return;
      }
      onImageSelectionChange({
        blockId,
        slideIndex: meta.slideIndex,
        slotIndex: meta.slotIndex,
      });
    });
  }, [onImageSelectionChange]);

  useEffect(() => {
    return () => {
      if (selectionUnsubscribeRef.current) {
        selectionUnsubscribeRef.current();
        selectionUnsubscribeRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const cesdk = cesdkRef.current;
    if (!cesdk || !slides.length || !selectedTemplate) {
      return;
    }
    const template = selectedTemplate;

    const [backgroundHex, textHex, accentHex] = template.scene.colors;
    const backgroundColor = hexToColor(backgroundHex);
    const textColor = hexToColor(textHex);
    const accentColor = hexToColor(accentHex);

    const requestId = ++latestRenderRequestRef.current;

    async function renderSlides() {
      if (requestId !== latestRenderRequestRef.current) return;
      const editor = cesdkRef.current;
      if (!editor) return;
      isHydratingSlidesRef.current = true;
      isSceneHydratedRef.current = false;
      try {
        await editor.actions.run("scene.create", {
          layout: "HorizontalStack",
          page: {
            width: template.scene.width,
            height: template.scene.height,
            unit: "Pixel",
          },
          pageCount: slides.length,
        });

        // Let the editor finish internal page/block graph setup before we mutate blocks.
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });

        const pages = editor.engine.scene.getPages();
        if (requestId !== latestRenderRequestRef.current) return;
        imageBlockMetaRef.current.clear();
        onImageSelectionChange(null);
        pages.forEach((page, index) => {
          if (requestId !== latestRenderRequestRef.current) return;
          const slide = slides[index];
          const layout =
            SLIDE_LAYOUT_TEMPLATES[slide.layoutTemplateId] ?? SLIDE_LAYOUT_TEMPLATES["title-body"];
          const pageWidth = editor.engine.block.getWidth(page);
          const pageHeight = editor.engine.block.getHeight(page);

          const background = editor.engine.block.create("graphic");
          editor.engine.block.setShape(background, editor.engine.block.createShape("rect"));
          const backgroundFill = editor.engine.block.createFill("color");
          editor.engine.block.setColor(backgroundFill, "fill/color/value", backgroundColor);
          editor.engine.block.setFill(background, backgroundFill);
          editor.engine.block.setPositionXMode(background, "Absolute");
          editor.engine.block.setPositionYMode(background, "Absolute");
          editor.engine.block.setPosition(background, 0, 0);
          editor.engine.block.setWidth(background, pageWidth);
          editor.engine.block.setHeight(background, pageHeight);
          editor.engine.block.appendChild(page, background);

          const accent = editor.engine.block.create("graphic");
          editor.engine.block.setShape(accent, editor.engine.block.createShape("rect"));
          const accentFill = editor.engine.block.createFill("color");
          editor.engine.block.setColor(accentFill, "fill/color/value", accentColor);
          editor.engine.block.setFill(accent, accentFill);
          editor.engine.block.setPositionXMode(accent, "Absolute");
          editor.engine.block.setPositionYMode(accent, "Absolute");
          editor.engine.block.setPosition(accent, 72, 74);
          editor.engine.block.setWidth(accent, 220);
          editor.engine.block.setHeight(accent, 12);
          editor.engine.block.appendChild(page, accent);

          if (layout.supportsImage) {
            if (layout.imageSlots?.length) {
              layout.imageSlots.forEach((slot, slotIndex) => {
                const imageFrame = toAbsoluteFrame(slot, pageWidth, pageHeight);
                const imageBlockId = appendRandomImageOrPlaceholder(
                  editor,
                  page,
                  imageFrame,
                  textColor,
                  `Image ${slotIndex + 1}`,
                  availableImageUrisRef.current,
                );
                if (imageBlockId !== null) {
                  imageBlockMetaRef.current.set(imageBlockId, { slideIndex: index, slotIndex });
                }
              });
            } else if (layout.image) {
              const imageFrame = toAbsoluteFrame(layout.image, pageWidth, pageHeight);
              const imageBlockId = appendRandomImageOrPlaceholder(
                editor,
                page,
                imageFrame,
                textColor,
                "Image Placeholder",
                availableImageUrisRef.current,
              );
              if (imageBlockId !== null) {
                imageBlockMetaRef.current.set(imageBlockId, { slideIndex: index, slotIndex: 0 });
              }
            }
          }

          const titleFrame = toAbsoluteFrame(layout.title, pageWidth, pageHeight);
          const title = editor.engine.block.create("text");
          editor.engine.block.setString(title, "text/text", slide.header);
          applyTextFont(editor, title, headingFont, "bold");
          editor.engine.block.setColor(title, "fill/solid/color", textColor);
          editor.engine.block.setFloat(title, "text/fontSize", layout.supportsImage ? 54 : 68);
          editor.engine.block.setEnum(title, "text/horizontalAlignment", layout.titleAlign ?? "Left");
          editor.engine.block.setPositionXMode(title, "Absolute");
          editor.engine.block.setPositionYMode(title, "Absolute");
          editor.engine.block.setPosition(title, titleFrame.x, titleFrame.y);
          editor.engine.block.setWidth(title, titleFrame.w);
          editor.engine.block.setHeight(title, titleFrame.h);
          editor.engine.block.appendChild(page, title);

          const bodyFrame = toAbsoluteFrame(layout.body, pageWidth, pageHeight);
          const body = editor.engine.block.create("text");
          editor.engine.block.setString(body, "text/text", slide.body);
          applyTextFont(editor, body, bodyFont);
          editor.engine.block.setColor(body, "fill/solid/color", textColor);
          editor.engine.block.setFloat(body, "text/fontSize", layout.supportsImage ? 36 : 42);
          editor.engine.block.setFloat(body, "text/lineHeight", 1.15);
          editor.engine.block.setEnum(body, "text/horizontalAlignment", layout.bodyAlign ?? "Left");
          editor.engine.block.setPositionXMode(body, "Absolute");
          editor.engine.block.setPositionYMode(body, "Absolute");
          editor.engine.block.setPosition(body, bodyFrame.x, bodyFrame.y);
          editor.engine.block.setWidth(body, bodyFrame.w);
          editor.engine.block.setHeight(body, bodyFrame.h);
          editor.engine.block.appendChild(page, body);

          if (socialHandle.trim().length) {
            const footer = editor.engine.block.create("text");
            editor.engine.block.setString(footer, "text/text", `@${socialHandle.trim()}`);
            applyTextFont(editor, footer, bodyFont);
            editor.engine.block.setColor(footer, "fill/solid/color", textColor);
            editor.engine.block.setFloat(footer, "text/fontSize", 28);
            editor.engine.block.setPositionXMode(footer, "Absolute");
            editor.engine.block.setPositionYMode(footer, "Absolute");
            editor.engine.block.setPosition(footer, 72, pageHeight - 96);
            editor.engine.block.setWidth(footer, pageWidth - 144);
            editor.engine.block.setHeight(footer, 44);
            editor.engine.block.appendChild(page, footer);
          }
        });

        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });
        if (requestId !== latestRenderRequestRef.current) return;
        await editor.actions.run("scroll.toPage", { pageId: pages[0], animate: false });
        await editor.actions.run("zoom.toPage", {
          page: "current",
          autoFit: true,
          animate: false,
          padding: { top: 32, bottom: 16, left: 16, right: 16 },
        });
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });
        isSceneHydratedRef.current = true;
        setStatusLabel("Slides generated");
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to render slides";
        setStatusLabel(message);
      } finally {
        if (requestId === latestRenderRequestRef.current) {
          isHydratingSlidesRef.current = false;
        }
      }
    }

    renderChainRef.current = renderChainRef.current
      .catch(() => {
        // Keep queue alive if a prior render failed.
      })
      .then(renderSlides);
  }, [
    selectedTemplate,
    slides,
    socialHandle,
    headingFont,
    bodyFont,
    onImageSelectionChange,
  ]);

  useEffect(() => {
    if (!replaceImageRequest) return;
    if (lastReplaceRequestRef.current === replaceImageRequest.requestId) return;
    lastReplaceRequestRef.current = replaceImageRequest.requestId;
    const cesdk = cesdkRef.current;
    if (!cesdk) return;
    const imageMeta = imageBlockMetaRef.current.get(replaceImageRequest.blockId);
    if (!imageMeta) return;
    try {
      const imageFill = cesdk.engine.block.createFill("image");
      cesdk.engine.block.setString(
        imageFill,
        "fill/image/imageFileURI",
        resolveImageUri(replaceImageRequest.imageUri),
      );
      cesdk.engine.block.setFill(replaceImageRequest.blockId, imageFill);
    } catch {
      // Keep the current image if replacement fails.
    }
  }, [replaceImageRequest]);

  useEffect(() => {
    const cesdk = cesdkRef.current;
    if (!cesdk || isHydratingSlidesRef.current || !isSceneHydratedRef.current || !slides.length) {
      return;
    }
    const pages = cesdk.engine.scene.getPages();
    if (pages.length === 0) return;
    const clampedIndex = Math.max(0, Math.min(activeSlideIndex, pages.length - 1));
    const currentPage = cesdk.engine.scene.getCurrentPage();
    if (currentPage === pages[clampedIndex]) {
      return;
    }
    void cesdk.actions.run("scroll.toPage", { pageId: pages[clampedIndex], animate: false });
  }, [activeSlideIndex, slides.length]);

  useEffect(() => {
    if (!slides.length) {
      return;
    }

    const interval = window.setInterval(() => {
      const cesdk = cesdkRef.current;
      if (!cesdk || isHydratingSlidesRef.current || !isSceneHydratedRef.current) {
        return;
      }

      try {
        const currentPage = cesdk.engine.scene.getCurrentPage();
        if (!currentPage) {
          return;
        }
        const pages = cesdk.engine.scene.getPages();
        const index = pages.findIndex((pageId) => pageId === currentPage);
        if (index >= 0 && index !== activeSlideIndex) {
          onActiveSlideChange(index);
        }
      } catch {
        // CE.SDK can be in a transient internal state while scene/page graph updates.
        // Ignore this tick and let the next interval read a stable state.
      }
    }, 120);

    return () => {
      window.clearInterval(interval);
    };
  }, [activeSlideIndex, onActiveSlideChange, slides.length]);

  return (
    <div className="h-full">
      <div className="px-3 py-2 text-xs text-zinc-500">
        {selectedTemplate ? `Template: ${selectedTemplate.title}` : statusLabel}
      </div>
      <div className="h-[calc(100%-36px)] min-h-[460px] w-full overflow-visible pt-4">
        <CreativeEditor
          config={config}
          init={initEditor}
          onLoadingStateChange={handleLoadingStateChange}
          onError={handleError}
          className="h-full w-full"
        />
      </div>
    </div>
  );
}
