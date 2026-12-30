import React from "react";
import { useSite } from "../context/SiteContext";
import SectionRenderer from "../components/SectionRenderer";
import NewsletterBox from "../components/NewsletterBox";

export default function HomePage() {
  const { site } = useSite();
  const sections = site.homeSections || [];
  const hasNewsletterSection = sections.some((s) => s.type === "newsletter" && s.enabled !== false);

  return (
    <div>
      {sections.map((sec) => (
        <SectionRenderer key={sec.id} section={sec} />
      ))}
      {!hasNewsletterSection && <NewsletterBox />}
    </div>
  );
}
