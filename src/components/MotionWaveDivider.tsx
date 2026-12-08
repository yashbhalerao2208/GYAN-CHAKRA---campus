import { motion } from 'framer-motion';

interface MotionWaveDividerProps {
  reducedMotion: boolean;
}

/**
 * Crisp technical telemetry & dual-wave signal divider connecting the Hero Bento to the Live Stage.
 */
export function MotionWaveDivider({ reducedMotion }: MotionWaveDividerProps) {
  return (
    <div aria-hidden="true" className="relative my-1.5 h-11 w-full overflow-hidden">
      <svg viewBox="0 0 1200 44" preserveAspectRatio="none" className="h-full w-full">
        <defs>
          <linearGradient id="wave-grad-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="30%" stopColor="#38bdf8" stopOpacity="0.75" />
            <stop offset="50%" stopColor="#818cf8" stopOpacity="0.85" />
            <stop offset="70%" stopColor="#2dd4bf" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Horizontal reference rail */}
        <line x1="0" y1="22" x2="1200" y2="22" stroke="#334155" strokeOpacity="0.35" strokeWidth="1" />

        {/* Primary kinetic signal wave */}
        <motion.path
          d="M0 22 Q 150 4, 300 22 T 600 22 T 900 22 T 1200 22"
          fill="none"
          stroke="url(#wave-grad-1)"
          strokeWidth="2"
          strokeDasharray="8 5"
          className={reducedMotion ? '' : 'gc-flow-chord'}
          initial={reducedMotion ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Secondary counter wave */}
        <path
          d="M0 22 Q 150 40, 300 22 T 600 22 T 900 22 T 1200 22"
          fill="none"
          stroke="#6366f1"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />

        {/* Calibration Nodes */}
        {[300, 600, 900].map((nx) => (
          <g key={nx}>
            <circle cx={nx} cy="22" r="3.5" fill="#0b1120" stroke="#38bdf8" strokeWidth="1.5" />
            <line x1={nx} y1="10" x2={nx} y2="34" stroke="#38bdf8" strokeOpacity="0.25" strokeWidth="1" />
          </g>
        ))}

        {/* Traveling telemetry pulses */}
        {!reducedMotion && (
          <>
            <motion.circle
              r="3.8"
              fill="#38bdf8"
              initial={{ cx: 0, cy: 22 }}
              animate={{ cx: [0, 1200] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'linear' }}
            />
            <motion.circle
              r="3"
              fill="#2dd4bf"
              initial={{ cx: 1200, cy: 22 }}
              animate={{ cx: [1200, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'linear' }}
            />
          </>
        )}
      </svg>
    </div>
  );
}
