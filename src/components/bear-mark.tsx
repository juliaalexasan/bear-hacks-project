export function BearMark({ className = "h-24 w-24" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-full bg-[#5ec8d8] shadow-inner ${className}`}
      aria-hidden
    >
      <svg viewBox="0 0 120 120" className="h-full w-full">
        <circle cx="32" cy="34" r="16" fill="#6d4cff" />
        <circle cx="88" cy="34" r="16" fill="#6d4cff" />
        <circle cx="60" cy="62" r="38" fill="#7b63f5" />
        <ellipse cx="60" cy="72" rx="18" ry="14" fill="#cbb8ff" />
        <circle cx="46" cy="56" r="5" fill="#1c1833" />
        <circle cx="74" cy="56" r="5" fill="#1c1833" />
        <ellipse cx="60" cy="68" rx="6" ry="4" fill="#1c1833" />
      </svg>
    </div>
  );
}
