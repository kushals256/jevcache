/** The arch and its dot, in two blues. public/logo.svg and public/favicon.svg hold the same shape. */
export function Arch() {
  return (
    <svg className="arch" viewBox="9 4 48.5 52" aria-hidden="true">
      <path d="M9 56V29.5C9 24 12 20.6 17 19.3L37.26 14.21A11.3 11.3 0 0 0 54 22.87V56H43V24.9L22.6 30C20.8 30.5 20 31.5 20 33.3V56Z" fill="var(--mark)" />
      <circle cx="48.5" cy="13" r="9" fill="var(--dot)" />
    </svg>
  )
}

export function Logo() {
  return (
    <a className="logo" href="/" aria-label="MorrowCache home">
      <Arch />
      MorrowCache
    </a>
  )
}
