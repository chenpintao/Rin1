import type { FeedListResponse } from '@rin/api';
import type { ReactNode } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { Link } from 'wouter';
import { BlogSidebar } from './blog-sidebar';
import { ClickSpark } from './click-spark';
import { getPostCategory, getPostTags, getPostHref, formatPostDate } from '../../utils/post-meta';
import { journalBackgroundStyle, useSiteConfig } from '../../hooks/useSiteConfig';
import '../../page/journal.css';

export type PublicPost = FeedListResponse['data'][number];

export const enter = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: .36 } } };

export function PostCard({ post, badge }: { post: PublicPost; badge?: string }) {
  const category = getPostCategory(post.hashtags);
  return <motion.article className="jr-card" variants={enter} initial="hidden" whileInView="show" viewport={{ once: true }}>
    <small>{badge ? badge + '\u3000/\u3000' : ''}{formatPostDate(post.createdAt)}{'\u3000/\u3000'}{category || 'NOTE'}</small>
    <h3><Link href={getPostHref(post)}>{post.title}</Link></h3>
    {post.summary && <p>{post.summary}</p>}
    <div className="jr-chips">{getPostTags(post.hashtags).map(tag => <Link key={tag.id} href={'/tags?tag=' + encodeURIComponent(tag.name)}>#{tag.name}</Link>)}</div>
  </motion.article>;
}

export function PageShell({
  kicker,
  title,
  description,
  actions,
  children,
  posts,
  aside = true,
  admin = false,
}: {
  kicker: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  posts?: PublicPost[];
  aside?: boolean;
  admin?: boolean;
}) {
  const sidebarPosts = posts ?? [];
  const site = useSiteConfig();
  const showAside = aside && site.journalSidebar;
  return <MotionConfig reducedMotion="user">
    <main className="jr" style={journalBackgroundStyle(site.journalBackground)}>
      <ClickSpark />
      <motion.header className="jr-hero" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: .08 } } }}>
        <motion.small variants={enter}>{kicker}</motion.small>
        <motion.h1 variants={enter}>{title}</motion.h1>
        {description && <motion.p variants={enter}>{description}</motion.p>}
        {actions && <motion.div className="jr-hero-actions" variants={enter}>{actions}</motion.div>}
      </motion.header>
      <div className={showAside ? 'jr-grid' : 'jr-grid jr-grid-single'}>
        <section>{children}</section>
        {showAside ? <BlogSidebar posts={sidebarPosts} admin={admin} /> : null}
      </div>
    </main>
  </MotionConfig>;
}
