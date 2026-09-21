import { useRef } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import { Star, ArrowDown, Clock } from "lucide-react";
import { BRAND, HERO_IMG, HERO_SRCSET_JPG, HERO_SRCSET_WEBP, LOCATIONS } from "../data/site";

const LINES = ["THE", "VAULT", "BARBER CO."];

export const Hero = ({ onBook }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const imgY = useSpring(useTransform(scrollYProgress, [0, 1], [0, 220]), {
    stiffness: 120,
    damping: 30,
  });
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.08, 1.28]);
  const titleY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const titleRotate = useTransform(scrollYProgress, [0, 1], [0, -7]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section
      id="top"
      ref={ref}
      data-testid="hero-section"
      className="perspective relative min-h-[100svh] overflow-hidden bg-[#0a0d12]"
    >
      {/* cinematic photographic backplate · real shop interior */}
      <motion.div
        className="absolute inset-0"
        style={{ y: imgY, scale: imgScale }}
      >
        <picture>
          <source
            type="image/webp"
            srcSet={HERO_SRCSET_WEBP}
            sizes="100vw"
          />
          <img
            src={HERO_IMG}
            srcSet={HERO_SRCSET_JPG}
            sizes="100vw"
            width="1280"
            height="859"
            alt="Dark western barbershop interior with leather chairs and a Texas sunset through the storefront window"
            className="h-full w-full object-cover object-center"
            fetchPriority="high"
            decoding="async"
          />
        </picture>
      </motion.div>

      <div className="absolute inset-0 bg-[#0a0d12]/72" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d12] via-[#0a0d12]/35 to-[#0a0d12]/85" />
      <div className="vault-ridges absolute inset-y-0 left-0 w-[14%] opacity-60" />
      <div className="grain absolute inset-0" />

      {/* brass light bloom */}
      <motion.div
        aria-hidden
        className="absolute -right-32 top-1/4 h-[520px] w-[520px] rounded-full blur-[130px]"
        style={{ background: "radial-gradient(circle, rgba(197,160,89,0.22), transparent 70%)" }}
        animate={{ opacity: [0.5, 0.95, 0.5] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      />

      <motion.div
        style={{ opacity: fade }}
        className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1400px] flex-col justify-end px-5 pb-16 pt-32 lg:px-10 lg:pb-24"
      >
        {/* eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.8 }}
          className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3"
        >
          <span className="flex items-center gap-2 border border-[#c5a059]/35 bg-[#c5a059]/10 px-3 py-1.5">
            <Star size={12} className="fill-[#c5a059] text-[#c5a059]" />
            <span className="font-cond text-[11px] font-bold tracking-[0.2em] text-[#e2cf9e]">
              {BRAND.rating} ★ · {BRAND.reviewCount}+ GOOGLE REVIEWS
            </span>
          </span>
          <span className="label">Argyle &amp; Lantana, Texas</span>
        </motion.div>

        {/* signature masked line-by-line reveal */}
        <motion.h1
          style={{ y: titleY, rotateX: titleRotate }}
          className="origin-bottom font-cond text-[17vw] font-extrabold uppercase leading-[0.82] tracking-[-0.03em] sm:text-[14vw] lg:text-[11.5vw]"
        >
          {LINES.map((line, i) => (
            <span key={line} className="block overflow-hidden">
              <motion.span
                className={`block ${i === 2 ? "brass-text" : "text-[#f4efe4]"}`}
                initial={{ y: "108%", skewY: 5 }}
                animate={{ y: "0%", skewY: 0 }}
                transition={{
                  delay: 0.5 + i * 0.16,
                  duration: 1.25,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </motion.h1>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.35, duration: 1 }}
          className="hairline mt-8 w-full max-w-3xl"
        />

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-end">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.45, duration: 0.9 }}
            className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base"
          >
            An elite barbershop offering full service at a fair price. Precision
            fades, beard sculpting and hot towel straight razor shaves, trusted
            by Texas Rangers <strong className="font-semibold text-[#e2cf9e]">Josh Jung</strong> and{" "}
            <strong className="font-semibold text-[#e2cf9e]">Kevin Pillar</strong>, and by
            every family in Argyle and Lantana. If quality matters, we're your shop.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.6, duration: 0.9 }}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap gap-3">
              {LOCATIONS.map((l) => (
                <a
                  key={l.id}
                  href={l.booking}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`hero-book-${l.id}`}
                  className={`sheen group flex min-h-[58px] flex-1 items-center justify-center whitespace-nowrap px-5 text-center font-cond text-[13px] font-bold uppercase tracking-[0.16em] transition-all duration-300 hover:-translate-y-0.5 sm:px-6 sm:tracking-[0.2em] ${
                    l.id === "argyle"
                      ? "bg-[#c5a059] text-[#0a0d12] hover:bg-[#d8b46b] hover:shadow-[0_14px_40px_-10px_rgba(197,160,89,0.65)]"
                      : "border border-white/20 text-slate-100 hover:border-[#c5a059] hover:text-[#d8b46b]"
                  }`}
                >
                  <span className="sheen-bar" />
                  Book {l.label}
                </a>
              ))}
            </div>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-slate-400">
              <Clock size={13} className="text-[#c5a059]" />
              {BRAND.hours} · Walk-ins welcome
            </div>
            <button
              type="button"
              onClick={onBook}
              data-testid="hero-compare-locations"
              className="self-start font-cond text-[11px] uppercase tracking-[0.24em] text-slate-500 underline decoration-[#c5a059]/40 underline-offset-4 transition-colors hover:text-[#d8b46b]"
            >
              Not sure which shop? Compare both
            </button>
          </motion.div>
        </div>

        <motion.a
          href="#proof"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.1, duration: 0.8 }}
          data-testid="hero-scroll-cue"
          className="mt-14 hidden items-center gap-3 font-cond text-[11px] uppercase tracking-[0.3em] text-slate-500 hover:text-[#d8b46b] lg:flex"
        >
          <motion.span
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <ArrowDown size={14} />
          </motion.span>
          Scroll
        </motion.a>
      </motion.div>
    </section>
  );
};
