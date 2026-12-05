import { useEffect, useRef, useState } from "react"
import { Helmet } from 'react-helmet'
import { useTranslation } from "react-i18next"
import { FeedCard } from "../components/feed_card"
import { Waiting } from "../components/loading"
import { client } from "../app/runtime"

import { useSiteConfig } from "../hooks/useSiteConfig";
import { siteName } from "../utils/constants"
import { PageShell } from "../components/blog/page-shell";


type FeedsData = {
    name: string;
    id: number;
    createdAt: Date;
    updatedAt: Date;
    feeds: {
        hashtags: {
            name: string;
            id: number;
        }[];
        id: number;
        title: string | null;
        summary: string;
        content: string;
        createdAt: Date;
        updatedAt: Date;
        user: {
            id: number;
            username: string;
            avatar: string | null;
        };
    }[] | undefined;
}

export function HashtagPage({ name }: { name: string }) {
    const { t } = useTranslation()
    const siteConfig = useSiteConfig();
    const [status, setStatus] = useState<'loading' | 'idle'>('idle')
    const [hashtag, setHashtag] = useState<FeedsData>()
    const feedListClass = siteConfig.feedLayout === "masonry" ? "jr-legacy-cards columns-1 gap-5 md:columns-2" : "jr-legacy-cards flex flex-col";
    const hashtagFeeds = Array.isArray(hashtag?.feeds) ? hashtag.feeds : [];
    const ref = useRef("")
    function fetchFeeds() {
        client.tag.get(name).then(({ data }) => {
            if (data) {
                setHashtag(data as any)
                setStatus('idle')
            }
        })
    }
    useEffect(() => {
        if (ref.current === name) return
        setStatus('loading')
        fetchFeeds()
        ref.current = name
    }, [name])
    return (
        <>
            <Helmet>
                <title>{`${hashtag?.name} - ${siteConfig.name}`}</title>
                <meta property="og:site_name" content={siteName} />
                <meta property="og:title" content={hashtag?.name} />
                <meta property="og:image" content={siteConfig.avatar} />
                <meta property="og:type" content="article" />
                <meta property="og:url" content={document.URL} />
            </Helmet>
            <Waiting for={hashtag || status === 'idle'}>
                <PageShell kicker="FIELD NOTES / TAG" title={hashtag?.name || name} description={t('article.total$count', { count: hashtagFeeds.length })} aside={false}>
                    <Waiting for={status === 'idle'}>
                        <div className={feedListClass}>
                            {hashtagFeeds.map(({ id, ...feed }: any) => (
                                <FeedCard key={id} id={id} {...feed} />
                            ))}
                        </div>
                    </Waiting>
                </PageShell>
            </Waiting>
        </>
    )
}
