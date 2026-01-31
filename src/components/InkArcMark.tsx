/**
 * Quill logo — simple thick outline style.
 */
export default function InkArcMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      {/* Quill outline: feather curve + stem to nib */}
      <path
        d="M 8 6 Q 4 14 8 22 L 12 20 L 26 28"
        strokeWidth="2.25"
      />
      {/* Ink stroke from nib */}
      <path
        d="M 25 27 Q 21 30 18 27"
        strokeWidth="2"
      />
    </svg>
  )
}
