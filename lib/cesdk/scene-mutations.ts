type LayoutResult = {
  pageTitle: string;
  slideOutline: string[];
  visualDirection: string;
};

type ThemeResult = {
  palette: string[];
  fonts: string[];
  styleNotes: string;
};

export function toSlideSuggestions(layout: LayoutResult): string[] {
  return [layout.pageTitle, ...layout.slideOutline, layout.visualDirection];
}

export function toStyleNotes(theme: ThemeResult): string[] {
  return [...theme.palette, ...theme.fonts, theme.styleNotes];
}
