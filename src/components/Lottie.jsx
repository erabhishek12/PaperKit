import { useEffect, useRef } from 'react';

// Load the light SVG player once (no expressions/canvas needed → small bundle).
let lottiePromise = null;
const loadLottie = () => (lottiePromise ||= import('lottie-web/build/player/lottie_light.min.js').then((m) => m.default || m));

// Cache parsed JSON; clone per instance because lottie mutates animationData.
const cache = new Map();
const getAnimData = (src) => {
  if (!cache.has(src)) cache.set(src, fetch(src).then((r) => { if (!r.ok) throw new Error('anim ' + r.status); return r.json(); }));
  return cache.get(src);
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Lottie({ src, loop = true, autoplay = true, size = 64, className = '', style, onComplete, speed = 1 }) {
  const ref = useRef(null);
  const cbRef = useRef(onComplete);
  cbRef.current = onComplete;

  useEffect(() => {
    let anim = null;
    let cancelled = false;
    (async () => {
      try {
        const lottie = await loadLottie();
        const data = await getAnimData(src);
        if (cancelled || !ref.current) return;
        const reduce = prefersReducedMotion();
        anim = lottie.loadAnimation({
          container: ref.current,
          renderer: 'svg',
          loop: reduce ? false : loop,
          autoplay: reduce ? false : autoplay,
          animationData: JSON.parse(JSON.stringify(data)),
        });
        anim.setSpeed(speed);
        if (reduce) anim.goToAndStop(0, true);
        anim.addEventListener('complete', () => cbRef.current?.());
      } catch { /* animation is decorative — fail silently */ }
    })();
    return () => { cancelled = true; anim?.destroy(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, loop, autoplay, speed]);

  return <div ref={ref} className={`lottie ${className}`} style={{ width: size, height: size, flex: 'none', ...style }} aria-hidden="true" />;
}
