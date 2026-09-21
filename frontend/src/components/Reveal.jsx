import { m } from "framer-motion";

export const Reveal = ({ children, delay = 0, y = 28, className = "" }) => (
  <m.div
    className={className}
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-10% 0px" }}
    transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
  >
    {children}
  </m.div>
);

export const MaskLine = ({ children, delay = 0, className = "" }) => (
  <span className="block overflow-hidden">
    <m.span
      className={`block ${className}`}
      initial={{ y: "110%", rotate: 2 }}
      whileInView={{ y: "0%", rotate: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </m.span>
  </span>
);

export const SectionLabel = ({ children, testId }) => (
  <Reveal>
    <div className="flex items-center gap-4" data-testid={testId}>
      <span className="h-px w-10 bg-brass/70" style={{ background: "var(--brass)" }} />
      <span className="label">{children}</span>
    </div>
  </Reveal>
);
