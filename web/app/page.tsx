import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Fairness } from "@/components/landing/Fairness";
import { WhyFhe } from "@/components/landing/WhyFhe";
import { Footer } from "@/components/landing/Footer";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
      <HowItWorks />
      <Fairness />
      <WhyFhe />
      <Footer />
    </main>
  );
}
