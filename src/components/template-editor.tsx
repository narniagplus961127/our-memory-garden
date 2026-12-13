"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { equal } from "@/lib/page-merge";
import { templatePlaceholders, type PageTemplate } from "@/lib/page-templates";
import { GardenEditor } from "./page-editor";
import { Button } from "./ui/button";
import { clearAccountRecovery, logoutSignal } from "@/lib/editor-recovery";
import {
  parseTemplateRecovery,
  templateRecoveryPrefix,
} from "@/lib/template-recovery";
import { saveRequest } from "@/lib/save-request";

type Draft = Pick<PageTemplate, "name" | "content">;

export function TemplateEditor({
  template,
  accountId,
}: {
  template: PageTemplate;
  accountId: string;
}) {
  const [saved, setSaved] = useState(() => ({
    ...template,
    content: templatePlaceholders(template.content),
  }));
  const [draft, setDraft] = useState<Draft>({
    name: template.name,
    content: saved.content,
  });
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{
    draft: Draft;
    message: string;
    conflict: boolean;
  } | null>(null);
  const pending = useRef(false);
  const active = useRef(false),
    recoveryKey = useRef("");
  const uncertain = useRef<Draft | null>(null);
  const reviewBase = useRef<{ version: number; base: Draft } | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const [warning, setWarning] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const [reviewRecovery, setReviewRecovery] = useState(false);
  const dirty =
    draft.name !== saved.name || !equal(draft.content, saved.content);
  const error =
    failure && (failure.conflict || failure.draft === draft)
      ? failure.message
      : "";
  useEffect(() => {
    active.current = true;
    const prefix = templateRecoveryPrefix(accountId, template.id);
    try {
      const sessionKey = prefix + "session";
      const session = sessionStorage.getItem(sessionKey) ?? crypto.randomUUID();
      sessionStorage.setItem(sessionKey, session);
      recoveryKey.current = prefix + session;
      const copy = parseTemplateRecovery(
        localStorage.getItem(recoveryKey.current),
        accountId,
        template.id,
      );
      if (copy) {
        setDraft(copy.draft);
        setRecovered(true);
        if (
          copy.version !== template.version &&
          !equal(copy.draft, {
            name: template.name,
            content: templatePlaceholders(template.content),
          })
        ) {
          reviewBase.current = { version: copy.version, base: copy.base };
          setReviewRecovery(true);
        }
      }
    } catch {
      setWarning(
        "Device recovery is unavailable. Keep this editor open until your changes are saved.",
      );
    }
    setHydrated(true);
    const stop = () => {
      active.current = false;
      clearAccountRecovery(accountId);
      setSignedOut(true);
    };
    const localLogout = (event: Event) => {
      if ((event as CustomEvent).detail === accountId) stop();
    };
    const remoteLogout = (event: StorageEvent) => {
      if (event.key !== logoutSignal || !event.newValue) return;
      try {
        if (JSON.parse(event.newValue).accountId === accountId) {
          stop();
          window.location.assign("/login");
        }
      } catch {}
    };
    window.addEventListener(logoutSignal, localLogout);
    window.addEventListener("storage", remoteLogout);
    return () => {
      active.current = false;
      window.removeEventListener(logoutSignal, localLogout);
      window.removeEventListener("storage", remoteLogout);
    };
  }, [
    accountId,
    template.id,
    template.version,
    template.name,
    template.content,
  ]);
  useEffect(() => {
    if (!hydrated || !active.current || !recoveryKey.current) return;
    try {
      if (!dirty) localStorage.removeItem(recoveryKey.current);
      else {
        const base =
          reviewRecovery && reviewBase.current
            ? reviewBase.current
            : {
                version: saved.version,
                base: { name: saved.name, content: saved.content },
              };
        const raw = JSON.stringify({
          schemaVersion: "template-1",
          accountId,
          templateId: template.id,
          ...base,
          draft,
        });
        if (raw.length > 1000000) throw new Error();
        localStorage.setItem(recoveryKey.current, raw);
      }
      setWarning("");
    } catch {
      setWarning(
        "Device recovery is unavailable. Keep this editor open until your changes are saved.",
      );
    }
  }, [accountId, template.id, draft, saved, dirty, hydrated, reviewRecovery]);
  useEffect(() => {
    if (signedOut || (!dirty && !busy)) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy, dirty, signedOut]);

  const save = useCallback(async () => {
    if (
      !active.current ||
      pending.current ||
      !dirty ||
      !draft.name.trim() ||
      reviewRecovery
    )
      return;
    pending.current = true;
    setBusy(true);
    setFailure(null);
    const submitted = draft;
    let conflict = false;
    try {
      let version = saved.version;
      if (uncertain.current) {
        const { response, result: remote } = await saveRequest(
          "/api/templates/" + template.id,
        );
        if (!active.current) return;
        if (!response.ok)
          throw new Error(
            "Could not confirm the saved template. Please sign in again or retry.",
          );
        if (
          equal(
            { name: remote.name, content: remote.content },
            uncertain.current,
          )
        ) {
          setSaved(remote);
          version = remote.version;
        } else if (remote.version !== saved.version) {
          conflict = true;
          reviewBase.current = {
            version: saved.version,
            base: { name: saved.name, content: saved.content },
          };
          setSaved(remote);
          setReviewRecovery(true);
          throw new Error(
            "The saved template changed. Your recovered draft is kept; review the saved template before replacing it.",
          );
        }
        uncertain.current = null;
      }
      const { response, result } = await saveRequest(
        "/api/templates/" + template.id,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...submitted, version }),
        },
      );
      if (response.status >= 500)
        throw Error(
          "The garden is temporarily unavailable. Your template changes are still in this editor. Please try saving again.",
        );
      if (!active.current) return;
      if (!response.ok) {
        conflict = response.status === 409;
        if (response.status === 401 || response.status === 403) {
          active.current = false;
          clearAccountRecovery(accountId);
          setSignedOut(true);
          window.location.assign("/login");
          return;
        }
        if (conflict) {
          const { response: check, result: latest } = await saveRequest(
            "/api/templates/" + template.id,
          );
          if (active.current && check.ok) {
            reviewBase.current = {
              version: saved.version,
              base: { name: saved.name, content: saved.content },
            };
            setSaved(latest);
            setReviewRecovery(true);
          }
        }
        throw new Error(result.error ?? "Could not save the template.");
      }
      setSaved(result);
      setRecovered(false);
      setDraft((current) =>
        current === submitted
          ? { name: result.name, content: result.content }
          : current,
      );
    } catch (cause) {
      if (!active.current) return;
      if (!conflict) uncertain.current ??= submitted;
      setFailure({
        draft: submitted,
        conflict,
        message:
          cause instanceof Error && !(cause instanceof TypeError)
            ? cause.message
            : "Could not connect. Try again.",
      });
    } finally {
      pending.current = false;
      if (active.current) setBusy(false);
    }
  }, [dirty, draft, saved, template.id, reviewRecovery, accountId]);

  useEffect(() => {
    if (
      !hydrated ||
      signedOut ||
      reviewRecovery ||
      !dirty ||
      busy ||
      error ||
      !draft.name.trim()
    )
      return;
    const timer = window.setTimeout(() => void save(), 650);
    return () => window.clearTimeout(timer);
  }, [
    busy,
    dirty,
    draft.name,
    error,
    save,
    hydrated,
    signedOut,
    reviewRecovery,
  ]);

  return (
    <GardenEditor
      initialContent={template.content}
      onContent={(content) =>
        setDraft((current) =>
          equal(current.content, content) ? current : { ...current, content },
        )
      }
      workspace={{
        title: draft.name,
        content: draft.content,
        status: signedOut
          ? "Signed out"
          : reviewRecovery
            ? "Recovered · review needed"
            : busy
              ? "Saving…"
              : error
                ? "Not saved"
                : !dirty
                  ? "Saved"
                  : !draft.name.trim()
                    ? "Enter a name to save"
                    : "Saving…",
        error,
        feedback: (
          <>
            {warning && <p role="status">{warning}</p>}
            {recovered && !reviewRecovery && dirty && (
              <p role="status">Recovered your unsaved template changes.</p>
            )}
            {reviewRecovery && (
              <div role="status" className="editor-template-recovery">
                <p>
                  This template changed since your device copy was saved. Choose
                  which content to keep.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => {
                      reviewBase.current = null;
                      uncertain.current = null;
                      setReviewRecovery(false);
                      setFailure(null);
                    }}
                  >
                    Keep recovered draft
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDraft({ name: saved.name, content: saved.content });
                      setReviewRecovery(false);
                      setRecovered(false);
                      setFailure(null);
                    }}
                  >
                    Use saved template
                  </Button>
                </div>
              </div>
            )}
          </>
        ),
        retry: error && !failure?.conflict ? () => void save() : undefined,
        canLeave: () =>
          signedOut ||
          (!dirty && !busy) ||
          window.confirm("Leave before your template changes finish saving?"),
        onMetadata: ({ title, content }) =>
          setDraft((current) => ({
            name: title ?? current.name,
            content: content ?? current.content,
          })),
      }}
    />
  );
}
