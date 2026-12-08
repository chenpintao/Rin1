import type { Feed, ProtectedFeed } from "@rin/api";
import { Modal } from "@rin/ui";
import { motion, MotionConfig } from "framer-motion";
import { useContext, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Helmet } from "react-helmet";
import { useTranslation } from "react-i18next";
import Popup from "reactjs-popup";
import { Link, useLocation } from "wouter";
import { useAlert, useConfirm } from "../components/dialog";
import { ImageWithFallback } from "../components/image-with-fallback";
import { Waiting } from "../components/loading";
import { Markdown } from "../components/markdown";
import { ReadingControls } from "../components/reading-controls";
import { client } from "../app/runtime";
import { ClientConfigContext } from "../state/config";
import { ProfileContext } from "../state/profile";
import { journalBackgroundStyle, useSiteConfig } from "../hooks/useSiteConfig";
import { siteName } from "../utils/constants";
import { timeago } from "../utils/timeago";
import { Tips } from "../components/tips";
import mermaid from "mermaid";
import { AdjacentSection } from "../components/adjacent_feed.tsx";
import { stripImageUrlMetadata } from "../utils/image-upload";
import { estimateReadingTime, formatPostDate, getPostCategory, getPostTags } from "../utils/post-meta";
import "./journal.css";

const enter = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: .32 } },
};

function isProtectedFeedPayload(payload: unknown): payload is ProtectedFeed {
  return typeof payload === "object" && payload !== null && (payload as ProtectedFeed).protected === true;
}

