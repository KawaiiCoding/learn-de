import type { Row, Track, Unit } from '../lib/types.ts'

export const unit = (
  id: string,
  track: Track,
  icon: string,
  title: string,
  en: string,
  desc: string,
  rows: Row[],
): Unit => ({
  id,
  track,
  icon,
  title,
  en,
  desc,
  cards: rows.map(([de, e, ex, exEn, pl]) => ({ id: `${id}/${de}`, de, en: e, ex, exEn, pl })),
})
