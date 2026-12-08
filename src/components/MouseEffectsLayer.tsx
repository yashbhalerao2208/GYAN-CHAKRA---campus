import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

interface MouseEffectsLayerProps {
  reducedMotion: boolean;
}

interface ClickBurst {
  id: number;
  x: number;
  y: number;
}

interface TrailSpark {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
}

const SPARK_COLORS = ['#38bdf8', '#818cf8', '#2dd4bf', '#a78bfa'];

/**
 * High-craft GPU-composited motion-graphic pointer system:
 * 1. Soft multi-stop ambient spotlight aura.
 * 2. Rotating segmented SVG Orbital Reticle that locks-on when hovering interactive controls.
 * 3. Velocity-driven geometric spark trail following fast pointer movement.
 * 4. Dual concentric shockwave + 8-ray SVG starburst on click.
 */
export function MouseEffectsLayer({ reducedMotion }: MouseEffectsLayerProps) {
  const [active, setActive] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [bursts, setBursts] = useState<ClickBurst[]>([]);
  const [sparks, setSparks] = useState<TrailSpark[]>([]);

  const lastPosRef = useRef<{ x: number; y: number; time: number }>({
    x: 0,
    y: 0,
    time: 0,
  });
  const counterRef = useRef(0);

  const cursorX = useMotionValue(-200);
  const cursorY = useMotionValue(-200);

  const ringX = useSpring(cursorX, { stiffness: 380, damping: 26, mass: 0.4 });
  const ringY = useSpring(cursorY, { stiffness: 380, damping: 26, mass: 0.4 });

  const auraX = useSpring(cursorX, { stiffness: 110, damping: 22, mass: 0.85 });
  const auraY = useSpring(cursorY, { stiffness: 110, damping: 22, mass: 0.85 });

  useEffect(() => {
    if (reducedMotion) {
      setActive(false);
      setSparks([]);
      setBursts([]);
      return;
    }

    const isFine = window.matchMedia?.('(pointer: fine)').matches;
    if (!isFine) return;

    const onMove = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      setActive(true);

      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('button, a, [role="button"], input, select, label'),
      );
      setHoverInteractive(interactive);

      const now = performance.now();
      const prev = lastPosRef.current;
      const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);

      if (dist > 22 && now - prev.time > 28) {
        counterRef.current += 1;
        const id = counterRef.current;
        const vx = Math.max(-24, Math.min(24, (e.clientX - prev.x) * -0.3));
        const vy = Math.max(-24, Math.min(24, (e.clientY - prev.y) * -0.3));
        const color = SPARK_COLORS[id % SPARK_COLORS.length]!;

        lastPosRef.current = { x: e.clientX, y: e.clientY, time: now };
        setSparks((s) => [...s.slice(-10), { id, x: e.clientX, y: e.clientY, dx: vx, dy: vy, color }]);
        window.setTimeout(() => {
          setSparks((s) => s.filter((item) => item.id !== id));
        }, 480);
      }
    };

    const onDown = (e: MouseEvent) => {
      setIsPressed(true);
      counterRef.current += 1;
      const id = counterRef.current;
      setBursts((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 680);
    };

    const onUp = () => setIsPressed(false);
    const onLeave = () => setActive(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [reducedMotion, cursorX, cursorY]);

  if (reducedMotion || !active) return null;

  const rayAngles = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {/* Multi-color Ambient Spotlight Aura */}
      <motion.div
        className="absolute left-0 top-0 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-sky-400/10 via-indigo-500/10 to-teal-400/10 blur-2xl"
        style={{ x: auraX, y: auraY }}
      />

      {/* Velocity-Driven Geometric Spark Trail */}
      <AnimatePresence>
        {sparks.map((sp) => (
          <motion.div
            key={sp.id}
            initial={{ opacity: 0.9, scale: 1, x: 0, y: 0, rotate: 0 }}
            animate={{ opacity: 0, scale: 0.15, x: sp.dx, y: sp.dy, rotate: 90 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            style={{ left: sp.x, top: sp.y, backgroundColor: sp.color }}
            className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-[1px]"
          />
        ))}
      </AnimatePresence>

      {/* Rotating Segmented SVG Orbital Reticle */}
      <motion.div className="absolute left-0 top-0" style={{ x: ringX, y: ringY }}>
        <motion.div
          animate={{
            scale: isPressed ? 0.72 : hoverInteractive ? 1.45 : 1,
            rotate: hoverInteractive ? 45 : 0,
          }}
          transition={{ type: 'spring', stiffness: 460, damping: 26 }}
          className="-translate-x-1/2 -translate-y-1/2"
        >
          <svg width="46" height="46" viewBox="0 0 46 46" className="overflow-visible">
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '23px 23px' }}
            >
              <circle
                cx="23"
                cy="23"
                r="17"
                fill="none"
                stroke={hoverInteractive ? '#2dd4bf' : '#38bdf8'}
                strokeOpacity="0.7"
                strokeWidth="1.5"
                strokeDasharray="11 7 4 7"
              />
            </motion.g>
            <motion.g
              animate={{ rotate: -360 }}
              transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '23px 23px' }}
            >
              <circle
                cx="23"
                cy="23"
                r="12"
                fill="none"
                stroke={hoverInteractive ? '#38bdf8' : '#818cf8'}
                strokeOpacity="0.5"
                strokeWidth="1.2"
                strokeDasharray="6 10"
              />
            </motion.g>
          </svg>
        </motion.div>
      </motion.div>

      {/* Glowing Core Pointer Dot */}
      <motion.div className="absolute left-0 top-0" style={{ x: cursorX, y: cursorY }}>
        <motion.div
          animate={{
            scale: isPressed ? 1.7 : hoverInteractive ? 0.65 : 1,
            backgroundColor: hoverInteractive ? '#2dd4bf' : '#38bdf8',
          }}
          transition={{ duration: 0.12 }}
          className="h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_12px_rgba(56,189,248,0.95)]"
        />
      </motion.div>

      {/* Dual Concentric Shockwave + 8-Ray SVG Starburst on Click */}
      <AnimatePresence>
        {bursts.map((b) => (
          <motion.div
            key={b.id}
            initial={{ opacity: 1, scale: 0.35 }}
            animate={{ opacity: 0, scale: 2.2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            style={{ left: b.x, top: b.y }}
            className="absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2"
          >
            <svg width="64" height="64" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r="18"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
              />
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="#818cf8"
                strokeOpacity="0.7"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              {rayAngles.map((deg) => (
                <line
                  key={deg}
                  x1="32"
                  y1="6"
                  x2="32"
                  y2="14"
                  stroke="#2dd4bf"
                  strokeWidth="2"
                  strokeLinecap="round"
                  transform={`rotate(${deg} 32 32)`}
                />
              ))}
            </svg>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
