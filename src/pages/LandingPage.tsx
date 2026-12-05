import { useEffect, useState } from "react";

import { Cta } from "@/components/Cta";
import { Expertise } from "@/components/Expertise";
import { Faq } from "@/components/Faq";
import { Hero } from "@/components/Hero";
import { HowWeDeliver } from "@/components/HowWeDeliver";
import { Methodology } from "@/components/Methodology";
import { Offers } from "@/components/Offers";
import { Services } from "@/components/Services";
import { Technologies } from "@/components/Technologies";
import { WhyChoose } from "@/components/WhyChoose";
import { DetailModal } from "@/components/modals/DetailModal";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { observeSectionViews } from "@/lib/journey";
import type { ServiceItem } from "@/types";

interface LandingPageProps {
  onOpenConsultation: () => void;
}

export function LandingPage({ onOpenConsultation }: LandingPageProps) {
  const [selectedItem, setSelectedItem] = useState<ServiceItem | null>(null);

  // Restores the index.html defaults (title/description/canonical).
  useDocumentMeta();
  useBodyScrollLock(Boolean(selectedItem));
  // section_view events: how far down the page visitors get (consent-gated).
  useEffect(() => observeSectionViews(), []);

  return (
    <>
      <Hero
        onOpenConsultation={onOpenConsultation}
      />
      <WhyChoose />
      <Offers onOpenConsultation={onOpenConsultation} />
      <HowWeDeliver />
      <Methodology />
      <Expertise onSelectItem={setSelectedItem} />
      <Services onSelectItem={setSelectedItem} />
      <Technologies />
      <Faq />
      <Cta />

      {selectedItem && (
        <DetailModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onGetStarted={() => {
            setSelectedItem(null);
            onOpenConsultation();
          }}
        />
      )}
    </>
  );
}
