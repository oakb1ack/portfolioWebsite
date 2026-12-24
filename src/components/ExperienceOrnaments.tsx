export function CrimsonBranch() {
  return (
    <svg className="dialogue-branch" viewBox="0 0 70 126" fill="none" aria-hidden="true">
      <path d="M32 117C20 83 26 48 52 13" stroke="#0b100b" strokeWidth="9" />
      <g stroke="#0b100b" strokeWidth="3" strokeLinejoin="round">
        <path d="M32 103C10 96 8 82 5 67C21 72 29 82 32 103Z" fill="#a83423" />
        <path d="M29 86C39 63 50 62 62 57C59 75 47 85 29 86Z" fill="#d24829" />
        <path d="M29 74C11 65 12 51 11 37C26 47 31 58 29 74Z" fill="#bc3825" />
        <path d="M34 58C44 38 57 36 67 33C61 50 50 57 34 58Z" fill="#e3512c" />
        <path d="M40 45C25 34 27 21 29 9C40 20 44 32 40 45Z" fill="#cd4225" />
        <path d="M46 29C46 13 56 8 64 3C64 16 57 25 46 29Z" fill="#e35b2f" />
        <path d="M33 108C42 97 50 96 58 96C52 107 43 111 33 108Z" fill="#ac3a25" />
      </g>
      <path d="M32 117C23 84 29 49 52 13" stroke="#e88743" strokeWidth="2" />
    </svg>
  );
}

export function CodexDivider() {
  return (
    <div className="experience-rule" aria-hidden="true">
      <svg viewBox="0 0 104 36" fill="none" focusable="false">
        <path d="M2 18H30L38 10H44M102 18H74L66 10H60M26 24H36L42 30H62L68 24H78" stroke="currentColor" strokeWidth="1.5" />
        <path d="M52 3L67 18L52 33L37 18Z" fill="#111911" stroke="currentColor" strokeWidth="1.5" />
        <path d="M52 10L60 18L52 26L44 18Z" fill="currentColor" />
        <path d="M10 14L14 18L10 22L6 18ZM94 14L98 18L94 22L90 18Z" fill="currentColor" />
      </svg>
    </div>
  );
}

export function RecordCorners() {
  return (
    <>
      {['top', 'bottom'].map(corner => (
        <svg key={corner} className={`experience-corner experience-corner-${corner}`} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
          <path d="M3 5H43V45M12 13H35V36H25V23H18M3 9H9" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      ))}
    </>
  );
}

export function StatusSigil() {
  return (
    <svg className="experience-status-sigil" viewBox="0 0 16 20" fill="none" aria-hidden="true" focusable="false">
      <path d="M8 1L15 10L8 19L1 10Z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 6L11 10L8 14L5 10Z" fill="currentColor" />
    </svg>
  );
}
