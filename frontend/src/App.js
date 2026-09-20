import { useState } from "react";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Marquee } from "@/components/Marquee";
import { Proof } from "@/components/Proof";
import { Manifesto } from "@/components/Manifesto";
import { Services } from "@/components/Services";
import { Work } from "@/components/Work";
import { Reviews } from "@/components/Reviews";
import { Locations } from "@/components/Locations";
import { Footer } from "@/components/Footer";
import { MobileBookBar } from "@/components/MobileBookBar";
import { BookingDialog } from "@/components/BookingDialog";
import { OfferFlyer } from "@/components/OfferFlyer";

export default function App() {
  const [booking, setBooking] = useState(false);
  const open = () => setBooking(true);

  return (
    <div className="min-h-screen bg-[#0a0d12]">
      <SmoothScroll />
      <Header onBook={open} />
      <main>
        <Hero onBook={open} />
        <Marquee testId="marquee-primary" />
        <Proof />
        <Manifesto />
        <Services onBook={open} />
        <Work />
        <Marquee testId="marquee-secondary" />
        <Reviews />
        <Locations />
      </main>
      <Footer onBook={open} />
      <MobileBookBar />
      <OfferFlyer />
      <BookingDialog open={booking} onClose={() => setBooking(false)} />
    </div>
  );
}
