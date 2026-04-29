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
    headingFont: string;
    bodyFont: string;
  };
};

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: "template-red-peach-pink",
    title: "Red Peach Pink",
    description: "Red background with peach text and pink accents.",
    scene: {
      width: 1080,
      height: 1350,
      headline: "Stand Out Fast",
      body: "Use bold contrast and warm accents for high-impact slides.",
      colors: ["#B22234", "#FFD6BA", "#FF5DA2"],
      headingFont: "Fraunces",
      bodyFont: "Canva Sans",
    },
  },
  {
    id: "template-purple-peach-lilac",
    title: "Purple Peach Lilac",
    description: "Purple background with peach text and light purple accents.",
    scene: {
      width: 1080,
      height: 1350,
      headline: "Create With Confidence",
      body: "Balanced contrast for polished educational and storytelling carousels.",
      colors: ["#5B2A86", "#FFD6BA", "#CFA8FF"],
      headingFont: "Fraunces",
      bodyFont: "Canva Sans",
    },
  },
  {
    id: "template-orange-cream-gold",
    title: "Orange Cream Gold",
    description: "Orange background with cream text and yellow-gold accents.",
    scene: {
      width: 1080,
      height: 1350,
      headline: "Bright Growth Playbook",
      body: "Warm, energetic visuals for promotional and motivational content.",
      colors: ["#D96A1D", "#FFF6D6", "#F4C542"],
      headingFont: "Fraunces",
      bodyFont: "Canva Sans",
    },
  },
  {
    id: "template-pink-white-hotpink",
    title: "Pink White Hot Pink",
    description: "Pink background with white text and hot pink accents.",
    scene: {
      width: 1080,
      height: 1350,
      headline: "Bold & Bright",
      body: "High-energy slides with crisp contrast and a punchy accent bar.",
      colors: ["#f582eb", "#FFFFFF", "#f538e5"],
      headingFont: "Fraunces",
      bodyFont: "Canva Sans",
    },
  },
  {
    id: "template-cream-beige-brown",
    title: "Cream Beige Brown",
    description: "Cream background with beige text and brown accents.",
    scene: {
      width: 1080,
      height: 1350,
      headline: "Soft & Editorial",
      body: "Warm neutrals for calm, readable, lifestyle-style carousels.",
      colors: ["#FFFBF5", "#8B7355", "#5C4033"],
      headingFont: "Fraunces",
      bodyFont: "Canva Sans",
    },
  },
  {
    id: "template-lattecream-coffee",
    title: "Latte Cream Coffee",
    description: "Light brown background with cream text and coffee-brown accents.",
    scene: {
      width: 1080,
      height: 1350,
      headline: "Cozy & Grounded",
      body: "Earthy tones that feel approachable and premium without shouting.",
      colors: ["#C9A66B", "#FFF8ED", "#3C2415"],
      headingFont: "Fraunces",
      bodyFont: "Canva Sans",
    },
  },
];
