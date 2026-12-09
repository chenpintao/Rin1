import i18next from "i18next";
import { useCallback, useContext, useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { useTranslation } from "react-i18next";
import { Modal, SearchableSelect } from "@rin/ui";
import type { Friend as FriendData } from "@rin/api";
import { ShowAlertType, useAlert, useConfirm } from "../components/dialog";
import { ImageWithFallback } from "../components/image-with-fallback";
import { Waiting } from "../components/loading";
import { client } from "../app/runtime";
import { ClientConfigContext } from "../state/config";
import { ProfileContext } from "../state/profile";
import { useSiteConfig } from "../hooks/useSiteConfig";
import { siteName } from "../utils/constants";
import { PageShell } from "../components/blog/page-shell";

type FriendItem = FriendData;

const bySortOrder = (a: FriendItem, b: FriendItem) =>
  (b.sort_order ?? 0) - (a.sort_order ?? 0) || a.name.localeCompare(b.name);

async function publish({
  name,
  avatar,
  desc,
  url,
  showAlert,
  onSuccess,
}: {
  name: string;
  avatar: string;
  desc: string;
  url: string;
  showAlert: ShowAlertType;
  onSuccess: () => void;
}) {
  const t = i18next.t;
  const { error } = await client.friend.create({ avatar, name, desc, url });
  if (error) {
    showAlert(error.value as string);
    return false;
  }
  showAlert(t("create.success"), onSuccess);
  return true;
}

export function FriendsPage() {
  const { t } = useTranslation();
  const siteConfig = useSiteConfig();
  const config = useContext(ClientConfigContext);
  const profile = useContext(ProfileContext);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [apply, setApply] = useState<FriendItem | null>();
  const [status, setStatus] = useState<"idle" | "loading">("loading");
  const [refreshKey, setRefreshKey] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [avatar, setAvatar] = useState("");
  const [url, setUrl] = useState("");
  const { showAlert, AlertUI } = useAlert();

  const refresh = useCallback(() => setRefreshKey((key) => key + 1), []);

  useEffect(() => {
    let active = true;
    setStatus("loading");
    client.friend
      .list()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          showAlert(error.value as string);
          return;
        }
        if (data) {
          const list = (data.friend_list || []) as FriendItem[];
          setFriends(list);
          setApply((data.apply_list as FriendItem | null | undefined) ?? null);
        }
      })
      .catch((error: unknown) => {
        if (active) showAlert(error instanceof Error ? error.message : String(error));
      })
      .finally(() => {
        if (active) setStatus("idle");
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const available = friends.filter((friend) => friend.accepted === 1 && !friend.health?.length).sort(bySortOrder);
  const unavailable = friends.filter((friend) => friend.accepted === 1 && friend.health?.length).sort(bySortOrder);
  const waitList = friends.filter((friend) => friend.accepted === 0).sort(bySortOrder);
  const refusedList = friends.filter((friend) => friend.accepted === -1).sort(bySortOrder);
  const canApply = Boolean(profile && (profile.permission || config.get("friend_apply_enable")));

  function publishButton() {
    if (publishing) return;
    if (!name.trim() || !desc.trim() || !avatar.trim() || !url.trim()) {
      showAlert(t("friends.form.required", "Please fill in every field."));
      return;
    }
    setPublishing(true);
    publish({ name, desc, avatar, url, showAlert, onSuccess: refresh })
      .then((success) => {
        if (success) {
          setName("");
          setDesc("");
          setAvatar("");
          setUrl("");
        }
      })
      .finally(() => setPublishing(false));
  }

  return (
    <>
      <Helmet>
        <title>{`${t("friends.title")} - ${siteConfig.name}`}</title>
        <meta property="og:site_name" content={siteName} />
        <meta property="og:title" content={t("friends.title")} />
        <meta property="og:image" content={siteConfig.avatar} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={document.URL} />
      </Helmet>
      <Waiting for={status === "idle"}>
        <PageShell
          kicker="FIELD NOTES / FRIENDS"
          title={t("friends.title")}
          description={t("friends.hero_desc", "Links to people I read, learn from, and build with.")}
          aside={false}
        >
          <FriendList
            title={t("friends.title")}
            friends={available}
            empty={t("friends.empty", "No friend links yet. Be the first one!")}
            admin={Boolean(profile?.permission)}
            onChanged={refresh}
          />
          {unavailable.length > 0 && (
            <FriendList
              title={t("friends.left")}
              friends={unavailable}
              admin={Boolean(profile?.permission)}
              onChanged={refresh}
              tone="muted"
            />
          )}
          {waitList.length > 0 && (
            <FriendList
              title={t("friends.review.waiting")}
              friends={waitList}
              admin={Boolean(profile?.permission)}
              onChanged={refresh}
              tone="wait"
            />
          )}
          {refusedList.length > 0 && (
            <FriendList
              title={t("friends.review.rejected")}
              friends={refusedList}
              admin={Boolean(profile?.permission)}
              onChanged={refresh}
              tone="muted"
            />
          )}
          {apply && <FriendList title={t("friends.my_apply")} friends={[apply]} admin={false} onChanged={refresh} tone="wait" />}

          {canApply && (
            <section className="jr-card jr-friend-apply">
              <small>{profile?.permission ? "ADMIN" : "APPLY"}</small>
              <h2>{profile?.permission ? t("friends.create") : t("friends.apply")}</h2>
              <div className="jr-friend-form">
                <FormField label={t("sitename")} value={name} onChange={setName} placeholder={siteConfig.name} />
                <FormField label={t("avatar.url")} value={avatar} onChange={setAvatar} placeholder="https://example.com/avatar.png" />
                <FormField label={t("url")} value={url} onChange={setUrl} placeholder="https://example.com" />
                <FormField label={t("description")} value={desc} onChange={setDesc} placeholder={t("friends.form.desc_placeholder", "A short introduction")} full />
              </div>
              <button type="button" className="jr-btn" onClick={publishButton} disabled={publishing}>
                {publishing ? t("friends.form.sending", "Submitting…") : t("create.title")}
              </button>
            </section>
          )}
        </PageShell>
      </Waiting>
      <AlertUI />
    </>
  );
}

function FriendList({
  title,
  friends,
  empty,
  admin,
  onChanged,
  tone,
}: {
  title: string;
  friends: FriendItem[];
  empty?: string;
  admin: boolean;
  onChanged: () => void;
  tone?: "wait" | "muted";
}) {
  return (
    <section className="jr-friend-section">
      <div className="jr-friend-heading">
        <h2>{title}</h2>
        <span>{friends.length}</span>
      </div>
      {friends.length ? (
        <div className="jr-friend-grid">
          {friends.map((friend) => (
            <Friend key={friend.id} friend={friend} admin={admin} onChanged={onChanged} />
          ))}
        </div>
      ) : empty ? (
        <p className="jr-note">{empty}</p>
      ) : null}
      {tone ? <span className={`jr-friend-section-tone is-${tone}`} aria-hidden="true" /> : null}
    </section>
  );
}

function Friend({ friend, admin, onChanged }: { friend: FriendItem; admin: boolean; onChanged: () => void }) {
  const { t } = useTranslation();
  const profile = useContext(ProfileContext);
  const [avatar, setAvatar] = useState(friend.avatar);
  const [name, setName] = useState(friend.name);
  const [desc, setDesc] = useState(friend.desc || "");
  const [url, setUrl] = useState(friend.url);
  const [accepted, setAccepted] = useState(friend.accepted);
  const [sortOrder, setSortOrder] = useState(friend.sort_order || 0);
  const [modalIsOpen, setIsOpen] = useState(false);
  const { showConfirm, ConfirmUI } = useConfirm();
  const { showAlert, AlertUI } = useAlert();
  const unhealthy = Boolean(friend.health?.length);

  const deleteFriend = useCallback(() => {
    showConfirm(t("delete.title"), t("delete.confirm"), () => {
      client.friend.delete(friend.id).then(({ error }) => {
        if (error) {
          showAlert(error.value as string);
        } else {
          showAlert(t("delete.success"), onChanged);
        }
      });
    });
  }, [friend.id, onChanged, showAlert, showConfirm, t]);

  const updateFriend = useCallback(
    (nextAccepted = accepted) => {
      client.friend
        .update(friend.id, {
          avatar,
          name,
          desc,
          url,
          accepted: nextAccepted,
          sort_order: sortOrder,
        })
        .then(({ error }) => {
          if (error) {
            showAlert(error.value as string);
          } else {
            showAlert(t("update.success"), () => {
              setIsOpen(false);
              onChanged();
            });
          }
        });
    },
    [accepted, avatar, desc, friend.id, name, onChanged, showAlert, sortOrder, t, url],
  );

  const statusOption = [
    { value: -1, label: t("friends.review.rejected") },
    { value: 0, label: t("friends.review.waiting") },
    { value: 1, label: t("friends.review.accepted") },
  ];

  return (
    <>
      <div className={`jr-friend${unhealthy ? " is-unhealthy" : ""}`}>
        <a title={friend.name} href={friend.url} target="_blank" rel="noopener noreferrer" className="jr-friend-link">
          <ImageWithFallback
            className="h-16 w-16 rounded-full"
            imageClassName={unhealthy ? "grayscale" : ""}
            src={friend.avatar}
            alt={friend.name}
          />
          <p className="jr-friend-name">{friend.name}</p>
          {friend.desc && !unhealthy ? <p className="jr-friend-desc">{friend.desc}</p> : null}
          <span className="jr-friend-badges">
            {friend.accepted !== 1 && (
              <span className={`jr-friend-badge is-${friend.accepted === 0 ? "wait" : "danger"}`}>
                {statusOption[friend.accepted + 1]?.label}
              </span>
            )}
            {unhealthy ? <span className="jr-friend-badge is-warn">{errorHumanize(friend.health)}</span> : null}
          </span>
        </a>
        <div className="jr-friend-actions">
          {admin && friend.accepted !== 1 ? (
            <>
              <button type="button" className="is-ok" onClick={() => updateFriend(1)} aria-label={t("friends.review.accepted")}>
                <i className="ri-check-line" aria-hidden="true" />
              </button>
              <button type="button" className="is-danger" onClick={() => updateFriend(-1)} aria-label={t("friends.review.rejected")}>
                <i className="ri-close-line" aria-hidden="true" />
              </button>
            </>
          ) : null}
          {(profile?.permission || profile?.id === friend.uid) && (
            <button type="button" onClick={() => setIsOpen(true)} aria-label={t("update$sth", { sth: friend.name })} className="jr-friend-edit">
              <i className="ri-settings-line" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalIsOpen}
        onRequestClose={() => setIsOpen(false)}
        contentLabel={t("update$sth", { sth: friend.name })}
        panelClassName="overflow-visible p-6"
      >
        <div className="jr-friend-modal">
          <ImageWithFallback
            className="h-16 w-16 rounded-xl"
            imageClassName={unhealthy ? "grayscale" : ""}
            src={friend.avatar}
            alt={friend.name}
          />
          <div className="jr-friend-form">
            <FormField label={t("sitename")} value={name} onChange={setName} />
            <FormField label={t("avatar.url")} value={avatar} onChange={setAvatar} />
            <FormField label={t("url")} value={url} onChange={setUrl} />
            <FormField label={t("description")} value={desc} onChange={setDesc} full />
            {profile?.permission ? (
              <label className="jr-field-label">
                <span>{t("status")}</span>
                <SearchableSelect
                  value={String(accepted)}
                  onChange={(nextValue) => {
                    const parsed = Number(nextValue);
                    if (!Number.isNaN(parsed)) setAccepted(parsed);
                  }}
                  options={statusOption.map((option) => ({ label: option.label, value: String(option.value) }))}
                  placeholder={t("status")}
                  searchPlaceholder={t("status")}
                />
              </label>
            ) : null}
            {profile?.permission ? (
              <FormField
                label={t("sort_order")}
                value={String(sortOrder)}
                onChange={(value) => setSortOrder(parseInt(value) || 0)}
                type="number"
              />
            ) : null}
          </div>
          <div className="jr-friend-modal-actions">
            <button type="button" className="jr-btn jr-btn-ghost is-danger" onClick={deleteFriend}>
              {t("delete.title")}
            </button>
            <button type="button" className="jr-btn" onClick={() => updateFriend()}>
              {t("save")}
            </button>
          </div>
        </div>
      </Modal>
      <ConfirmUI />
      <AlertUI />
    </>
  );
}

function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  full = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  full?: boolean;
}) {
  return (
    <label className={`jr-field-label${full ? " jr-friend-form-full" : ""}`}>
      <span>{label}</span>
      <input
        className="jr-field"
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function errorHumanize(error: string) {
  if (error === "certificate has expired" || error === "526") {
    return "证书已过期";
  }
  if (error.includes("Unable to connect") || error === "521" || error === "522") {
    return "无法访问";
  }
  return error;
}
