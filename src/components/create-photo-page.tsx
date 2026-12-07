"use client";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import type { PhotoListItem } from "@/lib/media";
import { categoryLabels, categoryPath } from "@/lib/organization";
import type { PhotoPageChoices } from "@/lib/photo-page";
import { Modal } from "./modal";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { NativeSelect } from "./ui/native-select";
import { PhotoImage } from "./photo-image";

export function CreatePhotoPage({
  photos,
  onClose,
  returnFocus,
}: {
  photos: PhotoListItem[];
  onClose: () => void;
  returnFocus: RefObject<HTMLButtonElement | null>;
}) {
  const router = useRouter(),
    formId = useId();
  const [requestId] = useState(() => crypto.randomUUID());
  const [choices, setChoices] = useState<PhotoPageChoices>();
  const [reload, setReload] = useState(0),
    [loading, setLoading] = useState(true);
  const [title, setTitle] = useState(""),
    [date, setDate] = useState("");
  const [templateId, setTemplateId] = useState("memory"),
    [target, setTarget] = useState("@new-grid");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [coverPhotoId, setCoverPhotoId] = useState(photos[0].id);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const submitting = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    void fetch("/api/pages/from-photos", {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
      cache: "no-store",
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "Could not load page choices.");
        if (!controller.signal.aborted) {
          setChoices(data);
          setCategoryIds((current) =>
            current.filter((id) =>
              data.categories.some(
                (category: { id: string }) => category.id === id,
              ),
            ),
          );
          setError("");
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted)
          setError(
            failure instanceof Error
              ? failure.message
              : "Could not load page choices.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reload]);
  const template = choices?.templates.find((item) => item.id === templateId);
  const targets = template?.targets ?? [];
  const targetValid = [
    "@new-grid",
    "@new-swiper",
    ...targets.map(({ id }) => id),
  ].includes(target);
  const categoryNames = categoryLabels(choices?.categories ?? []);
  const cover = photos.find((photo) => photo.id === coverPhotoId)!;
  async function create() {
    if (submitting.current || !template || !targetValid) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/pages/from-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          title,
          date: date || null,
          templateId,
          templateVersion: template.version,
          targetBlockId: target,
          categoryIds,
          coverPhotoId,
          photoIds: photos.map(({ id }) => id),
        }),
        signal: AbortSignal.timeout(60000),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Could not create the page.");
      router.push("/admin/pages/" + result.id);
    } catch (failure) {
      setError(
        failure instanceof TypeError ||
          (failure instanceof Error && failure.name === "TimeoutError")
          ? "Connection interrupted. Retry Create page to open the same page without creating a duplicate."
          : failure instanceof Error
            ? failure.message
            : "Could not create the page.",
      );
      setBusy(false);
      submitting.current = false;
    }
  }
  return (
    <Modal
      title="Create page from photos"
      description={`${photos.length} selected ${photos.length === 1 ? "photo" : "photos"}, in selection order. Your new page starts private.`}
      onClose={onClose}
      returnFocus={returnFocus}
      busy={busy}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form={formId}
            disabled={
              busy || loading || !template || !targetValid || !title.trim()
            }
          >
            {busy ? "Creating page…" : "Create page"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          void create();
        }}
        className="grid min-w-0 gap-5"
      >
        <fieldset
          disabled={busy}
          className="m-0 grid min-w-0 items-start gap-5 border-0 p-0 sm:grid-cols-2"
        >
          <div className="grid gap-2">
            <Label htmlFor={formId + "-title"}>Page title</Label>
            <Input
              id={formId + "-title"}
              required
              maxLength={200}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="我们的 Melaka 小旅行"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={formId + "-date"}>Event date (optional)</Label>
            <Input
              type="date"
              id={formId + "-date"}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            <p className="m-0 text-sm muted">
              The date in the page follows this setting automatically.
            </p>
          </div>
          {loading ? (
            <p role="status">Loading templates and categories…</p>
          ) : (
            <>
              <div className="grid gap-2">
                <Label htmlFor={formId + "-template"}>Template</Label>
                <NativeSelect
                  id={formId + "-template"}
                  value={templateId}
                  onChange={(event) => {
                    const next = choices?.templates.find(
                      ({ id }) => id === event.target.value,
                    );
                    setTemplateId(event.target.value);
                    setTarget(next?.targets[0]?.id ?? "@new-grid");
                  }}
                >
                  {!template && (
                    <option value={templateId} disabled>
                      Template unavailable — choose another
                    </option>
                  )}
                  {choices?.templates.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </NativeSelect>
                <p className="m-0 text-sm muted">
                  Memory page adds a banner and title. Saved templates keep
                  their layout with photo placeholders.
                </p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor={formId + "-target"}>
                  Put selected photos in
                </Label>
                <NativeSelect
                  id={formId + "-target"}
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                >
                  {!targetValid && (
                    <option value={target} disabled>
                      Collection changed — choose another
                    </option>
                  )}
                  {targets.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                  <option value="@new-grid">Add a Photo Grid</option>
                  <option value="@new-swiper">Add a Photo Swiper</option>
                </NativeSelect>
                {targets.length > 1 && (
                  <p className="m-0 text-sm muted">
                    Only this collection is filled. Other photo placeholders
                    remain editable.
                  </p>
                )}
              </div>
              {!!choices?.categories.length && (
                <fieldset className="m-0 grid min-w-0 gap-2 border-0 p-0">
                  <legend className="mb-2 text-sm font-medium">
                    Categories (optional)
                  </legend>
                  <div className="max-h-44 overflow-y-auto rounded-md border p-2">
                    {choices.categories.map((category) => (
                      <label
                        key={category.id}
                        className="flex min-h-11 cursor-pointer items-center gap-3 rounded px-2 text-sm focus-within:bg-accent"
                      >
                        <input
                          type="checkbox"
                          className="size-4 min-h-0 shrink-0 p-0 accent-primary"
                          checked={categoryIds.includes(category.id)}
                          onChange={(event) =>
                            setCategoryIds((current) =>
                              event.target.checked
                                ? [
                                    ...new Set([
                                      ...current,
                                      ...categoryPath(
                                        category,
                                        choices.categories,
                                      ).map(({ id }) => id),
                                    ]),
                                  ]
                                : current.filter(
                                    (id) =>
                                      !categoryPath(
                                        choices.categories.find(
                                          (item) => item.id === id,
                                        ) ?? category,
                                        choices.categories,
                                      ).some((item) => item.id === category.id),
                                  ),
                            )
                          }
                        />
                        <span className="min-w-0 break-words">
                          {categoryNames.get(category.id)}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </>
          )}
          <div className="grid gap-3">
            <Label htmlFor={formId + "-cover"}>Banner and page cover</Label>
            <NativeSelect
              id={formId + "-cover"}
              value={coverPhotoId}
              onChange={(event) => setCoverPhotoId(event.target.value)}
            >
              {photos.map((photo, index) => (
                <option key={photo.id} value={photo.id}>
                  {index + 1}. {photo.name}
                </option>
              ))}
            </NativeSelect>
            <PhotoImage
              src={`/api/media/${cover.id}/thumb-320`}
              alt={"Banner preview: " + cover.name}
              className="h-36 w-full bg-muted object-contain"
            />
          </div>
        </fieldset>
        {error && (
          <div role="alert" className="grid gap-3">
            <p className="m-0 text-sm text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              disabled={busy || loading}
              onClick={() => setReload((value) => value + 1)}
            >
              Reload choices
            </Button>
          </div>
        )}
      </form>
    </Modal>
  );
}
