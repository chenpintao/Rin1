import { describe, expect, it } from 'bun:test';
import { legacyTagName } from '../legacy-tag-path';

describe('legacyTagName', () => {
  it('decodes special characters once without confusing literal escapes', () => {
    for (const name of ['前端', 'C#', 'a/b', '100%', '%2F', 'a?b', 'a b']) {
      expect(legacyTagName('/hashtag/' + encodeURIComponent(name), '')).toBe(name);
    }
  });

  it('uses the router fallback for malformed or unrelated paths', () => {
    expect(legacyTagName('/hashtag/%broken', 'fallback')).toBe('fallback');
    expect(legacyTagName('/other/tag', 'fallback')).toBe('fallback');
  });
});
