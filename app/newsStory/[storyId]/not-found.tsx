import { StatusPage } from "@/components/ui/status-page";

export default function StoryNotFound() {
  return (
    <StatusPage
      title="This story isn’t available"
      description="It may have been removed or moved back to draft. If it is your own draft, sign in to open it."
    />
  );
}
