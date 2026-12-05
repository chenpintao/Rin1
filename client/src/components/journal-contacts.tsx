import { useContext } from 'react';
import { ClientConfigContext } from '../state/config';
import { contactFields, contactHref } from '../utils/journal-contact';

export function JournalContacts() {
  const config = useContext(ClientConfigContext);
  const links = contactFields.flatMap(([kind,label]) => {
    const href = contactHref(kind, config.get(`site.contact.${kind}`));
    return href ? [<a key={kind} href={href} rel="me">{label}</a>] : [];
  });
  return links.length ? <div className="jr-chips">{links}</div> : null;
}
