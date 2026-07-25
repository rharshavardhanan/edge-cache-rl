import { Hero } from "@/components/Hero";
import { Nav } from "@/components/Nav";
import { ScrollRule } from "@/components/ui";
import {
  ExperimentSection,
  Footer,
  LimitsSection,
  PolicySection,
  ProblemSection,
  RefsSection,
  ResultStrip,
  ResultsSection,
  SizeSection,
  UsesSection,
  VideoSection,
} from "@/components/sections";

export default function Page() {
  return (
    <>
      <ScrollRule />
      <Nav />
      <main>
        <Hero />
        <ResultStrip />
        <VideoSection />
        <ProblemSection />
        <PolicySection />
        <ExperimentSection />
        <ResultsSection />
        <SizeSection />
        <LimitsSection />
        <UsesSection />
        <RefsSection />
      </main>
      <Footer />
    </>
  );
}
