/* The API carries no product photography, so each product gets a drawn line-art
   mark instead of a stand-in photo. Illustrations, not photographs. */

type Glyph = 'keyboard' | 'mouse' | 'hub' | 'book' | 'lamp' | 'object';

function glyphFor(name: string): Glyph {
  const value = name.toLowerCase();
  if (value.includes('keyboard')) return 'keyboard';
  if (value.includes('mouse')) return 'mouse';
  if (value.includes('hub') || value.includes('dock')) return 'hub';
  if (value.includes('book') || value.includes('code')) return 'book';
  if (value.includes('lamp') || value.includes('light')) return 'lamp';
  return 'object';
}

function Marks({ glyph }: { glyph: Glyph }) {
  switch (glyph) {
    case 'keyboard':
      return (
        <>
          <rect x="5" y="20" width="54" height="24" rx="4" />
          <path d="M13 28h5M24 28h5M35 28h5M46 28h5M13 36h30M46 36h5" />
        </>
      );
    case 'mouse':
      return (
        <>
          <rect x="22" y="9" width="20" height="46" rx="10" />
          <path d="M32 15v11" />
        </>
      );
    case 'hub':
      return (
        <>
          <rect x="7" y="22" width="50" height="20" rx="4" />
          <path d="M17 22v-5M27 22v-5M37 22v-5M47 32h6" />
          <circle cx="17" cy="32" r="1.4" />
        </>
      );
    case 'book':
      return (
        <>
          <path d="M18 10h24a4 4 0 0 1 4 4v40H22a4 4 0 0 1-4-4V10Z" />
          <path d="M24 10v44M31 20h9M31 28h9" />
        </>
      );
    case 'lamp':
      return (
        <>
          <path d="M24 10h16l8 18H16l8-18Z" />
          <path d="M32 28v20M23 52h18" />
        </>
      );
    default:
      return (
        <>
          <path d="M32 10 52 21v22L32 54 12 43V21L32 10Z" />
          <path d="M12 21l20 11 20-11M32 32v22" />
        </>
      );
  }
}

export function ProductArt({
  name,
  page = false,
  caption = false,
}: {
  name: string;
  page?: boolean;
  caption?: boolean;
}) {
  return (
    <div className={page ? 'art-well art-well--page' : 'art-well'}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        role="img"
        aria-label={`Line illustration of ${name}`}
      >
        <Marks glyph={glyphFor(name)} />
      </svg>
      {caption ? <span className="art-caption">Illustration</span> : null}
    </div>
  );
}
