import { motion, useScroll, useSpring } from 'framer-motion';

interface AmbientMotionBackdropProps {
  reducedMotion: boolean;
}

/**
 * Lightweight GPU-composited ambient motion backdrop + top scroll-linked progress bar.
 */
export function AmbientMotionBackdrop({ reducedMotion }: AmbientMotionBackdropProps) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <>
      {/* Top Scroll-Linked Progress Line */}
      <motion.div
        aria-hidden="true"
        className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-gradient-to-r from-sky-400 via-indigo-500 to-emerald-400"
        style={{ scaleX: reducedMotion ? 0 : scaleX }}
      />

      {/* Ambient Drifting Geometric Orbs & Orbital SVG Rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  x: [0, 35, -20, 0],
                  y: [0, -25, 20, 0],
                  scale: [1, 1.08, 0.96, 1],
                }
          }
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -left-24 top-20 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl"
        />
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  x: [0, -30, 25, 0],
                  y: [0, 30, -20, 0],
                  scale: [1, 0.94, 1.06, 1],
                }
          }
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-24 top-72 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl"
        />
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  x: [0, 20, -25, 0],
                  y: [0, -20, 15, 0],
                }
          }
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-10 left-1/3 h-72 w-72 rounded-full bg-teal-500/10 blur-3xl"
        />
      </div>
    </>
  );
}
