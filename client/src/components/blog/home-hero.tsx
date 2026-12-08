import { motion } from 'framer-motion';
import { Link } from 'wouter';
import { useTranslation } from 'react-i18next';
import { useSiteConfig } from '../../hooks/useSiteConfig';

type Props = { name: string; description: string; total?: number; tags: number; updated?: string };

export function HomeHero({ name, description, total, tags, updated }: Props) {
  const { t } = useTranslation();
  const site = useSiteConfig();
  const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: .35 } } };
  return <motion.header className={`jr-hero jr-home-hero${site.journalHeroTerminal ? '' : ' jr-home-hero-solo'}`} initial="hidden" animate="show" variants={{show:{transition:{staggerChildren:.08}}}}>
    <div>
      <motion.small variants={item}>FIELD NOTES　/　01</motion.small>
      <motion.h1 variants={item}>{name}</motion.h1>
      <motion.p variants={item}>{description}</motion.p>
      <motion.div variants={item} className="jr-actions"><Link className="jr-cta" href="/blog">{t('journal.read')} <span aria-hidden="true">→</span></Link><Link className="jr-secondary" href="/about">{t('about.title')}</Link></motion.div>
    </div>
    {site.journalHeroTerminal && (
      <motion.div variants={item} className="jr-terminal">
        <small>~/journal</small>
        <p><b>$</b> whoami</p><samp>{name}</samp>
        <p><b>$</b> ls ./notes</p>
        <dl><div><dt>{t('article.title')}</dt><dd>{total ?? '—'}</dd></div><div><dt>{t('hashtags')}</dt><dd>{total === undefined ? '—' : tags}</dd></div>{updated && <div><dt>mtime</dt><dd><time dateTime={updated}>{updated.slice(0,10)}</time></dd></div>}</dl>
      </motion.div>
    )}
  </motion.header>;
}
