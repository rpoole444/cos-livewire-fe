import Image from "next/image";
import { useState } from "react";
import { DEFAULT_EVENT_POSTER } from "@/constants/media";
import { getDisplayPosterSrc } from "@/util/getDisplayPosterSrc";

type EventPosterProps = {
  posterUrl?: string | null;
  title?: string;
  className?: string;
  variant?: 'detail' | 'card' | 'square';
  fit?: 'cover' | 'contain';
};

/**
 * Renders either the real event poster or a stylized Alpine Groove Guide fallback
 * so events without artwork still feel intentional and on-brand.
 * QA: real posters fit ratio, placeholder fills container, no stretching, consistent card heights.
 */
const EventPoster = ({ posterUrl, title, className, variant = 'card', fit }: EventPosterProps) => {
  const aspectClass =
    variant === 'detail' ? 'aspect-[16/9]' : variant === 'square' ? 'aspect-square' : 'aspect-[4/5]';
  const baseClass =
    "relative w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-900";
  const src = getDisplayPosterSrc(posterUrl);
  // If posters are unusually wide, favor contain on detail views to keep artwork visible.
  const fitClass = (fit ?? (variant === 'detail' ? 'contain' : 'cover')) === 'contain' ? 'object-contain' : 'object-cover';

  return (
    <div className={`${baseClass} ${aspectClass} ${className ?? ""}`}>
      <PosterImage key={src} src={src} title={title} fitClass={fitClass} />
    </div>
  );
};

// Keyed by the requested URL so reusing a card for another event resets errors.
function PosterImage({ src, title, fitClass }: { src: string; title?: string; fitClass: string }) {
  const [failed, setFailed] = useState(false);
  const imageSrc = failed ? DEFAULT_EVENT_POSTER : src;
  return (
    <Image
      src={imageSrc}
      alt={imageSrc === DEFAULT_EVENT_POSTER ? "" : title ? `${title} poster` : "Event poster"}
      fill
      unoptimized
      referrerPolicy="no-referrer"
      className={`h-full w-full ${fitClass}`}
      onError={imageSrc === DEFAULT_EVENT_POSTER ? undefined : () => setFailed(true)}
    />
  );
}

export default EventPoster;
