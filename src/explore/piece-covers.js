// The approved work covers (music/v6/package/design/art, copied unchanged to public/art/works/)
// for the pieces of the public music list. The covers are art only: they open no music, so the
// public release gate of the V6 library is untouched.
import art from '../../music/v6/package/design/art-manifest.json' with {type: 'json'};

/** Older piece id → the work whose cover shows the same music. */
export const PIECE_COVER = Object.freeze({
  'shchedryk': 'UA01',
  'oi-khodyt-son': 'UA06',
  'fur-elise': 'W01',
  'bach-prelude': 'W04',
  'mozart-k265': 'W05',
  'ode-to-joy': 'W02',
  'pachelbel-canon': 'W06',
  'satie-gymnopedie-1': 'W07',
  'joplin-entertainer': 'W08',
  'frere-jacques': 'W12',
  // No cover of their own among the 24: the approved cover of the same composer's piece
  // (Bach's Prelude BWV 846, Chopin's Prelude op. 28 №4 of the same cycle).
  'bach-invention-1': 'W04',
  'chopin-prelude-20': 'W09'
});

const BY_ID = new Map(art.covers.map(c => [c.id, c]));

/** {src, width, height, region} for a piece, or null when no cover shows its music. */
export function pieceCover(pieceId) {
  const id = PIECE_COVER[pieceId];
  const cover = id && BY_ID.get(id);
  if (!cover) return null;
  return {src: `/art/works/${id}.webp`, width: cover.width, height: cover.height, region: id.startsWith('UA') ? 'ua' : 'world'};
}
