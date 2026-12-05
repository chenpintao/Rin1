import type { FeedListResponse } from '@rin/api';
import { useContext, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useSearch } from 'wouter';
import { motion, MotionConfig } from 'framer-motion';
import { client } from '../app/runtime';
import { useSiteConfig } from '../hooks/useSiteConfig';
import { ProfileContext } from '../state/profile';
import './journal.css';
import { JournalContacts } from '../components/journal-contacts';
import { HomeHero } from '../components/blog/home-hero';
import { BlogSidebar } from '../components/blog/blog-sidebar';
import { CATEGORY_TAGS as categories, getPostCategory, getPostTags, getPostHref as href, formatPostDate } from '../utils/post-meta';

type Post = FeedListResponse['data'][number];
const category = (p: Post) => getPostCategory(p.hashtags);
const date = (p: Post) => formatPostDate(p.createdAt);
const enter = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: .36 } } };

function usePosts(enabled: boolean) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [status, setStatus] = useState<'loading'|'ready'|'error'>('loading');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    async function load() {
      setStatus('loading');
      const result = new Map<number, Post>();
      for (let page = 1; active; page++) {
        const { data } = await client.feed.list({ page, limit: 50, type: 'normal' });
        if (!data || !Array.isArray(data.data)) throw new Error('feed');
        const before = result.size;
        data.data.forEach(p => result.set(p.id, p));
        if (!data.hasNext || before === result.size) break;
      }
      if (active) { setPosts([...result.values()]); setStatus('ready'); }
    }
    load().catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [enabled, attempt]);
  return { posts, status, retry: () => retry(a => a + 1) };
}

function Card({ post }: { post: Post }) {
  return <motion.article className="jr-card" variants={enter} initial="hidden" whileInView="show" viewport={{ once: true }}>
    <small>{date(post)}　/　{category(post) || 'NOTE'}</small>
    <h3><Link href={href(post)}>{post.title}</Link></h3><p>{post.summary}</p>
    <div className="jr-chips">{getPostTags(post.hashtags).map(tag => <Link key={tag.id} href={'/blog?tag=' + encodeURIComponent(tag.name)}>#{tag.name}</Link>)}</div>
  </motion.article>;
}

export function Journal({ view }: { view: 'home'|'blog'|'tags'|'archive'|'about' }) {
  const site = useSiteConfig();
  const { t } = useTranslation();
  const admin = useContext(ProfileContext)?.permission;
  const { posts, status, retry } = usePosts(view !== 'about');
  const params = new URLSearchParams(useSearch());
  const [, navigate] = useLocation();
  const tag = params.get('tag') || '', cat = params.get('category') || '', q = params.get('q') || '';
  const [count, setCount] = useState(6);
  useEffect(() => setCount(6), [tag, cat, q, view]);
  const tags = [...new Set(posts.flatMap(p => p.hashtags.map(h => h.name)))].sort();
  const filtered = posts.filter(p => (!cat || category(p) === cat) && (!tag || p.hashtags.some(h => h.name === tag)) && [p.title, p.summary, ...p.hashtags.map(h => h.name)].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
  const months = [...new Set(posts.map(p => date(p).slice(0, 7)))].sort().reverse();
  function filter(key: string, value: string) {
    if (value) params.set(key, value); else params.delete(key);
    navigate('/' + view + (params.size ? '?' + params.toString() : ''), { replace: true });
  }
  const title = { home: site.name, blog: t('article.title'), tags: t('hashtags'), archive: t('journal.archive', '归档'), about: t('about.title') }[view];
  return <MotionConfig reducedMotion="user"><main className="jr"><Helmet><title>{view === 'home' ? site.name : title + ' · ' + site.name}</title></Helmet>
    {view === 'home' ? <HomeHero name={site.name} description={site.description} total={status === 'ready' ? posts.length : undefined} tags={tags.length} updated={posts.reduce((latest,p) => p.updatedAt > latest ? p.updatedAt : latest,'')} /> : <motion.header className="jr-hero" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: .08 } } }}>
      <motion.small variants={enter}>FIELD NOTES　 /　 {view.toUpperCase()}</motion.small>
      <motion.h1 variants={enter}>{title}</motion.h1>
      <motion.p variants={enter}>{site.description}</motion.p>
    </motion.header>}
    <div className="jr-grid"><section>
      {view === 'about' ? <article className="jr-card"><small>PROFILE.SH</small><h2>$ whoami</h2><p>{site.name} · {site.description}</p><h3>$ stack</h3><p>React · TypeScript · Cloudflare Workers · D1</p><JournalContacts /></article> : <>
        {view === 'home' && <h2>{t('journal.latest', '最新文章')}</h2>}
        {view === 'blog' && <div className="jr-card jr-filters"><input type="search" placeholder={t('journal.search', '搜索文章')} aria-label={t('journal.search', '搜索文章')} value={q} onChange={e => filter('q', e.target.value)} /><select aria-label={t('journal.category', '分类')} value={cat} onChange={e => filter('category', e.target.value)}><option value="">{t('journal.categories', '全部分类')}</option>{categories.map(c => <option key={c}>{c}</option>)}</select><select aria-label={t('hashtags')} value={tag} onChange={e => filter('tag', e.target.value)}><option value="">{t('hashtags')}</option>{tags.map(s => <option key={s}>{s}</option>)}</select></div>}
        {view === 'tags' && <div className="jr-chips jr-card">{tags.map(s => <button type="button" aria-pressed={tag === s} key={s} onClick={() => filter('tag', tag === s ? '' : s)}>#{s}</button>)}</div>}
        {status === 'loading' ? <p role="status">{t('journal.loading','正在读取文章…')}</p> : status === 'error' ? <p role="alert">{t('journal.error','文章读取失败。')} <button onClick={retry}>{t('journal.retry','重试')}</button></p> : !filtered.length ? <p>{t('journal.empty','没有匹配的文章。')}</p> : view === 'archive' ? months.map(month => <article className="jr-card" key={month} id={'month-' + month}><small>ARCHIVE</small><h2>{month}</h2>{posts.filter(p => date(p).startsWith(month)).sort((a,b) => date(b).localeCompare(date(a))).map(p => <p className="jr-entry" key={p.id}><small>{date(p)}</small>　<Link href={href(p)}>{p.title}</Link><br/><small>{p.hashtags.map(h => '#'+h.name).join('　')}</small></p>)}</article>) : <div key={[tag,cat,q].join('|')}>{filtered.slice(0, view === 'home' ? 5 : count).map(p => <Card key={p.id} post={p} />)}{view !== 'home' && count < filtered.length && <button className="jr-cta" onClick={() => setCount(count+6)}>{t('journal.more','加载更多')}</button>}</div>}
      </>}
    </section><BlogSidebar posts={posts} admin={Boolean(admin)} /></div>
  </main></MotionConfig>;
}
