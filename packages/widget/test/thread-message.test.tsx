// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { render } from 'preact';
import { ThreadComments } from '../src/thread';
import { translations } from '../src/i18n';
const host = document.createElement('div');
afterEach(() => render(null, host));
const t = translations('en');
const at = '2026-11-22T15:18:00Z';
const person = (name: string) => ({ name }) as never;

it('puts the name first and the time last on a message, and marks a team message for its fill', () => {
  const comments = [
    { id: 'a', body: 'It breaks', author: person('Rita'), inserted_at: at },
    { id: 'b', body: 'On it', author: person('Anna'), team: true, inserted_at: '2026-11-22T15:40:00Z' },
  ] as never;
  render(<ThreadComments comments={comments} t={t} lang="en"/>, host);
  const [reporter, team] = [...host.querySelectorAll('article.comment')];
  expect(reporter.classList.contains('team')).toBe(false);
  expect(team.classList.contains('team')).toBe(true);
  for (const message of [reporter, team]) {
    const line = message.querySelector('.issue-meta')!;
    expect(line.firstElementChild!.tagName).toBe('STRONG');
    expect(line.lastElementChild!.tagName).toBe('TIME');
    expect(line.lastElementChild!.getAttribute('datetime')).toBe(message === reporter ? at : '2026-11-22T15:40:00Z');
  }
  expect(team.querySelector('.role')?.textContent).toBe(t.team);
});

it('ends an event line with its time', () => {
  render(<ThreadComments comments={[]} timeline={[{ id: 1, kind: 'fix_ready', at, actor: { name: 'Anna' } }] as never} t={t} lang="en"/>, host);
  const line = host.querySelector('.event-line')!;
  expect(line.textContent).toContain('Anna');
  expect(line.lastElementChild!.tagName).toBe('TIME');
  expect(line.lastElementChild!.getAttribute('datetime')).toBe(at);
});

import { shortStamp } from '../src/thread';
it('shortens a stamp: time alone today, day and month earlier, the year only when it differs; the full stamp is the title', () => {
  const now = new Date(2026, 10, 28, 15, 0).getTime();
  const iso = (y: number, m: number, d: number, h: number, min: number) => new Date(y, m, d, h, min).toISOString();
  expect(shortStamp(iso(2026, 10, 28, 10, 12), 'en', now)).toMatch(/^10:12\s?AM$/);
  expect(shortStamp(iso(2026, 10, 28, 10, 12), 'pl', now)).toBe('10:12');
  const earlier = shortStamp(iso(2026, 10, 22, 10, 12), 'en', now);
  expect(earlier).toContain('Nov'); expect(earlier).toContain('22'); expect(earlier).not.toContain('2026');
  expect(shortStamp(iso(2026, 10, 22, 16, 5), 'pl', now)).toMatch(/22 lis.*16:05/);
  expect(shortStamp(iso(2025, 11, 30, 10, 12), 'en', now)).toContain('2025');
});
it('renders the short stamp with the full one in the title', () => {
  render(<ThreadComments comments={[{ id: 'a', body: 'x', author: person('Rita'), inserted_at: '2020-01-02T10:12:00Z' }] as never} t={t} lang="en"/>, host);
  const time = host.querySelector('time')!;
  expect(time.getAttribute('title')).toBe(new Date('2020-01-02T10:12:00Z').toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' }));
  expect(time.textContent).toBe(shortStamp('2020-01-02T10:12:00Z', 'en'));
});
