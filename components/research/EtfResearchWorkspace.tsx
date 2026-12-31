"use client";

import { PageBanner } from "@/components/mascots/PageBanner";
import { EtfSearch } from "@/components/research/EtfSearch";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { InstrumentSuggestion } from "@/app/api/instruments/suggest/route";
import { useState } from "react";

export function EtfResearchWorkspace() {
  const [selectedEtf, setSelectedEtf] = useState<InstrumentSuggestion | null>(
    null,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 md:px-8 md:py-12">
        <PageBanner
          who="bargad"
          className="mb-0"
          title="ETF research"
          lead="Search for an ETF to see where it trades. Full reports will be added here soon."
        />

        <EtfSearch
          onSelect={setSelectedEtf}
          onClear={() => setSelectedEtf(null)}
        />

        {selectedEtf ? (
          <Card size="sm">
            <CardHeader>
              <CardTitle className="text-base">{selectedEtf.name}</CardTitle>
              <CardDescription>
                {selectedEtf.tradingSymbol} · {selectedEtf.exchange} ·{" "}
                {selectedEtf.segment}
                {selectedEtf.shortName ? ` · ${selectedEtf.shortName}` : ""}
              </CardDescription>
            </CardHeader>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
