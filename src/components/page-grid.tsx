"use client";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { NativeSelectOption } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import {
  categoryLabels,
  validPageGridLimit,
  type Category,
  type GridSelection,
  type PageCard,
} from "@/lib/organization";
import { PageCards } from "./page-cards";
import { CardGridSkeleton } from "./loading-skeletons";
import { PageChoiceSelect, usePageChoiceLabels } from "./page-choice-select";
import { loadChoiceData } from "@/lib/choice-request-cache";
export function PageGrid({
  selection,
  showDate = true,
  cards,
}: {
  selection: GridSelection;
  showDate?: boolean;
  cards?: PageCard[];
}) {
  const [loaded, setLoaded] = useState<PageCard[]>(cards ?? []),
    [loading, setLoading] = useState(!cards),
    [error, setError] = useState("");
  const key = JSON.stringify(selection);
  useEffect(() => {
    if (cards) {
      setLoaded(cards);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoaded([]);
    setError("");
    setLoading(true);
    fetch("/api/page-grid?selection=" + encodeURIComponent(key))
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw Error(data.error);
        if (!cancelled) setLoaded(data);
      })
      .catch(() => {
        if (!cancelled)
          setError("Could not load pages. Reopen this page to retry.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [key, cards]);
  return loading ? (
    <CardGridSkeleton
      count={Math.min(
        6,
        selection.limit ?? 6,
        selection.mode === "manual" ? selection.pageIds.length : 6,
      )}
    />
  ) : (
    <PageCards cards={loaded} showDate={showDate} error={error} />
  );
}
export function PageGridSettings({
  value,
  onChange,
}: {
  value: GridSelection;
  onChange: (value: GridSelection) => void;
}) {
  const [categories, setCategories] = useState<Category[]>([]),
    [pick, setPick] = useState(""),
    [error, setError] = useState("");
  const selected = usePageChoiceLabels(
    value.mode === "manual" ? value.pageIds : [],
  );
  useEffect(() => {
    if (value.mode !== "category") return;
    let cancelled = false;
    setError("");
    loadChoiceData<Category[]>("/api/categories")
      .then((categories) => {
        if (!cancelled) {
          setCategories(categories);
        }
      })
      .catch(() => {
        if (!cancelled)
          setError("Could not load page choices. Reopen settings to retry.");
      });
    return () => {
      cancelled = true;
    };
  }, [value.mode]);
  function move(index: number, offset: number) {
    const pageIds = [...value.pageIds];
    [pageIds[index], pageIds[index + offset]] = [
      pageIds[index + offset],
      pageIds[index],
    ];
    onChange({ ...value, pageIds });
  }
  return (
    <div className="field page-grid-settings">
      <Label htmlFor="grid-mode">Grid selection</Label>
      <NativeSelect
        id="grid-mode"
        value={value.mode}
        onChange={(e) =>
          onChange({
            ...value,
            mode: e.target.value === "category" ? "category" : "manual",
          })
        }
      >
        <NativeSelectOption value="manual">
          Choose pages manually
        </NativeSelectOption>
        <NativeSelectOption value="category">
          Pages in a category
        </NativeSelectOption>
      </NativeSelect>
      <Label htmlFor="grid-limit">Maximum pages</Label>
      <Input
        id="grid-limit"
        type="number"
        min={1}
        step={1}
        placeholder="All pages"
        value={value.limit ?? ""}
        onChange={({ currentTarget: input }) => {
          if (input.validity.badInput) return;
          if (input.value === "") onChange({ ...value, limit: undefined });
          else if (validPageGridLimit(input.valueAsNumber))
            onChange({ ...value, limit: input.valueAsNumber });
        }}
      />
      {value.mode === "category" ? (
        <>
          <Label htmlFor="grid-category">Grid category</Label>
          <NativeSelect
            id="grid-category"
            value={value.categoryId}
            onChange={(e) => onChange({ ...value, categoryId: e.target.value })}
          >
            <NativeSelectOption value="">Choose a category</NativeSelectOption>
            {value.categoryId &&
              !categories.some((c) => c.id === value.categoryId) && (
                <NativeSelectOption value={value.categoryId}>
                  Unavailable category
                </NativeSelectOption>
              )}
            {[...categoryLabels(categories)]
              .sort(([, a], [, b]) => a.localeCompare(b))
              .map(([id, label]) => (
                <NativeSelectOption key={id} value={id}>
                  {label}
                </NativeSelectOption>
              ))}
          </NativeSelect>
        </>
      ) : (
        <>
          <Label htmlFor="grid-page">Add page to grid</Label>
          <PageChoiceSelect
            id="grid-page"
            value={pick}
            onChange={setPick}
            excludeIds={value.pageIds}
          />
          <Button
            className="secondary"
            disabled={
              !pick ||
              value.pageIds.includes(pick) ||
              value.pageIds.length >= 100
            }
            onClick={() => {
              onChange({ ...value, pageIds: [...value.pageIds, pick] });
              setPick("");
            }}
          >
            Add selected page
          </Button>
          <ol className="grid-selected-pages">
            {value.pageIds.map((id, i) => {
              const p = selected.pages.find((p) => p.id === id);
              return (
                <li key={id}>
                  <span>
                    {p?.title ??
                      (selected.loading
                        ? "Loading page…"
                        : selected.error
                          ? "Selected page"
                          : "Unavailable page")}
                    {p?.visibility === "private" && <small> · Private</small>}
                  </span>
                  <div className="actions">
                    <Button
                      className="secondary"
                      aria-label={"Move page up " + (i + 1)}
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                    >
                      ↑
                    </Button>
                    <Button
                      className="secondary"
                      aria-label={"Move page down " + (i + 1)}
                      disabled={i === value.pageIds.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      ↓
                    </Button>
                    <Button
                      className="secondary"
                      aria-label={"Remove page " + (i + 1)}
                      onClick={() =>
                        onChange({
                          ...value,
                          pageIds: value.pageIds.filter((v) => v !== id),
                        })
                      }
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
      <p className="muted">
        <small>
          Private pages appear only for administrators. Create and rename
          categories on the Categories page.
        </small>
      </p>
      {value.mode === "category" && error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {selected.error && (
        <div role="alert">
          <p className="error">{selected.error}</p>
          <Button type="button" className="secondary" onClick={selected.retry}>
            Retry selected pages
          </Button>
        </div>
      )}
    </div>
  );
}
