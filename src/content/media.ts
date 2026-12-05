import type { Media } from '../lib/types.ts'

/**
 * Real German listening material, ordered by difficulty. Level 1 = start now, 3 = native speed.
 * Entries with `feed` or `stream` play inside the app; the others open a page where the content can be played.
 */
export const media: Media[] = [
  {
    title: 'Slow German',
    kind: 'Podcast',
    level: 1,
    url: 'https://slowgerman.com/',
    feed: 'https://feed.slowgerman.com/feed/mp3',
    desc: 'Slowly spoken episodes about life in Germany. The website has the full text of each episode.',
  },
  {
    title: 'Nicos Weg (Deutsche Welle)',
    kind: 'Kurs',
    level: 1,
    url: 'https://learngerman.dw.com/de/nicos-weg/c-36519687',
    desc: 'Free video course from A1 to B1 with a story. Ideal for rebuilding the basics.',
  },
  {
    title: 'Easy German',
    kind: 'Video',
    level: 1,
    url: 'https://www.youtube.com/@EasyGerman/videos',
    desc: 'Street interviews with German and English subtitles. Real everyday speech.',
  },
  {
    title: 'Nachrichtenleicht',
    kind: 'Nachrichten',
    level: 1,
    url: 'https://www.nachrichtenleicht.de/',
    desc: 'Weekly news in simple German from Deutschlandfunk. Every article has a play button.',
  },
  {
    title: 'Langsam gesprochene Nachrichten (DW)',
    kind: 'Nachrichten',
    level: 2,
    url: 'https://learngerman.dw.com/de/langsam-gesprochene-nachrichten/s-60040332',
    feed: 'https://rss.dw.com/xml/DKpodcast_lgn_de',
    desc: 'Daily world news read slowly. The website has the text to read along.',
  },
  {
    title: 'Top-Thema mit Vokabeln (DW)',
    kind: 'Podcast',
    level: 2,
    url: 'https://learngerman.dw.com/de/top-thema/s-55861562',
    desc: 'Short B1 reports with vocabulary lists and exercises.',
  },
  {
    title: 'tagesschau in Einfacher Sprache',
    kind: 'Video',
    level: 2,
    url: 'https://www.tagesschau.de/multimedia/sendung/tagesschau_in_einfacher_sprache',
    desc: 'The main German news programme in simple language.',
  },
  {
    title: 'Online-Testcenter „Leben in Deutschland“ (BAMF)',
    kind: 'Test',
    level: 2,
    url: 'https://oet.bamf.de/ords/oetut/f?p=514:1',
    desc: 'The official catalogue of all 310 Einbürgerungstest questions, with practice tests.',
  },
  {
    title: 'tagesschau in 100 Sekunden',
    kind: 'Nachrichten',
    level: 3,
    url: 'https://www.tagesschau.de/multimedia/sendung/tagesschau_in_100_sekunden',
    feed: 'https://www.tagesschau.de/multimedia/sendung/tagesschau_in_100_sekunden/podcast-ts100-audio-100~podcast.xml',
    desc: 'The day’s news in 100 seconds at native speed. A good daily check.',
  },
  {
    title: 'tagesschau 20 Uhr',
    kind: 'Nachrichten',
    level: 3,
    url: 'https://www.tagesschau.de/multimedia/sendung/tagesschau_20_uhr',
    feed: 'https://www.tagesschau.de/multimedia/sendung/tagesschau_20_uhr/podcast-ts2000-audio-100~podcast.xml',
    desc: 'Germany’s main evening news, 15 minutes.',
  },
  {
    title: 'Deutschlandfunk',
    kind: 'Radio',
    level: 3,
    url: 'https://www.deutschlandfunk.de/',
    stream: 'https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3',
    desc: 'Live news radio in clear standard German. Let it run in the background.',
  },
  {
    title: 'Deutschlandfunk Kultur',
    kind: 'Radio',
    level: 3,
    url: 'https://www.deutschlandfunkkultur.de/',
    stream: 'https://st02.sslstream.dlf.de/dlf/02/128/mp3/stream.mp3',
    desc: 'Live talk, interviews and culture.',
  },
  {
    title: 'Deutschlandfunk Nova',
    kind: 'Radio',
    level: 3,
    url: 'https://www.deutschlandfunknova.de/',
    stream: 'https://st03.sslstream.dlf.de/dlf/03/128/mp3/stream.mp3',
    desc: 'Younger, more casual talk radio: everyday spoken German at natural speed.',
  },
]
