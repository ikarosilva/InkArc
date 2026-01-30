/**
 * Quill forming an arc: feather with spine as the arc and barbs along both sides.
 */
export default function InkArcMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 32 24"
      width={size}
      height={size * (24 / 32)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      {/* Spine = arc (quill shaft) */}
      <path d="M 4 20 Q 16 2 28 20" strokeWidth="1.25" />
      {/* Barbs along the feather (both sides of the spine) */}
      <path d="M 6 18 L 4 20 L 6 22" />
      <path d="M 10 13 L 8 15 M 10 13 L 12 11" />
      <path d="M 16 11 L 14 14 M 16 11 L 18 8" />
      <path d="M 22 13 L 20 15 M 22 13 L 24 11" />
      <path d="M 26 18 L 28 20 L 26 22" />
      {/* Nib at writing end */}
      <path d="M 28 20 L 26 23 M 28 20 L 30 23" strokeWidth="1.25" />
    </svg>
  )
}
