export type StarterTemplate = {
  id: string;
  title: string;
  description: string;
  scene: {
    width: number;
    height: number;
    headline: string;
    body: string;
    colors: string[];
  };
};

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: "starter-bold",
    title: "Bold Launch",
    description: "High-contrast launch carousel for social feeds.",
    scene: {
      width: 1080,
      height: 1350,
      headline: "Launch Smarter",
      body: "A 5-slide framework to ship your product in public.",
      colors: ["#111827", "#2563EB", "#F8FAFC"],
    },
  },
  {
    id: "starter-clean",
    title: "Clean Insights",
    description: "Minimal educational carousel with strong readability.",
    scene: {
      width: 1080,
      height: 1350,
      headline: "Weekly Insights",
      body: "Use concise visuals and one key message per slide.",
      colors: ["#0F172A", "#14B8A6", "#F8FAFC"],
    },
  },
];
