import type { CSSProperties, ReactNode } from "react";
import styles from "./loading-skeletons.module.css";
import type { PageLoadingShape } from "@/lib/page-loading";

function Bone({ className = "" }: { className?: string }) {
  return <span className={`${styles.bone} ${className}`} />;
}

function Lines() {
  return (
    <div className={styles.lines}>
      <Bone className={styles.title} />
      <Bone className={styles.line} />
      <Bone className={styles.short} />
    </div>
  );
}

export function LoadingSkeleton({
  label = "Loading page…",
  children,
  className = "",
}: {
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`${styles.loading} ${className}`}
      role="status"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" aria-busy="true">
        {children}
      </div>
    </div>
  );
}

export function CardGridSkeleton({
  label = "Loading pages…",
  count = 6,
}: {
  label?: string;
  count?: number;
}) {
  return (
    <LoadingSkeleton label={label}>
      <div className="garden-block garden-page-grid">
        {Array.from({ length: count }, (_, index) => (
          <PageCardPlaceholder key={index} />
        ))}
      </div>
    </LoadingSkeleton>
  );
}

function PageCardPlaceholder() {
  return (
    <div className="garden-page-card">
      <div className="garden-card-paper">
        <Bone className={`${styles.photo} garden-card-image`} />
        <div className="garden-card-copy">
          <Bone className={styles.cardTitle} />
          <Bone className={styles.short} />
        </div>
      </div>
    </div>
  );
}

export function MediaGridSkeleton({
  label = "Loading photos…",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <LoadingSkeleton label={label}>
      <div className={compact ? styles.thumbnails : "media-grid"}>
        {Array.from({ length: compact ? 6 : 8 }, (_, index) => (
          <div className={compact ? styles.card : "media-card"} key={index}>
            <Bone className={styles.photo} />
            {!compact && (
              <div className={styles.lines}>
                <Bone className={styles.mediaTitle} />
                <Bone className={styles.short} />
                <Bone className={styles.action} />
              </div>
            )}
          </div>
        ))}
      </div>
    </LoadingSkeleton>
  );
}

export function FormSkeleton({
  label = "Loading settings…",
  bare = false,
}: {
  label?: string;
  bare?: boolean;
}) {
  return (
    <LoadingSkeleton label={label}>
      <div className={`${styles.form} ${bare ? styles.bare : ""}`}>
        {[0, 1, 2].map((index) => (
          <div className={styles.lines} key={index}>
            <Bone className={styles.short} />
            <Bone className={styles.control} />
          </div>
        ))}
        <Bone className={styles.action} />
      </div>
    </LoadingSkeleton>
  );
}

export function PhotoSkeleton() {
  return (
    <LoadingSkeleton label="Loading photos…">
      <Bone className={styles.photo} />
    </LoadingSkeleton>
  );
}

export function AdminListSkeleton() {
  return (
    <LoadingSkeleton label="Loading list…">
      <div className={styles.heading}>
        <Lines />
        <Bone className={styles.action} />
      </div>
      <Bone className={styles.control} />
      <div className={styles.rows}>
        {[0, 1, 2, 3, 4].map((index) => (
          <div className={styles.row} key={index}>
            <Lines />
            <Bone className={styles.square} />
          </div>
        ))}
      </div>
    </LoadingSkeleton>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <LoadingSkeleton label="Loading dashboard…">
      <div className={styles.welcome}>
        <Lines />
        <Bone className={styles.action} />
      </div>
      <div className={styles.rows}>
        {[0, 1, 2].map((index) => (
          <div className={styles.row} key={index}>
            <Lines />
            <Bone className={styles.square} />
          </div>
        ))}
      </div>
    </LoadingSkeleton>
  );
}

export function AdminFormSkeleton() {
  return (
    <>
      <div className={styles.heading} aria-hidden="true">
        <Lines />
      </div>
      <FormSkeleton />
    </>
  );
}

export function AdminMediaSkeleton() {
  return (
    <>
      <div className={styles.heading} aria-hidden="true">
        <Lines />
      </div>
      <div className={styles.welcome} aria-hidden="true">
        <Bone className={styles.control} />
      </div>
      <MediaGridSkeleton />
    </>
  );
}

export function EditorSkeleton() {
  return (
    <LoadingSkeleton label="Loading editor…" className={styles.editor}>
      <div className={styles.editorBar}>
        <Bone className={styles.action} />
        <Bone className={styles.title} />
        <Bone className={styles.square} />
      </div>
      <div className={styles.editorBody}>
        <div className={styles.editorPanel}>
          <Lines />
          <Bone className={styles.control} />
          <Lines />
          <Bone className={styles.photo} />
        </div>
        <div className={styles.canvas}>
          <Bone className={styles.banner} />
          <Lines />
          <Bone className={styles.photo} />
        </div>
      </div>
    </LoadingSkeleton>
  );
}

export function PublicPageSkeleton({
  variant = "page",
  shape,
  homepage = false,
}: {
  variant?: "page" | "collection" | "category" | "auth";
  shape?: PageLoadingShape;
  homepage?: boolean;
}) {
  const listing = variant === "collection" || variant === "category";
  return (
    <main
      id="main-content"
      tabIndex={-1}
      data-loading-placeholder
      className={
        variant === "auth"
          ? "auth-main"
          : "public-page" +
            (variant === "page" ? " public-visual-page" : "") +
            (homepage ? " public-homepage" : "")
      }
    >
      <LoadingSkeleton>
        {(listing || (variant === "page" && shape?.showTitle !== false)) && (
          <div className="page-content public-page-heading">
            <Bone className={styles.pageTitle} />
            {variant === "collection" && (
              <div className={`garden-filters ${styles.filters}`}>
                {[0, 1, 2].map((index) => (
                  <div className="garden-filter-field" key={index}>
                    <Bone className={styles.control} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {variant === "page" && shape?.cover && (
          <div
            className={`${styles.cover} ${shape.cover.fullWidth ? "public-cover-placeholder" : styles.insetCover}`}
            style={
              {
                "--cover-max-height": `${shape.cover.maxHeight}px`,
              } as CSSProperties
            }
          >
            <Bone />
          </div>
        )}
        {listing ? (
          <div className="garden-block garden-page-grid">
            {Array.from(
              { length: variant === "category" ? 3 : 6 },
              (_, index) => (
                <PageCardPlaceholder key={index} />
              ),
            )}
          </div>
        ) : (
          <div
            className={
              variant === "auth"
                ? styles.publicContent
                : `page-content ${styles.publicContent}`
            }
          >
            <Lines />
            {variant === "auth" ? (
              <div className={styles.form}>
                <Bone className={styles.control} />
                <Bone className={styles.control} />
                <Bone className={styles.action} />
              </div>
            ) : (
              <div className={styles.copy}>
                <Bone className={styles.line} />
                <Bone className={styles.line} />
                <Bone className={styles.short} />
              </div>
            )}
          </div>
        )}
      </LoadingSkeleton>
    </main>
  );
}
