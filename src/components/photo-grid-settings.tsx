"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { MediaGridSkeleton } from "./loading-skeletons";
import { createUsePuck } from "@puckeditor/core";
import {
  gridPhotosUrl,
  photoGridAddLimit,
  photoGridBatchSize,
  type GridPhoto,
  type GridPhotoBatch,
  type PhotoGridChange,
  type PhotoGridRef,
} from "@/lib/photo-grid";
import type { GardenPage } from "@/lib/pages";
import { thumbnailPhotoUrl } from "@/lib/media";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { PhotoLibraryDialog } from "./media-library";
import { useListReorder } from "./use-list-reorder";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Modal } from "./modal";
import { PhotoControls } from "./editor-photo-controls";
import { PhotoDescriptionInput } from "./photo-description-input";
import { PhotoSwiperBlock } from "./photo-swiper-block";
import { photoDescription } from "@/lib/photo-description";
import { PhotoGridBlock } from "./photo-grid-block";
import { fetchGridBatch } from "@/lib/photo-grid-client";
import type { gardenConfig, GardenBlocks } from "./garden-blocks";

const useGridPuck = createUsePuck<typeof gardenConfig>();

export const PhotoGridEditor = createContext<{
  pageId: string;
  saved: (page: GardenPage) => void;
} | null>(null);

export function GridCanvas({
  id,
  editing,
  gridId,
  gridRevision,
  initialPhotos,
  photosUrl,
  maxColumns,
  photoGap,
  photoRadius,
  photoAnimation,
}: GardenBlocks["PhotoGrid"] & {
  id: string;
  editing: boolean;
}) {
  const editor = useContext(PhotoGridEditor);
  const url =
    editing && editor && gridId && gridRevision
      ? gridPhotosUrl(editor.pageId, id, { gridId, gridRevision })
      : photosUrl;
  return (
    <PhotoGridBlock
      key={url ?? id}
      initial={initialPhotos}
      url={url}
      editing={editing}
      maxColumns={maxColumns}
      gap={photoGap}
      radius={photoRadius}
      photoAnimation={photoAnimation}
    />
  );
}

export function PhotoSwiperCanvas({
  id,
  editing,
  gridId,
  gridRevision,
  initialPhotos,
  photosUrl,
  photoGap,
  photoRadius,
  photoAnimation,
  swiperDesktop,
  swiperMobile,
  swiperShape,
  swiperArrows,
  swiperDots,
  swiperAutoplay,
  swiperInterval,
  swiperLoop,
  swiperZoom,
}: GardenBlocks["PhotoSwiper"] & {
  id: string;
  editing: boolean;
}) {
  const editor = useContext(PhotoGridEditor);
  const url =
    editing && editor && gridId && gridRevision
      ? gridPhotosUrl(editor.pageId, id, { gridId, gridRevision })
      : photosUrl;
  return (
    <PhotoSwiperBlock
      key={url ?? id}
      initial={initialPhotos}
      url={url}
      editing={editing}
      gap={photoGap}
      radius={photoRadius}
      photoAnimation={photoAnimation}
      swiperDesktop={swiperDesktop}
      swiperMobile={swiperMobile}
      swiperShape={swiperShape}
      swiperArrows={swiperArrows}
      swiperDots={swiperDots}
      swiperAutoplay={swiperAutoplay}
      swiperInterval={swiperInterval}
      swiperLoop={swiperLoop}
      swiperZoom={swiperZoom}
    />
  );
}

export function PhotoGridSettings() {
  const editor = useContext(PhotoGridEditor);
  const block = useGridPuck((state) => state.selectedItem);
  if (block?.type !== "PhotoGrid" && block?.type !== "PhotoSwiper") return null;
  const { id, gridId, gridRevision } = block.props;
  return (
    <PhotoControls field>
      {editor && gridId && gridRevision ? (
        <GridPhotoList
          key={gridId}
          pageId={editor.pageId}
          blockId={id}
          reference={{ gridId, gridRevision }}
          saved={editor.saved}
        />
      ) : (
        <p className="muted">Save this block before adding photos.</p>
      )}
    </PhotoControls>
  );
}

