import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone } from "lucide-react";
import { LOCATIONS } from "../data/site";

export const MobileBookBar = ({ onBook }) => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.85);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          data-testid="mobile-sticky-booking-bar"
          initial={{ y: 90 }}
          animate={{ y: 0 }}
          exit={{ y: 90 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-x-0 bottom-0 z-[70] flex items-stretch gap-2 border-t border-white/10 bg-[#0a0d12]/95 p-3 backdrop-blur-xl lg:hidden"
        >
          <a
            href={`tel:${LOCATIONS[0].tel}`}
            data-testid="mobile-bar-call"
            aria-label="Call the shop"
            className="flex w-14 items-center justify-center border border-white/15 text-slate-200"
          >
            <Phone size={17} />
          </a>
          <button
            type="button"
            onClick={onBook}
            data-testid="mobile-bar-book"
            className="flex-1 bg-[#c5a059] py-3.5 font-cond text-[13px] font-bold uppercase tracking-[0.2em] text-[#0a0d12]"
          >
            Book a chair
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
