import { useContext, type CSSProperties } from "react";
import { ClientConfigContext } from "../state/config";
import { normalizeFeedCardVariant } from "../components/feed-card-options";
import { normalizeFeedLayout } from "../components/feed-layout-options";
import { parseJournalLinks, parseJournalSkills } from "../utils/journal-links";

// Site configuration keys
export const SITE_CONFIG_KEYS = {
    headerBehavior: "header.behavior",
    name: "site.name",
    description: "site.description",
    avatar: "site.avatar",
    pageSize: "site.page_size",
    feedLayout: "feed.layout",
    feedCardVariant: "feed.card_variant",
    headerLayout: "header.layout",
    themeColor: "theme.color",
    journalBackground: "journal.background",
    journalSidebar: "journal.sidebar",
    journalReadingProgress: "journal.reading_progress",
    journalBackToTop: "journal.back_to_top",
    journalToc: "journal.toc",
    journalHeroTerminal: "journal.hero_terminal",
    links: "site.links",
    aboutBio: "about.bio",
    aboutStatus: "about.status",
    aboutSkills: "about.skills",
} as const;

const DEFAULT_JOURNAL_BACKGROUND = "/journal-background.svg";

// Hook to get site configuration
export function useSiteConfig() {
    const config = useContext(ClientConfigContext);
    const pageSizeValue = config.get<string | number>(SITE_CONFIG_KEYS.pageSize);
    const parsedPageSize =
        typeof pageSizeValue === "number"
            ? pageSizeValue
            : typeof pageSizeValue === "string"
                ? parseInt(pageSizeValue, 10)
                : NaN;
    const journalBackground = config.get<string>(SITE_CONFIG_KEYS.journalBackground);

    return {
        name: config.get<string>(SITE_CONFIG_KEYS.name) || "Rin",
        description: config.get<string>(SITE_CONFIG_KEYS.description) || "",
        avatar: config.get<string>(SITE_CONFIG_KEYS.avatar) || "",
        pageSize: Number.isFinite(parsedPageSize) && parsedPageSize > 0 ? parsedPageSize : 5,
        headerBehavior: config.get<string>(SITE_CONFIG_KEYS.headerBehavior) || "fixed",
        feedLayout: normalizeFeedLayout(config.get<string>(SITE_CONFIG_KEYS.feedLayout) || "list"),
        feedCardVariant: normalizeFeedCardVariant(config.get<string>(SITE_CONFIG_KEYS.feedCardVariant) || "default"),
        headerLayout: config.get<string>(SITE_CONFIG_KEYS.headerLayout) || "classic",
        themeColor: config.get<string>(SITE_CONFIG_KEYS.themeColor) || "#22d3ee",
        journalBackground: journalBackground || DEFAULT_JOURNAL_BACKGROUND,
        journalSidebar: config.getBoolean(SITE_CONFIG_KEYS.journalSidebar),
        journalReadingProgress: config.getBoolean(SITE_CONFIG_KEYS.journalReadingProgress),
        journalBackToTop: config.getBoolean(SITE_CONFIG_KEYS.journalBackToTop),
        journalToc: config.getBoolean(SITE_CONFIG_KEYS.journalToc),
        journalHeroTerminal: config.getBoolean(SITE_CONFIG_KEYS.journalHeroTerminal),
        links: parseJournalLinks(config.get(SITE_CONFIG_KEYS.links)),
        aboutBio: config.get<string>(SITE_CONFIG_KEYS.aboutBio) || "",
        aboutStatus: config.get<string>(SITE_CONFIG_KEYS.aboutStatus) || "",
        aboutSkills: parseJournalSkills(config.get(SITE_CONFIG_KEYS.aboutSkills)),
    };
}

// Hook to get a specific site config value
export function useSiteConfigValue<K extends keyof typeof SITE_CONFIG_KEYS>(
    key: K
): typeof SITE_CONFIG_KEYS[K] extends "site.page_size" ? number : string {
    const config = useContext(ClientConfigContext);
    const configKey = SITE_CONFIG_KEYS[key];

    if (key === "pageSize") {
        const value = config.get<string | number>(configKey);
        const parsed =
            typeof value === "number"
                ? value
                : typeof value === "string"
                    ? parseInt(value, 10)
                    : NaN;
        return (Number.isFinite(parsed) && parsed > 0 ? parsed : 5) as any;
    }

    return (config.get<string>(configKey) || "") as any;
}

export function journalBackgroundStyle(background: string) {
    const url = background.replace(/"/g, "%22");
    return { "--journal-background": `url("${url}")` } as CSSProperties;
}
