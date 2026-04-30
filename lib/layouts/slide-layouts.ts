export type SlideLayoutId =
  | "title-body"
  | "split-image-left"
  | "split-image-right"
  | "image-top-title-center"
  | "image-left-text-right"
  | "text-left-image-right"
  | "image-small-top-center"
  | "two-image-compare-top";

export type SlotFrame = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export type SlideLayoutTemplate = {
  id: SlideLayoutId;
  label: string;
  supportsImage: boolean;
  title: SlotFrame;
  body: SlotFrame;
  titleAlign?: "Left" | "Center";
  bodyAlign?: "Left" | "Center";
  image?: SlotFrame;
  imageSlots?: SlotFrame[];
};

export const SLIDE_LAYOUT_IDS: SlideLayoutId[] = [
  "title-body",
  "split-image-left",
  "split-image-right",
  "image-top-title-center",
  "image-left-text-right",
  "text-left-image-right",
  "image-small-top-center",
  "two-image-compare-top",
];

export const IMAGE_SLIDE_LAYOUT_IDS: SlideLayoutId[] = [
  "split-image-left",
  "split-image-right",
  "image-top-title-center",
  "image-left-text-right",
  "text-left-image-right",
  "image-small-top-center",
  "two-image-compare-top",
];

export const SLIDE_LAYOUT_TEMPLATES: Record<SlideLayoutId, SlideLayoutTemplate> = {
  "title-body": {
    id: "title-body",
    label: "Title and body",
    supportsImage: false,
    title: { x: 0.067, y: 0.096, w: 0.866, h: 0.22 },
    body: { x: 0.067, y: 0.318, w: 0.866, h: 0.58 },
  },
  "split-image-left": {
    id: "split-image-left",
    label: "Image left split",
    supportsImage: true,
    image: { x: 0.067, y: 0.16, w: 0.42, h: 0.56 },
    title: { x: 0.52, y: 0.16, w: 0.413, h: 0.22 },
    body: { x: 0.52, y: 0.385, w: 0.413, h: 0.39 },
  },
  "split-image-right": {
    id: "split-image-right",
    label: "Image right split",
    supportsImage: true,
    image: { x: 0.513, y: 0.16, w: 0.42, h: 0.56 },
    title: { x: 0.067, y: 0.16, w: 0.413, h: 0.22 },
    body: { x: 0.067, y: 0.385, w: 0.413, h: 0.39 },
  },
  "image-top-title-center": {
    id: "image-top-title-center",
    label: "Image top and centered text",
    supportsImage: true,
    image: { x: 0.04, y: 0.06, w: 0.92, h: 0.38 },
    title: { x: 0.1, y: 0.47, w: 0.8, h: 0.16 },
    body: { x: 0.1, y: 0.63, w: 0.8, h: 0.22 },
    titleAlign: "Center",
    bodyAlign: "Center",
  },
  "image-left-text-right": {
    id: "image-left-text-right",
    label: "Image left and text right",
    supportsImage: true,
    image: { x: 0.04, y: 0.1, w: 0.44, h: 0.74 },
    title: { x: 0.52, y: 0.14, w: 0.42, h: 0.3 },
    body: { x: 0.52, y: 0.45, w: 0.42, h: 0.32 },
  },
  "text-left-image-right": {
    id: "text-left-image-right",
    label: "Text left and image right",
    supportsImage: true,
    image: { x: 0.52, y: 0.1, w: 0.44, h: 0.74 },
    title: { x: 0.06, y: 0.16, w: 0.4, h: 0.24 },
    body: { x: 0.06, y: 0.42, w: 0.4, h: 0.32 },
  },
  "image-small-top-center": {
    id: "image-small-top-center",
    label: "Small image and centered text",
    supportsImage: true,
    image: { x: 0.24, y: 0.1, w: 0.52, h: 0.27 },
    title: { x: 0.08, y: 0.42, w: 0.84, h: 0.2 },
    body: { x: 0.1, y: 0.62, w: 0.8, h: 0.2 },
    titleAlign: "Center",
    bodyAlign: "Center",
  },
  "two-image-compare-top": {
    id: "two-image-compare-top",
    label: "Two image compare top",
    supportsImage: true,
    imageSlots: [
      { x: 0.04, y: 0.12, w: 0.43, h: 0.3 },
      { x: 0.53, y: 0.12, w: 0.43, h: 0.3 },
    ],
    title: { x: 0.08, y: 0.47, w: 0.84, h: 0.14 },
    body: { x: 0.1, y: 0.62, w: 0.8, h: 0.16 },
    titleAlign: "Center",
    bodyAlign: "Center",
  },
};

