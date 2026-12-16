"use client";

import { useEffect, useId, useRef, useState } from "react";
import { customEmbedCodeLimit, customEmbedDocument } from "@/lib/custom-embed";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";

export type CustomEmbedProps = {
  embedCode?: string;
  embedTitle?: string;
  embedHeight?: number;
};

export function CustomEmbedCodeField({
  value,
  onChange,
}: {
  value?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>HTML, CSS and JavaScript</Label>
      <Textarea
        id={id}
        className="font-mono"
        rows={8}
        value={value ?? ""}
        maxLength={customEmbedCodeLimit}
        placeholder="<div>…</div>"
        autoCapitalize="off"
        spellCheck={false}
        aria-describedby={id + "-help"}
        onChange={(event) =>
          onChange(event.currentTarget.value.replaceAll("\0", ""))
        }
      />
      <small id={id + "-help"} className="muted">
        Include CSS in &lt;style&gt; and JavaScript in &lt;script&gt;. Use
        self-contained code and embedded assets.
      </small>
    </div>
  );
}

export function CustomEmbed({
  embedCode = "",
  embedTitle,
  embedHeight = 320,
  editing,
}: CustomEmbedProps & { editing: boolean }) {
  const [previewCode, setPreviewCode] = useState<string>();
  const [protectedDocument, setProtectedDocument] = useState(false);
  const interaction = useRef<HTMLDivElement>(null);
  const previewForm = useRef<HTMLFormElement>(null);
  const previewName = useId();
  useEffect(() => {
    if (!editing) return;
    let cancelled = false;
    let unregister: (() => void) | undefined;
    void import("@puckeditor/core").then(({ registerOverlayPortal }) => {
      if (!cancelled)
        unregister = registerOverlayPortal(interaction.current, {
          disableDrag: true,
        });
    });
    return () => {
      cancelled = true;
      unregister?.();
    };
  }, [editing]);
  const configured = Boolean(embedCode.trim());
  const previewing = configured && (!editing || previewCode === embedCode);
  useEffect(() => {
    // Uploads can keep the admin document alive across a visit to the garden.
    setProtectedDocument(Boolean(document.querySelector("script[nonce]")));
  }, []);
  const needsPreviewDocument = editing || protectedDocument;
  useEffect(() => {
    if (previewing && needsPreviewDocument) previewForm.current?.submit();
  }, [embedCode, needsPreviewDocument, previewing]);
  if (!editing && !configured) return null;

  return (
    <div ref={interaction} className="garden-custom-embed">
      {editing && (
        <div className="garden-embed-controls">
          {configured ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setPreviewCode(previewing ? undefined : embedCode)}
            >
              {previewing ? "Hide preview" : "Run preview"}
            </Button>
          ) : (
            <p className="muted">
              Paste your embed code in the block settings.
            </p>
          )}
        </div>
      )}
      {previewing && (
        <>
          <iframe
            title={embedTitle?.trim() || "Custom embed"}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            name={needsPreviewDocument ? previewName : undefined}
            srcDoc={
              needsPreviewDocument ? undefined : customEmbedDocument(embedCode)
            }
            loading={needsPreviewDocument ? "eager" : "lazy"}
            height={embedHeight}
          />
          {needsPreviewDocument && (
            <form
              hidden
              ref={previewForm}
              action="/api/embed-preview"
              method="post"
              target={previewName}
            >
              <input type="hidden" name="code" value={embedCode} />
            </form>
          )}
        </>
      )}
    </div>
  );
}