function extractFirstMarkdownImageUrl(content: string) {
  const match = /!\[.*?\]\((\S+?)(?:\s+"[^"]*")?\)/.exec(content);
  if (!match) {
    return undefined;
  }

  return stripImageUrlMetadata(match[1]);
}

function TagLinks({ tags }: { tags: { name: string }[] }) {
  return (
    <div className="jr-chips">
      {tags.map((tag) => (
        <Link key={tag.name} href={`/tags?tag=${encodeURIComponent(tag.name)}`}>
          #{tag.name}
        </Link>
      ))}
    </div>
  );
}

export function FeedPage({ id, TOC, clean }: { id: string, TOC: () => JSX.Element, clean: (id: string) => void }) {
  const { t } = useTranslation();
  const siteConfig = useSiteConfig();
  const profile = useContext(ProfileContext);
  const [feed, setFeed] = useState<Feed>();
  const [error, setError] = useState<string>();
  const [headImage, setHeadImage] = useState<string>();
  const [protectedFeed, setProtectedFeed] = useState<ProtectedFeed>();
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string>();
  const ref = useRef("");
  const [, setLocation] = useLocation();
  const { showAlert, AlertUI } = useAlert();
  const { showConfirm, ConfirmUI } = useConfirm();
  const [top, setTop] = useState<number>(0);
  const config = useContext(ClientConfigContext);
  const counterEnabled = config.getBoolean('counter.enabled');
  const hasAISummary = Boolean(feed?.ai_summary?.trim());
  const showAISummaryState = feed?.ai_summary_status === "pending" || feed?.ai_summary_status === "processing" || feed?.ai_summary_status === "failed";
  const hashtags = Array.isArray(feed?.hashtags) ? feed.hashtags : (Array.isArray(protectedFeed?.hashtags) ? protectedFeed.hashtags : []);
  const category = getPostCategory(hashtags);
  const tags = getPostTags(hashtags);
  const readingMinutes = feed ? estimateReadingTime(feed.content) : 0;

  // 文章内容区宽度拖拽调整：仅本次会话有效，刷新后恢复默认宽度
  const layoutRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [contentWidthPct, setContentWidthPct] = useState<number | null>(null);
  const [resizing, setResizing] = useState(false);
  const dragStateRef = useRef<{ centerX: number; containerWidth: number } | null>(null);

  function deleteFeed() {
    showConfirm(
      t("article.delete.title"),
      t("article.delete.confirm"),
      () => {
        if (!feed) return;
        client.feed
          .delete(feed.id)
          .then(({ error }) => {
            if (error) {
              showAlert(error.value as string);
            } else {
              showAlert(t("delete.success"));
              setLocation("/");
            }
          });
      })
  }

  function topFeed() {
    const isUnTop = !(top > 0)
    const topNew = isUnTop ? 1 : 0;
    showConfirm(
      isUnTop ? t("article.top.title") : t("article.untop.title"),
      isUnTop ? t("article.top.confirm") : t("article.untop.confirm"),
      () => {
        if (!feed) return;
        client.feed
          .setTop(feed.id, topNew)
          .then(({ error }) => {
            if (error) {
              showAlert(error.value as string);
            } else {
              showAlert(isUnTop ? t("article.top.success") : t("article.untop.success"));
              setTop(topNew);
            }
          });
      })
  }

  useEffect(() => {
    if (ref.current == id) return;
    setFeed(undefined);
    setError(undefined);
    setHeadImage(undefined);
    setProtectedFeed(undefined);
    setUnlockError(undefined);
    setUnlockPassword("");
    client.feed
      .get(id)
      .then(({ data, error }) => {
        if (error) {
          if (error.status === 403 && isProtectedFeedPayload(error.data)) {
            setProtectedFeed(error.data);
          } else {
            setError(error.value as string);
          }
        } else if (data && typeof data !== "string") {
          setTimeout(() => {
            setFeed(data as any);
            setTop(data.top || 0);
            const headImageUrl = extractFirstMarkdownImageUrl(data.content);
            if (headImageUrl) {
              setHeadImage(headImageUrl);
            }
            clean(id);
          }, 0);
        }
      });
    ref.current = id;
  }, [id]);

  function submitUnlock() {
    if (!protectedFeed || unlocking) return;
    if (!unlockPassword) {
      setUnlockError(t("article.unlock.password_required"));
      return;
    }
    setUnlocking(true);
    setUnlockError(undefined);
    client.feed
      .unlock(id, unlockPassword)
      .then(({ data, error }) => {
        setUnlocking(false);
        if (error) {
          const errorData = error.data as { success?: boolean; error?: string } | undefined;
          setUnlockError(errorData?.error || t("article.unlock.password_error"));
          return;
        }
        if (data?.success) {
          setProtectedFeed(undefined);
          setUnlockPassword("");
          client.feed.get(id).then(({ data, error }) => {
            if (error) {
              if (error.status === 403 && isProtectedFeedPayload(error.data)) {
                setProtectedFeed(error.data);
              } else {
                setError(error.value as string);
              }
            } else if (data && typeof data !== "string") {
              setTimeout(() => {
                setFeed(data as any);
                setTop(data.top || 0);
                const headImageUrl = extractFirstMarkdownImageUrl(data.content);
                if (headImageUrl) {
                  setHeadImage(headImageUrl);
                }
                clean(id);
              }, 0);
            }
          });
        }
      });
  }

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: "default",
    });
    mermaid.run({
      suppressErrors: true,
      nodes: document.querySelectorAll("pre.mermaid_default")
    }).then(() => {
      mermaid.initialize({
        startOnLoad: false,
        theme: "dark",
      });
      mermaid.run({
        suppressErrors: true,
        nodes: document.querySelectorAll("pre.mermaid_dark")
      });
    })
  }, [feed]);

  // 内容区以页面中心为轴对称缩放：宽度 = 2 * 指针到页面中心的距离
  function beginResize(e: ReactPointerEvent<HTMLDivElement>) {
    const layout = layoutRef.current;
    if (!layout) return;
    e.preventDefault();
    const rect = layout.getBoundingClientRect();
    dragStateRef.current = { centerX: rect.left + rect.width / 2, containerWidth: rect.width };
    setContentWidthPct((prev) => {
      if (prev != null) return prev;
      const mainRect = mainRef.current?.getBoundingClientRect();
      if (!mainRect || rect.width === 0) return prev;
      return Math.min(96, Math.max(30, Math.round((mainRect.width / rect.width) * 100)));
    });
    setResizing(true);
  }

  function resetContentWidth() {
    setContentWidthPct(null);
  }

  useEffect(() => {
    if (!resizing) return;
    const handleMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag || drag.containerWidth === 0) return;
      const pct = (2 * Math.abs(e.clientX - drag.centerX) / drag.containerWidth) * 100;
      setContentWidthPct(Math.min(96, Math.max(30, Math.round(pct))));
    };
    const stop = () => setResizing(false);
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [resizing]);

  useEffect(() => {
    if (!resizing) return;
    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
    };
  }, [resizing]);

  const tocWrapRef = useRef<HTMLElement>(null);
  const [tocAvailable, setTocAvailable] = useState(true);
  useEffect(() => {
    const el = tocWrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setTocAvailable((entry?.contentRect.width ?? 0) >= 320);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [siteConfig.journalToc, feed]);

  const resizeHandles = (
    <>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={t("article.resize.aria")}
        title={t("article.resize.reset")}
        onPointerDown={beginResize}
        onDoubleClick={resetContentWidth}
        className={`jr-resize is-left ${resizing ? "is-active" : ""}`}
      >
        <span />
      </div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={t("article.resize.aria")}
        title={t("article.resize.reset")}
        onPointerDown={beginResize}
        onDoubleClick={resetContentWidth}
        className={`jr-resize is-right ${resizing ? "is-active" : ""}`}
      >
        <span />
      </div>
    </>
  );

  return (
    <Waiting for={feed || error || protectedFeed}>
      <MotionConfig reducedMotion="user">
        <div
          ref={layoutRef}
          className="jr jr-reading flex flex-row justify-center"
          style={journalBackgroundStyle(siteConfig.journalBackground)}
        >
          {feed && <ReadingControls />}
          {(feed || protectedFeed) && (
            <Helmet>
              <title>{`${(feed ?? protectedFeed)?.title ?? "Unnamed"} - ${siteConfig.name}`}</title>
              <meta property="og:site_name" content={siteName} />
              <meta property="og:title" content={(feed ?? protectedFeed)?.title ?? ""} />
              <meta property="og:image" content={headImage ?? siteConfig.avatar} />
              <meta property="og:type" content="article" />
              <meta property="og:url" content={document.URL} />
              <meta
                name="og:description"
                content={
                  feed
                    ? feed.content.length > 200
                      ? feed.content.substring(0, 200)
                      : feed.content
                    : (protectedFeed?.summary ?? "").slice(0, 200)
                }
              />
              {feed && <meta name="author" content={feed.user.username} />}
              <meta name="keywords" content={hashtags.map(({ name }) => name).join(", ")} />
              <meta
                name="description"
                content={
                  feed
                    ? feed.content.length > 200
                      ? feed.content.substring(0, 200)
                      : feed.content
                    : (protectedFeed?.summary ?? "").slice(0, 200)
                }
              />
            </Helmet>
          )}

          {error && (
            <main className="wauto">
              <article className="jr-article jr-error">
                <small>ERROR</small>
                <h1>{error}</h1>
                {error === "Not found" && id === "about" && <Tips value={t("about.notfound")} />}
                <button type="button" className="jr-btn" onClick={() => (window.location.href = "/")}>
                  {t("index.back")}
                </button>
              </article>
            </main>
          )}

          {protectedFeed && !feed && !error && (
            <main className="wauto">
              <article className="jr-article jr-locked" aria-label={protectedFeed.title ?? "Unnamed"}>
                <i className="ri-lock-2-line jr-lock-icon" aria-hidden="true" />
                <small>PROTECTED NOTE</small>
                <h1>{protectedFeed.title ?? t("article.unlock.untitled")}</h1>
                {protectedFeed.summary && <p>{protectedFeed.summary}</p>}
                <div className="jr-meta">
                  <span title={new Date(protectedFeed.createdAt).toLocaleString()}>
                    {t("feed_card.published$time", { time: timeago(protectedFeed.createdAt) })}
                  </span>
                  {protectedFeed.createdAt !== protectedFeed.updatedAt && (
                    <span title={new Date(protectedFeed.updatedAt).toLocaleString()}>
                      {t("feed_card.updated$time", { time: timeago(protectedFeed.updatedAt) })}
                    </span>
                  )}
                  {counterEnabled && (protectedFeed.pv > 0 || protectedFeed.uv > 0) && (
                    <span>PV {protectedFeed.pv} · UV {protectedFeed.uv}</span>
                  )}
                </div>
                {tags.length > 0 && <TagLinks tags={tags} />}
                <form
                  className="jr-unlock-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    submitUnlock();
                  }}
                >
                  <label htmlFor="unlock-password" className="sr-only">{t("article.unlock.password_placeholder")}</label>
                  <div className="jr-unlock-field">
                    <i className="ri-key-2-line" aria-hidden="true" />
                    <input
                      id="unlock-password"
                      className="jr-field"
                      type="password"
                      autoFocus
                      autoComplete="current-password"
                      placeholder={t("article.unlock.password_placeholder")}
                      value={unlockPassword}
                      onChange={(e) => {
                        setUnlockPassword(e.target.value);
                        if (unlockError) setUnlockError(undefined);
                      }}
                    />
                  </div>
                  {unlockError && <p className="jr-unlock-error" role="alert">{unlockError}</p>}
                  <button type="submit" className="jr-btn" disabled={unlocking}>
                    {unlocking ? t("article.unlock.submitting") : t("article.unlock.submit")}
                  </button>
                </form>
              </article>
            </main>
          )}

          {feed && !error && (
            <>
              {siteConfig.journalToc && <div className={contentWidthPct == null ? "xl:w-64" : "hidden lg:block min-w-0 flex-1"} />}
              <main
                ref={mainRef}
                className={`relative ${contentWidthPct == null ? "wauto" : "shrink-0"} transition-[width] ease-out ${resizing ? "duration-100" : "duration-300"}`}
                style={contentWidthPct != null ? { width: `${contentWidthPct}%` } : undefined}
              >
                <motion.article
                  className="jr-article"
                  aria-label={feed.title ?? "Unnamed"}
                  initial="hidden"
                  animate="show"
                  variants={{ show: { transition: { staggerChildren: .055 } } }}
                >
                  <header className="jr-article-head">
                    <motion.small variants={enter}>
                      {formatPostDate(feed.createdAt)}　/　{category || "NOTE"}
                    </motion.small>
                    <motion.h1 variants={enter}>{feed.title}</motion.h1>
                    <motion.div className="jr-meta" variants={enter}>
                      <span title={new Date(feed.createdAt).toLocaleString()}>
                        {t("feed_card.published$time", { time: timeago(feed.createdAt) })}
                      </span>
                      {feed.createdAt !== feed.updatedAt && (
                        <span title={new Date(feed.updatedAt).toLocaleString()}>
                          {t("feed_card.updated$time", { time: timeago(feed.updatedAt) })}
                        </span>
                      )}
                      <span>{readingMinutes} MIN READ</span>
                      {counterEnabled && <span>PV {feed.pv} · UV {feed.uv}</span>}
                    </motion.div>
                    {tags.length > 0 && (
                      <motion.div variants={enter}>
                        <TagLinks tags={tags} />
                      </motion.div>
                    )}
                    {profile?.permission && (
                      <motion.div className="jr-admin-actions" variants={enter}>
                        <button
                          type="button"
                          aria-label={top > 0 ? t("untop.title") : t("top.title")}
                          title={top > 0 ? t("untop.title") : t("top.title")}
                          onClick={topFeed}
                          className={`jr-icon-btn ${top > 0 ? "is-active" : ""}`}
                        >
                          <i className="ri-skip-up-line" aria-hidden="true" />
                        </button>
                        <Link
                          aria-label={t("edit")}
                          title={t("edit")}
                          href={`/admin/writing/${feed.id}`}
                          className="jr-icon-btn"
                        >
                          <i className="ri-edit-2-line" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          aria-label={t("delete.title")}
                          title={t("delete.title")}
                          onClick={deleteFeed}
                          className="jr-icon-btn is-danger"
                        >
                          <i className="ri-delete-bin-7-line" aria-hidden="true" />
                        </button>
                      </motion.div>
                    )}
                  </header>

                  <hr className="jr-rule" />

                  {(hasAISummary || showAISummaryState) && (
                    <motion.section className="jr-summary" variants={enter} aria-label={t('ai_summary.title')}>
                      <div className="jr-summary-head">
                        <span className="jr-summary-title">
                          <i className="ri-sparkling-2-fill" aria-hidden="true" /> {t('ai_summary.title')}
                        </span>
                        {showAISummaryState ? (
                          <span className="jr-summary-status">
                            {t(`ai_summary.status.${feed.ai_summary_status}`)}
                          </span>
                        ) : null}
                      </div>
                      <p>{hasAISummary ? feed.ai_summary : t(`ai_summary.message.${feed.ai_summary_status}`)}</p>
                      {feed.ai_summary_status === "failed" && feed.ai_summary_error ? (
                        <p className="jr-summary-error">{feed.ai_summary_error}</p>
                      ) : null}
                    </motion.section>
                  )}

                  <div className="jr-prose toc-content">
                    <Markdown content={feed.content} />
                  </div>

                  <footer className="jr-article-foot">
                    {tags.length > 0 ? <TagLinks tags={tags} /> : <span />}
                    <div className="jr-author">
                      <ImageWithFallback
                        src={feed.user.avatar || "/avatar.png"}
                        alt={feed.user.username}
                        className=""
                      />
                      <div className="min-w-0">
                        <small>AUTHOR</small>
                        <span className="jr-author-name">{feed.user.username}</span>
                      </div>
                    </div>
                  </footer>
                </motion.article>

                <AdjacentSection id={String(feed.id)} setError={setError} />
                <Comments id={`${feed.id}`} />
                <div className="h-16" />
                {resizeHandles}
              </main>

              {siteConfig.journalToc && (
                <aside ref={tocWrapRef} className={contentWidthPct == null ? "w-80 hidden lg:block relative" : "relative hidden lg:block min-w-0 flex-1"}>
                  <div className={`jr-toc sticky top-[5.5rem] w-80 ${contentWidthPct != null && !tocAvailable ? "hidden" : ""}`}>
                    <TOC />
                  </div>
                </aside>
              )}
            </>
          )}
        </div>
      </MotionConfig>

      {resizing && contentWidthPct != null && (
        <div className="jr jr-width-badge">
          <i className="ri-contract-left-right-line" aria-hidden="true" />
          <span>{contentWidthPct}%</span>
        </div>
      )}
      <AlertUI />
      <ConfirmUI />
    </Waiting>
  );
}

