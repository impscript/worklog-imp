/**
 * Crisp inline SVG brand marks for AI providers used in the 2027 proposal.
 * Kept inline so they render sharply at any DPI and in PDF print without external requests.
 */

export function ClaudeLogo({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 2.25L13.95 8.15L18.9 4.35L16.25 10.05L22.25 11.2L16.75 13.95L20.4 18.85L14.4 16.55L13.2 22.25L10.8 16.65L5.1 19.35L8.25 13.95L2.25 12.1L8.15 10.05L4.85 4.85L10.35 8.15L12 2.25Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function ChatGptLogo({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M20.65 9.85a5.1 5.1 0 0 0-.44-4.19 5.17 5.17 0 0 0-5.56-2.48A5.12 5.12 0 0 0 10.8 1.5a5.17 5.17 0 0 0-4.93 3.57 5.1 5.1 0 0 0-3.41 2.47 5.17 5.17 0 0 0 .64 6.06 5.1 5.1 0 0 0 .44 4.19 5.17 5.17 0 0 0 5.56 2.48A5.12 5.12 0 0 0 12.95 22a5.17 5.17 0 0 0 4.93-3.57 5.1 5.1 0 0 0 3.41-2.47 5.17 5.17 0 0 0-.64-6.11Zm-7.7 10.67a3.83 3.83 0 0 1-2.46-.89l.12-.07 4.09-2.36a.66.66 0 0 0 .33-.58V10.8l1.73 1a.06.06 0 0 1 .03.05v4.76a3.86 3.86 0 0 1-3.84 3.91ZM4.66 17a3.83 3.83 0 0 1-.46-2.58l.12.07 4.09 2.36a.66.66 0 0 0 .67 0l5-2.89v2a.06.06 0 0 1-.02.05l-4.14 2.39A3.86 3.86 0 0 1 4.66 17Zm-1.08-8.9a3.83 3.83 0 0 1 2-1.69v4.85a.66.66 0 0 0 .33.58l5 2.89-1.73 1a.06.06 0 0 1-.05 0L5 13.34a3.86 3.86 0 0 1-1.42-5.24Zm14.23 3.31-5-2.89 1.73-1a.06.06 0 0 1 .05 0l4.14 2.39a3.86 3.86 0 0 1-.6 6.96v-4.88a.66.66 0 0 0-.32-.58Zm1.72-2.59-.12-.07-4.09-2.36a.66.66 0 0 0-.67 0l-5 2.89v-2a.06.06 0 0 1 .02-.05l4.14-2.39a3.86 3.86 0 0 1 5.72 4Zm-10.82 3.55L7 11.37a.06.06 0 0 1-.03-.05V6.56a3.86 3.86 0 0 1 6.32-2.96l-.12.07-4.09 2.36a.66.66 0 0 0-.33.58l-.04 5.76Zm.94-2.02 2.23-1.29 2.23 1.29v2.57L11.88 14l-2.23-1.29v-2.57Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function OpenRouterLogo({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="5" cy="12" r="2.5" />
      <circle cx="19" cy="6" r="2.5" />
      <circle cx="19" cy="18" r="2.5" />
      <path d="M7.5 12h4l5-5M11.5 12l5 5" />
    </svg>
  );
}
