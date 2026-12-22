import Link from "next/link";
import React, { useMemo, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Event } from "@/interfaces/interfaces";
import { UserType } from "@/types";
import { parseLocalDayjs } from "@/util/dateHelper";
import EventPoster from "./EventPoster";
import { getRegionLabel } from "@/constants/regions";
import { getEventTrustLabels } from "@/util/eventTrust";
import EventTrustLabels from "./EventTrustLabels";
import { getEventLocationDisplay } from "@/util/eventLocation";

interface EventDetailCardProps {
  event: Event;
  handleCardClick?: (id: number) => void;
  handleEdit?: (id: number) => void;
  handleDelete?: (id: number) => void;
  user?: UserType | null;
  expandDescription?: boolean;
}

const formatDate = (dateString: string) => {
  const parsed = parseLocalDayjs(dateString);
  if (!parsed.isValid()) {
    console.warn("[EventDetailCard] invalid date", dateString);
    return "Date TBA";
  }

  return parsed.format("MMMM D, YYYY");
};

const formatTime = (timeString: string) => {
  try {
    return new Date(`1970-01-01T${timeString}`).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch (error) {
    console.error("Error formatting time:", error);
    return timeString;
  }
};

const EventDetailCard: React.FC<EventDetailCardProps> = ({
  event,
  handleCardClick,
  handleEdit,
  handleDelete,
  user,
  expandDescription = false,
}) => {
  const [showFullDescription, setShowFullDescription] = useState(expandDescription);
  const toggleDescription = () => setShowFullDescription(!showFullDescription);
  const descriptionTooLong = event.description && event.description.length > 160;
  const trustLabels = getEventTrustLabels(event);
  const locationDisplay = getEventLocationDisplay(event);

  const formattedPrice = useMemo(() => {
    if (!event.ticket_price) return null;
    const price = event.ticket_price.trim();
    if (!price) return null;
    if (/^(free|donation)/i.test(price)) return price;
    if (price.startsWith("$")) return price;
    return `$${price}`;
  }, [event.ticket_price]);

  const infoPill = (label: string) => (
    <span className="rounded-full border border-line px-2.5 py-0.5 text-[11px] uppercase tracking-[0.16em] text-foreground">
      {label}
    </span>
  );

  return (
    <div
      onClick={() => handleCardClick?.(event.id)}
      className={`rounded-3xl border border-slate-800/80 bg-slate-950/70 p-6 shadow-xl shadow-black/40 transition duration-300 sm:p-8 ${
        handleCardClick ? "cursor-pointer hover:border-accent/40 hover:-translate-y-0.5" : ""
      }`}
    >
      <div className="flex flex-col gap-6 sm:flex-row">
        <EventPoster
          posterUrl={event.display_image_url || event.poster}
          title={event.title}
          variant="detail"
          className="w-full sm:w-60 max-w-lg flex-shrink-0 bg-subtle"
        />

        <div className="flex-1 space-y-3 text-sm text-foreground">
          <div className="flex flex-wrap items-center gap-2">
            {event.genre ? infoPill(event.genre) : null}
            {event.region ? infoPill(getRegionLabel(event.region)) : null}
            {event.eventType ? infoPill(event.eventType) : null}
            {event.age_restriction ? infoPill(event.age_restriction) : null}
          </div>
          <EventTrustLabels labels={trustLabels} />
          <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">{event.title}</h2>
          <p className="text-sm font-semibold text-link">
            {formatDate(event.date)}
            {event.start_time ? ` • ${formatTime(event.start_time)}` : ""}
          </p>
          {event.end_time && (
            <p className="text-xs text-muted">
              Ends at {formatTime(event.end_time)}
            </p>
          )}
          {event.venue_name && (
            <p className="text-sm text-foreground">
              <span className="text-muted">Venue:</span> {event.venue_name}
            </p>
          )}
          {locationDisplay && (
            <p className="text-sm text-muted">{locationDisplay}</p>
          )}
          {formattedPrice && (
            <p className="text-sm text-foreground">
              <span className="text-muted">Price:</span> {formattedPrice}
            </p>
          )}

          {event.description && (
            <div className="text-sm leading-relaxed text-foreground">
              {descriptionTooLong && !showFullDescription
                ? `${event.description.slice(0, 200)}…`
                : event.description}
              {descriptionTooLong && !expandDescription && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleDescription();
                  }}
                  className="ml-2 text-xs font-semibold text-link underline-offset-4 hover:text-link"
                >
                  {showFullDescription ? "See less" : "See more"}
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2 text-xs">
            {event.website && event.website !== event.website_link && (
              <Link
                href={event.website}
                target="_blank"
                className="inline-flex items-center rounded-full border border-line px-3 py-1 text-foreground hover:border-accent hover:text-link"
              >
                Venue website →
              </Link>
            )}
            {event.website_link && event.website_link !== "http://" && (
              <Link
                href={event.website_link}
                target="_blank"
                className="inline-flex items-center rounded-full border border-line px-3 py-1 text-foreground hover:border-accent hover:text-link"
              >
                Tickets / RSVP →
              </Link>
            )}
          </div>

          {(handleEdit || handleDelete) && (
            <div className="flex flex-wrap gap-2 pt-3">
              {handleEdit && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(event.id);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-accent/40 px-4 py-2 text-xs font-semibold text-link hover:bg-accent/10"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit event
                </button>
              )}
              {handleDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm("Are you sure you want to delete this event?")) {
                    handleDelete(event.id);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-danger/50 px-4 py-2 text-xs font-semibold text-danger hover:bg-danger/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete event
              </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventDetailCard;
