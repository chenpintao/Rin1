import { useEffect } from 'react';

/** Decorative pointer feedback; keyboard and reduced-motion users are unaffected. */
export function ClickSpark() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!event.detail || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const target = event.target;
      if (!(target instanceof Element) || !target.closest('.jr a, .jr button')) return;
      const spark = document.createElement('span');
      spark.className = 'jr-spark';
      spark.style.left = `${event.clientX}px`;
      spark.style.top = `${event.clientY}px`;
      for (let i = 0; i < 8; i++) {
        const particle = document.createElement('i');
        particle.style.setProperty('--angle', `${i * 45}deg`);
        spark.appendChild(particle);
      }
      document.body.appendChild(spark);
      spark.addEventListener('animationend', () => spark.remove(), { once: true });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
