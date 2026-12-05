import { useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import { useTranslation } from 'react-i18next';

export function ReadingControls() {
  const { t } = useTranslation();
  const { scrollY, scrollYProgress } = useScroll();
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(() => window.scrollY > 600);
  useMotionValueEvent(scrollY, 'change', y => setVisible(y > 600));
  return <>
    <motion.div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-gradient-to-r from-cyan-400 to-blue-500" style={{ scaleX: scrollYProgress }} />
    <AnimatePresence>{visible && <motion.button type="button" aria-label={t('journal.top', '返回顶部')} title={t('journal.top', '返回顶部')} className="fixed bottom-6 right-5 z-30 h-11 w-11 rounded-full border border-slate-400/40 bg-w t-primary shadow-lg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .18 }} onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })}>↑</motion.button>}</AnimatePresence>
  </>;
}
