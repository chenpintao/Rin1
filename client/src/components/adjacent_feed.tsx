import type { AdjacentFeed, AdjacentFeedResponse } from "@rin/api";
import { useEffect, useState } from "react";
import { client } from "../app/runtime";
import { timeago } from "../utils/timeago.ts";
import { getPostHref } from "../utils/post-meta";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";

export function AdjacentSection({ id, setError }: { id: string, setError: (error: string) => void }) {
    const [adjacentFeeds, setAdjacentFeeds] = useState<AdjacentFeedResponse>();

    useEffect(() => {
        client.feed
            .adjacent(id)
            .then(({ data, error }) => {
                if (error) {
                    setError(error.value as string);
                } else if (data && typeof data !== "string") {
                    setAdjacentFeeds(data);
                }
            });
    }, [id, setError]);
    return (
        <div className="jr-adjacent">
            <AdjacentCard data={adjacentFeeds?.previousFeed} type="previous" />
            <AdjacentCard data={adjacentFeeds?.nextFeed} type="next" />
        </div>
    )
}

export function AdjacentCard({ data, type }: { data: AdjacentFeed | null | undefined, type: "previous" | "next" }) {
    const { t } = useTranslation()
    const isPrevious = type === "previous"
    const label = isPrevious ? "PREVIOUS" : "NEXT"
    if (!data) {
        return (
            <div className={`jr-card jr-adjacent-card ${isPrevious ? "is-previous" : "is-next"}`}>
                <small>{label}</small>
                <h3>{t('no_more')}</h3>
            </div>
        );
    }
    return (
        <Link
            href={getPostHref(data)}
            className={`jr-card jr-adjacent-card ${isPrevious ? "is-previous" : "is-next"}`}
        >
            <small>{label}</small>
            <h3>{data.title}</h3>
            <p className="jr-adjacent-meta">
                <time dateTime={data.createdAt} title={new Date(data.createdAt).toLocaleString()}>
                    {timeago(data.createdAt)}
                </time>
                {data.createdAt !== data.updatedAt && (
                    <span title={new Date(data.updatedAt).toLocaleString()}>
                        {t('feed_card.updated$time', { time: timeago(data.updatedAt) })}
                    </span>
                )}
            </p>
        </Link>
    )
}
