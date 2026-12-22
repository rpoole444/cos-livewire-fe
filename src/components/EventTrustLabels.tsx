import { EventTrustLabel, EventTrustTone } from "@/util/eventTrust";

type EventTrustLabelsProps = {
  labels: EventTrustLabel[];
  compact?: boolean;
};

const toneClasses: Record<EventTrustTone, string> = {
  emerald: "border-accent/40 bg-accent/10 text-link",
  gold: "border-accent/40 bg-accent/10 text-accent",
  copper: "border-copper/60 bg-copper/15 text-foreground",
  blue: "border-accent/40 bg-subtle text-link",
  slate: "border-line bg-subtle text-foreground",
};

const EventTrustLabels = ({ labels, compact = false }: EventTrustLabelsProps) => {
  if (!labels.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {labels.map((label) => (
        <span
          key={label.key}
          className={`${toneClasses[label.tone]} border px-2.5 py-1 font-bold uppercase tracking-[0.14em] ${
            compact ? "text-[9px]" : "text-[10px]"
          }`}
        >
          {label.label}
        </span>
      ))}
    </div>
  );
};

export default EventTrustLabels;

