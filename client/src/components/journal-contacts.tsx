import { useContext } from 'react';
import { useSiteConfig } from '../hooks/useSiteConfig';
import { ClientConfigContext } from '../state/config';
import { contactFields, contactHref } from '../utils/journal-contact';

export function JournalContacts({ includeCustom = true }: { includeCustom?: boolean }) {
  const config = useContext(ClientConfigContext);
  const site = useSiteConfig();
  const seen = new Set<string>();
  const links = contactFields.flatMap(([kind, label]) => {
    const href = contactHref(kind, config.get(`site.contact.${kind}`));
    if (!href || seen.has(href)) return [];
    seen.add(href);
    return [
      <a key={`contact-${kind}`} href={href} rel="me">
        {label}
      </a>,
    ];
  });

  if (includeCustom) {
    for (const link of site.links) {
      if (seen.has(link.url)) continue;
      seen.add(link.url);
      links.push(
        <a key={link.url} href={link.url} target="_blank" rel="me noopener noreferrer">
          {link.label}
        </a>,
      );
    }
  }

  return links.length ? <div className="jr-chips">{links}</div> : null;
}
