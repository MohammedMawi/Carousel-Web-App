import { StudioShell } from "@/components/editor/studio-shell";
import { AppProviders } from "@/components/providers/app-providers";

export default function StudioPage() {
  return (
    <AppProviders>
      <StudioShell />
    </AppProviders>
  );
}
