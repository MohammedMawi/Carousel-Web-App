import type { Configuration } from "@cesdk/cesdk-js";

export function getCesdkConfig() {
  const config: Configuration = {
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

  return config;
}
