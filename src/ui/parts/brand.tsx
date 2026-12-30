/** The mark: a day dial, with the late part standing out. */
export function Brand() {
  return (
    <span className="brand">
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        fill="none"
        strokeWidth="3.6"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M16.9 4.3a9.5 9.5 0 1 1-10.6 1.9" stroke="var(--brand)" />
        <path d="M10.7 3.8a9.5 9.5 0 0 1 1.7-.3" stroke="var(--late)" />
        <path
          d="M13 8.8V13l2.8 1.9"
          stroke="var(--brand)"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </svg>
      <span>Office Tracker</span>
    </span>
  );
}
