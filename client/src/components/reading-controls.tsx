import { useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useSiteConfig } from '../hooks/useSiteConfig';

export function ReadingControls() {
  const { t } = useTranslation();
  const site = useSiteConfig();
  const { scrollY, scrollYProgress } = useScroll();
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(() => window.scrollY > 600);
  useMotionValueEvent(scrollY, 'change', y => setVisible(y > 600));

  if (!site.journalReadingProgress && !site.journalBackToTop) return null;

  return <>
    {site.journalReadingProgress && (
      <motion.div
        aria-hidden="true"
        className="jr-progress"
        style={{ scaleX: scrollYProgress }}
      />
    )}
    {site.journalBackToTop && (
      <AnimatePresence>
        {visible && (
          <motion.button
            type="button"
            aria-label={t('journal.top', '返回顶部')}
            title={t('journal.top', '返回顶部')}
            className="jr-to-top"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : .18 }}
            onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })}
          >
            ↑
          </motion.button>
        )}
      </AnimatePresence>
    )}
  </>;
}