export function TOCHeader({ TOC }: { TOC: () => JSX.Element }) {
  const site = useSiteConfig();
  const [isOpened, setIsOpened] = useState(false);

  if (!site.journalToc) return null;

  return (
    <div className="shrink-0 lg:hidden">
      <button
        type="button"
        onClick={() => setIsOpened(true)}
        aria-label="Table of contents"
        className="flex h-10 w-10 items-center justify-center rounded-full"
      >
        <i className="ri-menu-2-line text-neutral-500 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 ri-lg md:ri-sm md:t-secondary"></i>
      </button>
      <Modal
        isOpen={isOpened}
        onRequestClose={() => setIsOpened(false)}
        contentLabel="Table of contents"
        size="lg"
        panelClassName="p-4"
      >
        <div className="jr jr-modal-toc">
          <div className="jr-toc">
            <TOC />
          </div>
        </div>
      </Modal>
    </div>
  );
}

function CommentInput({
  id,
  onRefresh,
}: {
  id: string;
  onRefresh: () => void;
}) {
  const { t } = useTranslation();
  const [content, setContent] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestWebsite, setGuestWebsite] = useState("");
  const [error, setError] = useState("");
  const { showAlert, AlertUI } = useAlert();
  const profile = useContext(ProfileContext);
  const [, setLocation] = useLocation();
  const config = useContext(ClientConfigContext);
  const rawGuest = config.get('comment.guest.enabled');
  const guestEnabled = rawGuest !== false && rawGuest !== 'false';

  function errorHumanize(error: string) {
    if (error === "Unauthorized") return t("login.required");
    else if (error === "Content is required") return t("comment.empty");
    else if (error === "Guest name is required") return t("comment.guest_name_required");
    return error;
  }

  function submit() {
    if (profile) {
      client.comment
        .create(parseInt(id), { content })
        .then(({ error }) => {
          if (error) {
            setError(errorHumanize(error.value as string));
          } else {
            setContent("");
            setError("");
            showAlert(t("comment.success"), () => {
              onRefresh();
            });
          }
        });
    } else if (guestEnabled) {
      if (!guestName.trim()) {
        setError(t("comment.guest_name_required"));
        return;
      }
      client.comment
        .create(parseInt(id), {
          content,
          guestName: guestName.trim(),
          guestEmail: guestEmail.trim() || undefined,
          guestWebsite: guestWebsite.trim() || undefined,
        })
        .then(({ error }) => {
          if (error) {
            setError(errorHumanize(error.value as string));
          } else {
            setContent("");
            setGuestName("");
            setGuestEmail("");
            setGuestWebsite("");
            setError("");
            showAlert(t("comment.success"), () => {
              onRefresh();
            });
          }
        });
    } else {
      setLocation('/login');
    }
  }

  return (
    <div className="jr-card jr-comment-form">
      <small>COMMENT</small>
      <label htmlFor="comment">{t("comment.title")}</label>
      {profile ? (
        <textarea
          id="comment"
          placeholder={t("comment.placeholder.title")}
          className="jr-field jr-comment-textarea"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      ) : guestEnabled ? (
        <>
          <div className="jr-form-grid">
            <input
              type="text"
              aria-label={t("comment.guest_name_placeholder")}
              placeholder={t("comment.guest_name_placeholder")}
              className="jr-field"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
            />
            <input
              type="email"
              aria-label={t("comment.guest_email_placeholder")}
              placeholder={t("comment.guest_email_placeholder")}
              className="jr-field"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
            />
            <input
              type="url"
              aria-label={t("comment.guest_website_placeholder")}
              placeholder={t("comment.guest_website_placeholder")}
              className="jr-field jr-form-full"
              value={guestWebsite}
              onChange={(e) => setGuestWebsite(e.target.value)}
            />
          </div>
          <textarea
            id="comment"
            placeholder={t("comment.placeholder.title")}
            className="jr-field jr-comment-textarea"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </>
      ) : (
        <div className="jr-comment-login">
          <p>{t("login.required")}</p>
          <button type="button" className="jr-btn" onClick={() => setLocation('/login')}>
            {t("login.required")}
          </button>
        </div>
      )}
      {error && <p className="jr-comment-error" role="alert">{error}</p>}
      {(profile || guestEnabled) && <button type="button" className="jr-btn jr-comment-submit" onClick={submit}>
        {t("comment.submit")}
      </button>}
      <AlertUI />
    </div>
  );
}

