// The Life Manager mark: a crimson square with a check, same shape as the favicon.
export default function BrandMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="5" fill="#A31C1B" />
      <path d="M8.5 16.8l4.6 4.6 10-10.4" fill="none" stroke="#F4F1EA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
