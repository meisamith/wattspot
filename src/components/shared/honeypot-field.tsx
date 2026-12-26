// Invisible to real visitors (off-screen, unreachable by Tab, no visible
// label) — a bot that fills every input on the page fills this too, and the
// server treats any non-empty value as a sign to silently drop the submission.
export function HoneypotField({
  value,
  onChange,
  name = "website",
}: {
  value: string;
  onChange: (next: string) => void;
  name?: string;
}) {
  return (
    <div className="absolute left-[-9999px] h-px w-px overflow-hidden" aria-hidden="true">
      <label htmlFor={name}>Leave this field blank</label>
      <input
        id={name}
        name={name}
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
