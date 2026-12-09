import type { FeedListResponse } from '@rin/api';
import { Link } from 'wouter';
import { useTranslation } from 'react-i18next';
import { useSiteConfig } from '../../hooks/useSiteConfig';
import { getPostCategory, getPostHref, getPostTags } from '../../utils/post-meta';
import { JournalContacts } from '../journal-contacts';

export function BlogSidebar({posts, admin}: { posts: FeedListResponse['data']; admin: boolean }) {
  const site = useSiteConfig();
  const { t } = useTranslation();
  const categories = new Map<string,number>();
  const tags = new Map<string,number>();
  const newest = [...posts].sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  const years = [...new Set(posts.map(post => post.createdAt.slice(0, 4)).filter(year => /^\d{4}$/.test(year)))].sort().reverse();
  for (const post of posts) {
    const category = getPostCategory(post.hashtags);
    if (category) categories.set(category, (categories.get(category) ?? 0) + 1);
    for (const {name} of getPostTags(post.hashtags)) tags.set(name, (tags.get(name) ?? 0) + 1);
  }
  return <aside>
    <div className="jr-card"><small>AUTHOR</small>
      {site.avatar && <img className="jr-avatar" src={site.avatar} alt=""/>}
      <h2>{site.name}</h2><p>{site.description}</p><JournalContacts includeCustom={false} />
      <div className="jr-chips"><Link href="/about">{t('about.title')}</Link><Link href="/moments">{t('moments.title')}</Link><Link href="/friends">{t('friends.title')}</Link><a href="/rss.xml">RSS</a></div>
      {admin && <div className="jr-chips"><Link href="/?type=draft">{t('draft_bin')}</Link><Link href="/?type=unlisted">{t('unlisted')}</Link></div>}
    </div>
    {site.links.length > 0 && <div className="jr-card"><small>LINKS</small>
      <h3>{t('about.links', '链接')}</h3>
      <div className="jr-sidebar-links">
        {site.links.map((link) => (
          <a key={link.url} href={link.url} target="_blank" rel="me noopener noreferrer">
            <span>{link.label}</span>
            <i className="ri-arrow-right-up-line" aria-hidden="true" />
          </a>
        ))}
      </div>
    </div>}
    {posts.length > 0 && <div className="jr-card"><small>INDEX</small>
      <h3>{t('journal.category')}</h3><div className="jr-chips">{[...categories].map(([name,count]) => <Link key={name} href={'/blog?category='+encodeURIComponent(name)}>{name} · {count}</Link>)}</div>
      <h3>{t('hashtags')}</h3><div className="jr-chips">{[...tags].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).slice(0,20).map(([name,count]) => <Link key={name} href={'/tags?tag='+encodeURIComponent(name)} style={{fontSize:`${.8 + Math.min(.32,Math.log2(count)*.07)}rem`}}>#{name}</Link>)}</div>
      <h3>{t('journal.latest')}</h3>{newest.slice(0,5).map(p => <p key={p.id}><Link href={getPostHref(p)}>{p.title}</Link></p>)}
      <h3><Link href="/archive">{t('journal.archive')} →</Link></h3>
      <div className="jr-chips">{years.map(year => <Link key={year} href={'/archive#year-' + year}>{year}</Link>)}</div>
    </div>}
  </aside>;
}
