import type { Configuration } from "@cesdk/cesdk-js";

// Base config reusable for non-React init paths or future server-side use.
export function getCesdkConfig(): Configuration {
  return {
    userId: "carousel-local-user",
    license: process.env.NEXT_PUBLIC_CESDK_LICENSE,
    ui: {
      elements: {
        navigation: {
          action: {
            export: {
              show: true,
              format: ["image/png", "application/pdf"],
            },
          },
        },
      },
    },
  };
}
