import type { Feed } from '@rin/api';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { client } from '../app/runtime';
import { ImageWithFallback } from '../components/image-with-fallback';
import { JournalContacts } from '../components/journal-contacts';
import { Markdown } from '../components/markdown';
import { PageShell, enter } from '../components/blog/page-shell';
import { useSiteConfig } from '../hooks/useSiteConfig';
import { formatPostDate } from '../utils/post-meta';

function isFeed(value: unknown): value is Feed {
  return Boolean(value) && typeof value === 'object' && typeof (value as Feed).content === 'string';
}

export function AboutPage() {
  const site = useSiteConfig();
  const { t } = useTranslation();
  const [feed, setFeed] = useState<Feed>();
  const [loading, setLoading] = useState(true);
  const bio = site.aboutBio || site.description || t('about.default_bio', '写代码，也写生活。这里记录我的思考、项目与日常。');
  const status = site.aboutStatus || t('about.default_status', '开放交流与合作');
  const skills = site.aboutSkills.length
    ? site.aboutSkills
    : ['React', 'TypeScript', 'Cloudflare Workers', 'D1'];

  useEffect(() => {
    let active = true;
    client.feed
      .get('about')
      .then(({ data }) => {
        if (active && isFeed(data)) setFeed(data);
      })
      .catch(() => {
        // The about article is optional. Fall back to the profile card when absent.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Helmet>
        <title>{`${t('about.title')} · ${site.name}`}</title>
        <meta name="description" content={bio} />
      </Helmet>
      <PageShell
        kicker="FIELD NOTES / ABOUT"
        title={t('about.title')}
        description={t('about.hero_desc', '关于我、这个站点，以及正在做的事。')}
        aside={false}
      >
        <div className="jr-about-grid">
          <motion.section className="jr-about-terminal" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: .07 } } }} aria-label={t('about.terminal', '个人终端')}>
            <div className="jr-terminal-bar" aria-hidden="true">
              <i />
              <i />
              <i />
              <span>{site.name.toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'profile'}.sh</span>
            </div>
            <div className="jr-terminal-body">
              <motion.p variants={enter}><b>$</b> whoami</motion.p>
              <motion.p className="jr-terminal-out" variants={enter}>{site.name}</motion.p>
              <motion.p variants={enter}>{bio}</motion.p>
              <motion.p variants={enter}><b>$</b> skills --list</motion.p>
              <motion.div className="jr-about-skills" variants={enter}>
                {skills.map((skill) => <span key={skill}>{skill}</span>)}
              </motion.div>
              <motion.p variants={enter}><b>$</b> status</motion.p>
              <motion.p className="jr-terminal-status" variants={enter}><i aria-hidden="true" />{status}</motion.p>
              <motion.p variants={enter}><b>$</b> date +%Y</motion.p>
              <motion.p className="jr-terminal-out" variants={enter}>{new Date().getFullYear()}</motion.p>
            </div>
          </motion.section>

          <motion.aside className="jr-about-card jr-card" variants={enter} initial="hidden" animate="show" aria-label={t('about.profile', '个人资料')}>
            <ImageWithFallback src={site.avatar || '/avatar.png'} alt={site.name} className="jr-about-avatar" />
            <div className="jr-about-identity">
              <small>PROFILE</small>
              <h2>{site.name}</h2>
              <p>{site.description || bio}</p>
            </div>
            <span className="jr-about-status"><i aria-hidden="true" />{status}</span>
            <div className="jr-about-links">
              <span className="jr-about-links-title">{t('about.find_me', '找到我')}</span>
              <JournalContacts />
            </div>
            <div className="jr-about-counts">
              <span><b>{site.links.length}</b>{t('about.custom_links', '自定义链接')}</span>
              <span><b>{skills.length}</b>{t('about.skills', '技能')}</span>
            </div>
          </motion.aside>
        </div>

        <article className="jr-card jr-about-article">
          <small>PROFILE.MD</small>
          {loading ? (
            <p role="status">{t('about.loading', '正在读取关于文章…')}</p>
          ) : feed ? (
            <>
              <div className="jr-meta">
                <span>{formatPostDate(feed.createdAt)}</span>
                {feed.hashtags?.length ? <span>{feed.hashtags.map((tag) => `#${tag.name}`).join('　')}</span> : null}
              </div>
              <div className="jr-prose toc-content">
                <Markdown content={feed.content} />
              </div>
            </>
          ) : (
            <>
              <h2>{t('about.article_title', '关于这个站点')}</h2>
              <p>{bio}</p>
              <p className="jr-note">
                {t(
                  'about.article_hint',
                  '在后台发布一篇文章并把别名设为 about，它的正文就会显示在这里。',
                )}
              </p>
              <p>
                <a href="/friends">{t('friends.title')}</a>
                {' · '}
                <a href="/archive">{t('journal.archive', '归档')}</a>
                {' · '}
                <a href="/tags">{t('tags')}</a>
              </p>
            </>
          )}
        </article>
      </PageShell>
    </>
  );
}
