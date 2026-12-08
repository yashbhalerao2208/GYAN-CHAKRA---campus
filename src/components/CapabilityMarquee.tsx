export function CapabilityMarquee() {
  const items = [
    '24 Engineering Students • 6 Departments',
    'Weighted 2–4 Hop Market-Clearing Cycles',
    'Double-Entry cyrb53 Hash-Chained Ledger',
    'Domino-Ghosting Substitute Re-Router',
    '4-Rule Anti-Collusion Security Guard',
    'First-Year Accessibility Bridge Micro-Tasks',
    'HOD Aggregate Skill-Desert Radar',
    'RFC-5545 .ics Calendar Export & Web Speech',
  ];

  const doubled = [...items, ...items];

  return (
    <div
      aria-label="Platform capabilities ticker"
      className="gc-card gc-marquee overflow-hidden rounded-2xl border py-2.5"
    >
      <div className="gc-marquee-track flex w-max items-center gap-6 px-4">
        {doubled.map((label, idx) => (
          <span
            key={idx}
            className="inline-flex items-center gap-2 whitespace-nowrap font-mono text-xs font-semibold"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" aria-hidden="true" />
            <span>{label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
