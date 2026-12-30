import type { PageCard } from "@/lib/organization";
import { cardPhotoSources } from "@/lib/media";
import { publicPageHref } from "@/lib/page-address";
import { DeferredCardCover } from "./deferred-card-cover";

export function PageCards({
  cards,
  showDate = true,
  error,
  centerShort = false,
  prioritizeFirstCover = false,
  deferCovers = false,
}: {
  cards: PageCard[];
  showDate?: boolean;
  error?: string;
  centerShort?: boolean;
  prioritizeFirstCover?: boolean;
  deferCovers?: boolean;
}) {
  const firstCover = prioritizeFirstCover
    ? cards.findIndex((page) => page.cover_photo_id)
    : -1;
  return (
    <section
      className={
        "garden-block garden-page-grid" +
        (centerShort && cards.length > 0 && cards.length < 3
          ? " garden-page-grid-centered"
          : "")
      }
      data-card-count={cards.length}
      aria-label="Page grid"
    >
      {error && <p role="alert">{error}</p>}
      {cards.map((p, index) => {
        const eager = index === firstCover;
        const Cover = deferCovers && !eager ? DeferredCardCover : "img";
        return (
          <article className="garden-page-card" key={p.id}>
            <a
              href={publicPageHref(p)}
              aria-label={p.title}
              className="garden-card-paper"
            >
              <div className="garden-card-image">
                {p.cover_photo_id ? (
                  <Cover
                    key={p.cover_photo_id}
                    {...cardPhotoSources(p.cover_photo_id, { eager })}
                    width={640}
                    height={480}
                    alt=""
                    loading={eager ? "eager" : "lazy"}
                    fetchPriority={eager ? "high" : undefined}
                    decoding="async"
                  />
                ) : (
                  <div className="garden-card-cover" aria-hidden="true">
                    <img
                      src="/brand/seedlings.svg"
                      alt=""
                      width={48}
                      height={48}
                    />
                  </div>
                )}
              </div>
              <div className="garden-card-copy">
                <h3>{p.title}</h3>
                {showDate && p.page_date && (
                  <time dateTime={p.page_date}>
                    {new Date(p.page_date + "T12:00:00Z").toLocaleDateString(
                      "en-GB",
                      {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "UTC",
                      },
                    )}
                  </time>
                )}
                {p.visibility === "private" && (
                  <small className="muted">Private · only us</small>
                )}
                {p.description?.trim() && (
                  <p className="garden-card-description">
                    {p.description.trim()}
                  </p>
                )}
              </div>
            </a>
          </article>
        );
      })}
    </section>
  );
}
