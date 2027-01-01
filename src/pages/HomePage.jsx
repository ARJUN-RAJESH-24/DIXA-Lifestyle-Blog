import React from "react";
import { useSite } from "../context/SiteContext";
import SectionRenderer from "../components/SectionRenderer";

export default function HomePage() {
  const { site } = useSite();
  const sections = site.homeSections || [];

  return (
    <div>
      {sections.map((sec) => (
        <SectionRenderer key={sec.id} section={sec} />
      ))}
    </div>
  );
}