type Comment = {
  id: number;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  user?: {
    id: number;
    username: string;
    avatar: string | null;
    permission: number | null;
  } | null;
  guestName?: string;
  guestEmail?: string;
  guestWebsite?: string;
};

function Comments({ id }: { id: string }) {
  const config = useContext(ClientConfigContext);
  const [comments, setComments] = useState<Comment[]>([]);
  const [error, setError] = useState<string>();
  const ref = useRef("");
  const { t } = useTranslation();

  function loadComments() {
    client.comment
      .list(parseInt(id))
      .then(({ data, error }) => {
        if (error) {
          setError(error.value as string);
        } else if (data && Array.isArray(data)) {
          setComments(data as any);
        }
      });
  }
  useEffect(() => {
    if (ref.current == id) return;
    loadComments();
    ref.current = id;
  }, [id]);

  if (!config.getBoolean('comment.enabled')) return null;

  return (
    <section className="jr-comments" aria-label={t("comment.title")}>
      <div className="jr-comments-head">
        <small>DISCUSSION</small>
        <h2>{t("comment.title")}</h2>
      </div>
      <CommentInput id={id} onRefresh={loadComments} />
      {error && (
        <div className="jr-card jr-error">
          <h1>{error}</h1>
          <button type="button" className="jr-btn" onClick={loadComments}>
            {t("reload")}
          </button>
        </div>
      )}
      {comments.length > 0 && (
        <div>
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onRefresh={loadComments}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function CommentItem({
  comment,
  onRefresh,
}: {
  comment: Comment;
  onRefresh: () => void;
}) {
  const { showConfirm, ConfirmUI } = useConfirm();
  const { showAlert, AlertUI } = useAlert();
  const { t } = useTranslation();
  const profile = useContext(ProfileContext);
  const commenterName = comment.user?.username || comment.guestName || t("anonymous");
  const commenterAvatar = comment.user?.avatar || "/avatar.png";

  function deleteComment() {
    showConfirm(
      t("delete.comment.title"),
      t("delete.comment.confirm"),
      async () => {
        client.comment
          .delete(comment.id)
          .then(({ error }) => {
            if (error) {
              showAlert(error.value as string);
            } else {
              showAlert(t("delete.success"), () => {
                onRefresh();
              });
            }
          });
      })
  }

  const canDelete = Boolean(profile?.permission || (comment.user && profile?.id == comment.user.id));

  return (
    <div className="jr-comment">
      <ImageWithFallback
        src={commenterAvatar}
        alt={commenterName}
        className=""
      />
      <div className="jr-card">
        <div className="jr-comment-head">
          <span className="jr-comment-name">{commenterName}</span>
          {comment.guestWebsite && (
            <a
              href={comment.guestWebsite}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={comment.guestWebsite}
              className="shrink-0 text-gray-400 transition-colors hover:text-theme"
            >
              <i className="ri-external-link-line" aria-hidden="true"></i>
            </a>
          )}
          <span className="jr-comment-time" title={new Date(comment.createdAt).toLocaleString()}>
            {timeago(comment.createdAt)}
          </span>
        </div>
        <p className="jr-comment-body">{comment.content}</p>
        {canDelete && (
          <div className="jr-comment-foot">
            <Popup
              arrow={false}
              trigger={
                <button type="button" className="jr-icon-btn" aria-label={t("delete.comment.title")}>
                  <i className="ri-more-fill" aria-hidden="true"></i>
                </button>
              }
              position="left center"
            >
              <div className="flex flex-row self-end mr-2">
                <button
                  type="button"
                  onClick={deleteComment}
                  aria-label={t("delete.comment.title")}
                  className="jr-icon-btn is-danger"
                >
                  <i className="ri-delete-bin-2-line" aria-hidden="true"></i>
                </button>
              </div>
            </Popup>
          </div>
        )}
      </div>
      <ConfirmUI />
      <AlertUI />
    </div>
  );
}
