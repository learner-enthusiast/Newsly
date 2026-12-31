import { PageBanner } from "@/components/mascots/PageBanner";

type ResearchPlaceholderProps = {
  title: string;
  description: string;
};

export function ResearchPlaceholder({
  title,
  description,
}: ResearchPlaceholderProps) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-12 md:px-6 md:py-16">
      <PageBanner who="bargad" title={title} lead={description} />
    </div>
  );
}
