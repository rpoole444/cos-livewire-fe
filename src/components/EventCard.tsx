import Link from "next/link";
import dayjs from "dayjs";
import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { SaveShowButton } from "./FanActions";
import EventPoster from "./EventPoster";
import { getEventImageSrc } from "@/util/getEventImageSrc";
import { getRegionLabel } from "@/constants/regions";

type EventCardProps = {
  id: number;
  title: string;
  slug?: string | null;
  startTime?: string | null;
  city?: string | null;
  timeKnown?: boolean;
  region?: string | null;
  venueName?: string | null;
  imageUrl?: string | null;
  source?: string | null;
  sourceLabel?: string | null;
  claimedArtist?: { id: number; display_name: string; slug: string; user_id: number } | null;
  artistProfileId?: number | null;
  venueProfileId?: number | null;
  venueProfileUserId?: number | null;
  submitterUserId?: number | null;
  claimedByUserId?: number | null;
  lastEditedByUserId?: number | null;
  isFeatured?: boolean;
  canManage?: boolean;
  onDelete?: (id: number) => void | Promise<void>;
};

const EventCard: React.FC<EventCardProps> = ({
  id, title, slug, startTime, timeKnown = true, city, region, venueName, imageUrl,
  source, sourceLabel, isFeatured, canManage, onDelete,
}) => {
  const parsed = startTime ? dayjs(startTime) : null;
  const isValidDate = parsed?.isValid() ?? false;
  const date = isValidDate ? parsed!.format("ddd, MMM D") : "Date TBA";
  const time = isValidDate && timeKnown ? parsed!.format("h:mm A") : "Time TBA";
  const imageSrc = getEventImageSrc(imageUrl);
  const location = [venueName, city].map(value => value?.trim()).filter((value): value is string => Boolean(value));
  const uniqueLocation = location.filter((value, index) => location.findIndex(item => item.toLowerCase() === value.toLowerCase()) === index);
  const cardContent = (
    <div className="grid min-w-0 grid-cols-[64px_minmax(0,1fr)] items-center gap-3 p-3 sm:grid-cols-[80px_minmax(0,1fr)] sm:gap-4 sm:p-4 xl:grid-cols-[80px_112px_minmax(0,1fr)]">
      <div className="min-w-0 self-center overflow-hidden rounded-lg">
        <EventPoster posterUrl={imageSrc} title={title} variant="square"
          fit={source || sourceLabel ? "contain" : "cover"} />
      </div>
      <div className="hidden min-w-0 xl:block xl:border-r xl:border-line xl:pr-3">
        <time dateTime={isValidDate ? (timeKnown ? startTime || undefined : parsed!.format("YYYY-MM-DD")) : undefined}
          className="hidden text-sm font-bold text-accent xl:block">
          <span className="block text-xs font-medium text-muted">{date}</span>
          {time}
        </time>
      </div>
      <div className="col-start-2 row-start-1 min-w-0 sm:col-start-2 xl:col-start-3">
        <time dateTime={isValidDate ? (timeKnown ? startTime || undefined : parsed!.format("YYYY-MM-DD")) : undefined}
          className="block text-xs font-semibold text-accent xl:hidden">{date} · {time}</time>
        <h3 className="mt-1 break-words text-base font-bold leading-snug text-foreground sm:text-lg xl:mt-0">{title}</h3>
        {uniqueLocation.length > 0 && (
          <p className="mt-1 break-words text-xs leading-snug text-muted sm:text-sm">{uniqueLocation.join(" · ")}</p>
        )}
        <p className="mt-1 text-[11px] font-medium text-muted">
          {region ? getRegionLabel(region) : ""}{region && isFeatured ? " · " : ""}{isFeatured ? "Featured" : ""}
        </p>
      </div>
    </div>
  );

  const actionControls = canManage ? (
    <div className="flex justify-end gap-2 border-t border-line px-3 py-2">
      <Link
        href={`/events/edit/${id}`}
        aria-label={`Edit ${title}`}
        title="Edit event"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-subtle text-foreground transition hover:text-accent focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Pencil className="h-4 w-4" />
      </Link>
      {onDelete && (
        <button
          type="button"
          aria-label={`Delete ${title}`}
          title="Delete event"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (confirm("Are you sure you want to delete this event?")) {
              onDelete(id);
            }
          }}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-subtle text-foreground transition hover:text-accent focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  ) : null;

  const card = (
    <article
      className="relative overflow-hidden rounded-xl border border-line bg-surface transition hover:border-accent"
    >
      {slug ? (
        <div className="flex items-center">
          <Link href={`/eventRouter/${slug}`} className="group block min-w-0 flex-1">
            {cardContent}
          </Link>
          <div className="shrink-0 px-2 sm:px-3">
            <SaveShowButton compact show={{
              id, title, slug, startTime: startTime || null, timeKnown,
              city: city || null, region: region || null, venueName: venueName || null,
              imageUrl: imageUrl || null,
            }} />
          </div>
        </div>
      ) : (
        cardContent
      )}
      {actionControls}
    </article>
  );

  if (!slug) {
    console.warn("[EventCard] missing slug; navigation disabled", { id, title });
    return <div className="group block">{card}</div>;
  }

  return <div className="group block">{card}</div>;
};

export default EventCard;