type PendingChange = {
  change: PhotoGridChange;
  requestId: string;
  advance: boolean;
};
function GridPhotoList({
  pageId,
  blockId,
  reference,
  saved,
}: {
  pageId: string;
  blockId: string;
  reference: PhotoGridRef;
  saved: (page: GardenPage) => void;
}) {
  const [batch, setBatch] = useState<GridPhotoBatch>();
  const [loading, setLoading] = useState(true);
  const loadedCount = useRef(photoGridBatchSize);
  const loadedUrl = useRef<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<PendingChange | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [library, setLibrary] = useState(false);
  const [selected, setSelected] = useState(new Set<string>());
  const [editing, setEditing] = useState<GridPhoto | null>(null);
  const [needsDescription, setNeedsDescription] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const editOpener = useRef<HTMLElement>(null);
  const filter = useRef<HTMLButtonElement>(null);
  const altInput = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const field = useId();
  const url = gridPhotosUrl(pageId, blockId, reference);
  const photos = batch?.photos;
  const undescribed =
    photos?.filter((photo) => !photoDescription(photo.alt, photo.caption)) ??
    [];
  const editIndex =
    photos?.findIndex((photo) => photo.entryId === editing?.entryId) ?? -1;
  const nextPhoto =
    editing &&
    (photos
      ?.slice(editIndex + 1)
      .find((photo) => !photoDescription(photo.alt, photo.caption)) ??
      undescribed.find((photo) => photo.entryId !== editing.entryId));
  const editingId = editing?.entryId;
  useEffect(() => {
    if (editingId) altInput.current?.focus({ preventScroll: true });
  }, [editingId]);
  const items = useMemo(
    () =>
      (photos ?? []).map((photo, index) => ({
        id: photo.entryId,
        label: photo.name ?? "Photo " + (index + 1),
      })),
    [photos],
  );
  const sorter = useListReorder(
    items,
    busy || loading || needsDescription,
    (next, id) => {
      const index = next.findIndex((item) => item.id === id);
      void move(id, next[index + 1]?.id ?? null);
    },
    undefined,
    "grid",
  );
  useEffect(() => {
    if (loadedUrl.current === url) return;
    const controller = new AbortController();
    setLoading(true);
    async function readLoadedPhotos() {
      const nextBatch = await fetchGridBatch(url, 0, controller.signal);
      while (
        nextBatch.next !== null &&
        nextBatch.photos.length < loadedCount.current
      ) {
        const next = await fetchGridBatch(
          url,
          nextBatch.next,
          controller.signal,
          nextBatch.total,
        );
        nextBatch.photos.push(...next.photos);
        nextBatch.next = next.next;
        nextBatch.total = next.total;
      }
      if (!controller.signal.aborted) {
        loadedUrl.current = url;
        setBatch(nextBatch);
      }
    }
    readLoadedPhotos()
      .catch((error: Error) => {
        if (!controller.signal.aborted) setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [url, reload]);

  async function submit(
    change: PhotoGridChange,
    requestId = crypto.randomUUID(),
    advance = false,
  ) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setFailed(null);
    try {
      const response = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...change, ...reference, requestId }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) {
          const latest = await fetch("/api/pages/" + pageId, {
            cache: "no-store",
          });
          if (latest.ok) saved(await latest.json());
        }
        throw Error(result.error ?? "Could not save the photos. Try again.");
      }
      if (change.action === "add") {
        setLibrary(false);
        setSelected(new Set());
      }
      if (change.action === "edit") {
        const { entryId, alt, caption } = change;
        const ref = result.ref as PhotoGridRef | undefined;
        // Only carry batches forward when this edit is the sole revision change.
        // If a retry returns newer work, the normal revision reload reconciles it.
        if (
          batch &&
          loadedUrl.current === url &&
          ref?.gridId === reference.gridId &&
          ref.gridRevision === reference.gridRevision + 1
        ) {
          loadedUrl.current = gridPhotosUrl(pageId, blockId, ref);
          setBatch({
            ...batch,
            photos: batch.photos.map((photo) =>
              photo.entryId === entryId ? { ...photo, alt, caption } : photo,
            ),
          });
        }
        setEditing(advance ? (nextPhoto ?? null) : null);
      }
      saved(result.page);
    } catch (error) {
      setError((error as Error).message);
      setFailed({ change, requestId, advance });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function reloadPhotos() {
    loadedUrl.current = undefined;
    setReload((n) => n + 1);
  }
  async function loadMore() {
    if (batch?.next == null || pending.current) return;
    pending.current = true;
    setLoading(true);
    setError("");
    setFailed(null);
    try {
      const next = await fetchGridBatch(
        url,
        batch.next,
        undefined,
        batch.total,
      );
      const photos = [...batch.photos, ...next.photos];
      loadedCount.current = photos.length;
      setBatch({ ...next, photos });
    } catch (error) {
      setError((error as Error).message);
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }
  async function move(entryId: string, before: string | null) {
    if (entryId === before || pending.current) return;
    if (before === null && batch?.next != null) {
      // Keep a move to the last visible position ahead of unloaded photos.
      pending.current = true;
      setBusy(true);
      setError("");
      setFailed(null);
      try {
        before =
          (await fetchGridBatch(url, batch.next)).photos[0]?.entryId ?? null;
      } catch (error) {
        setError((error as Error).message);
        return;
      } finally {
        pending.current = false;
        setBusy(false);
      }
    }
    await submit({ action: "move", entryId, before });
  }
  function editPhoto(photo: GridPhoto, trigger: HTMLElement | null) {
    editOpener.current = needsDescription ? filter.current : trigger;
    setError("");
    setFailed(null);
    setEditing(photo);
  }

  function saveDetails(photo: GridPhoto, advance = false) {
    if (loading) return;
    const { entryId, alt, caption } = photo;
    void submit({ action: "edit", entryId, alt, caption }, undefined, advance);
  }

  const failure = error && (
    <div role="alert" className="grid gap-2">
      <p className="m-0">{error}</p>
      <Button
        type="button"
        variant="outline"
        disabled={busy || loading}
        onClick={() =>
          failed
            ? void submit(failed.change, failed.requestId, failed.advance)
            : reloadPhotos()
        }
      >
        Retry
      </Button>
    </div>
  );
  return (
    <div className="photo-grid-manager grid gap-3">
      {batch && (
        <small className="muted">
          {batch.total} {batch.total === 1 ? "photo" : "photos"}
        </small>
      )}
      <Button
        ref={opener}
        aria-haspopup="dialog"
        type="button"
        disabled={busy || loading}
        onClick={() => {
          setSelected(new Set());
          setError("");
          setFailed(null);
          setLibrary(true);
        }}
      >
        + Add photos
      </Button>
      {busy && (
        <p role="status" className="m-0 muted">
          Saving photos…
        </p>
      )}
      {loading && !batch && <MediaGridSkeleton compact />}
      {!library && !editing && failure}
      {batch && batch.total > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            ref={filter}
            type="button"
            variant={needsDescription ? "secondary" : "outline"}
            aria-pressed={needsDescription}
            onClick={() => setNeedsDescription(!needsDescription)}
          >
            Needs description
          </Button>
          <small className="muted" role="status">
            {undescribed.length} of {batch.photos.length} loaded need
            descriptions
          </small>
        </div>
      )}
      {needsDescription && !loading && !undescribed.length && (
        <p className="muted m-0 text-sm">
          {batch?.next != null
            ? "All loaded photos have descriptions. Show more photos to continue."
            : "All photos have descriptions."}
        </p>
      )}
      <span id={sorter.instructionsId} className="sr-only">
        Drag a photo to reorder it. With a keyboard, press Space, use the arrow
        keys, then press Enter to drop.
      </span>
      <span className="sr-only" role="status">
        {sorter.announcement}
      </span>
      <ol className="photo-grid-editor-list" aria-label="Grid photos">
        {photos?.map((photo, index) => {
          if (needsDescription && photoDescription(photo.alt, photo.caption))
            return null;
          const item = items[index];
          const actionId = field + "-" + photo.entryId;
          return (
            <li
              key={item.id}
              {...(!needsDescription && sorter.rowProps(item.id))}
              className="photo-grid-editor-item"
            >
              <button
                type="button"
                className={
                  needsDescription
                    ? "photo-grid-grip photo-grid-describe"
                    : "photo-grid-grip admin-list-drag-handle"
                }
                disabled={busy || loading}
                title={item.label}
                {...(needsDescription
                  ? {
                      "aria-label": "Describe " + item.label,
                      "aria-haspopup": "dialog" as const,
                      onClick: (event: React.MouseEvent<HTMLButtonElement>) =>
                        editPhoto(photo, event.currentTarget),
                    }
                  : sorter.handleProps(item))}
              >
                <img
                  src={thumbnailPhotoUrl(photo.photoId)}
                  alt=""
                  loading="lazy"
                  width={96}
                  height={96}
                  draggable={false}
                />
              </button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    id={actionId}
                    className="photo-grid-item-actions"
                    aria-label={"Actions for " + item.label}
                    disabled={busy || loading}
                  >
                    <Ellipsis aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() =>
                      editPhoto(photo, document.getElementById(actionId))
                    }
                  >
                    <Pencil aria-hidden="true" /> Edit details
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() =>
                      void submit({ action: "remove", entryId: photo.entryId })
                    }
                  >
                    <Trash2 aria-hidden="true" /> Remove from grid
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          );
        })}
      </ol>
      {batch?.next != null && (
        <div className="photo-pagination">
          <Button
            type="button"
            variant="outline"
            disabled={busy || loading}
            onClick={() => void loadMore()}
          >
            Show more photos
          </Button>
        </div>
      )}
      {library && (
        <PhotoLibraryDialog
          title="Choose photos"
          onClose={() => {
            setLibrary(false);
            setError("");
            setFailed(null);
          }}
          busy={busy}
          returnFocus={opener}
          multiple={{
            selected,
            add: (ids) => {
              if (busy) return;
              setSelected((current) => {
                const next = new Set(current);
                for (const id of ids) {
                  if (next.size >= photoGridAddLimit) break;
                  next.add(id);
                }
                return next;
              });
            },
            toggle: (id) => {
              if (busy) return;
              setSelected((current) => {
                const next = new Set(current);
                if (next.has(id)) next.delete(id);
                else if (next.size < photoGridAddLimit) next.add(id);
                return next;
              });
            },
          }}
          footer={
            <>
              <span className="photo-grid-selection-count" role="status">
                {selected.size} selected
              </span>
              <Button
                type="button"
                disabled={!selected.size || busy}
                onClick={() =>
                  void submit({
                    action: "add",
                    photos: [...selected].map((photoId) => ({
                      photoId,
                      entryId: crypto.randomUUID(),
                    })),
                  })
                }
              >
                {busy
                  ? "Adding photos…"
                  : "Add " +
                    selected.size +
                    (selected.size === 1 ? " photo" : " photos")}
              </Button>
            </>
          }
        >
          {failure}
          {selected.size === photoGridAddLimit && (
            <p>
              You can add up to {photoGridAddLimit.toLocaleString("en-US")}{" "}
              photos at a time.
            </p>
          )}
        </PhotoLibraryDialog>
      )}
      {editing && (
        <Modal
          title="Edit photo details"
          onClose={() => {
            setEditing(null);
            setError("");
            setFailed(null);
          }}
          busy={busy}
          initialFocus={altInput}
          returnFocus={editOpener}
          footer={
            <>
              {nextPhoto && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    busy ||
                    loading ||
                    !photoDescription(editing.alt, editing.caption)
                  }
                  onClick={() => saveDetails(editing, true)}
                >
                  Save and next
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                form={field}
                disabled={busy || loading}
              >
                {busy ? "Saving…" : "Save photo details"}
              </Button>
            </>
          }
        >
          {failure}
          <form
            id={field}
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              saveDetails(editing);
            }}
          >
            <figure className="grid gap-2 m-0">
              <img
                src={thumbnailPhotoUrl(editing.photoId, 640)}
                width={editing.width}
                height={editing.height}
                alt=""
                className="h-32 w-full object-contain rounded-md bg-muted"
              />
              <figcaption
                className="muted text-sm break-all"
                aria-live="polite"
              >
                {editing.name ?? "Photo " + (editIndex + 1)}
              </figcaption>
            </figure>
            <PhotoDescriptionInput
              inputRef={altInput}
              label="Alt text"
              value={editing.alt}
              disabled={busy}
              onChange={(alt) => setEditing({ ...editing, alt })}
            />
            <Label htmlFor={field + "-caption"}>Caption</Label>
            <Textarea
              id={field + "-caption"}
              value={editing.caption}
              maxLength={2000}
              disabled={busy}
              onChange={(event) =>
                setEditing({ ...editing, caption: event.target.value })
              }
            />
          </form>
        </Modal>
      )}
    </div>
  );
}
