"use client";
import { useId } from "react";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import type { ImageFocalPoint } from "@/lib/image-framing";

export function ImageFraming({
  value,
  onChange,
}: {
  value?: ImageFocalPoint;
  onChange: (value: ImageFocalPoint | undefined) => void;
}) {
  const id = useId();
  const desktop: ImageFocalPoint = value ?? { x: 50, y: 50 };
  const controls = (mobile: boolean) => {
    const point = mobile ? (desktop.mobile ?? desktop) : desktop;
    return (["x", "y"] as const).map((axis) => {
      const input = `${id}-${mobile ? "mobile" : "desktop"}-${axis}`;
      return (
        <div className="field" key={axis}>
          <Label htmlFor={input}>
            {axis === "x" ? "Horizontal" : "Vertical"} position · {point[axis]}%
          </Label>
          <input
            id={input}
            type="range"
            min="0"
            max="100"
            step="1"
            value={point[axis]}
            aria-valuetext={`${point[axis]}% from ${axis === "x" ? "left" : "top"}`}
            style={{ width: "100%", accentColor: "var(--primary)" }}
            onChange={(event) => {
              const next = {
                x: point.x,
                y: point.y,
                [axis]: Number(event.target.value),
              };
              onChange(
                mobile
                  ? { ...desktop, mobile: next }
                  : { ...desktop, [axis]: Number(event.target.value) },
              );
            }}
          />
        </div>
      );
    });
  };
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <p className="muted">
        Adjust the visible area with Cover fit. Preview desktop and mobile to
        check the crop.
      </p>
      <fieldset
        style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 12 }}
      >
        <legend style={{ marginBottom: 12 }}>Desktop framing</legend>
        {controls(false)}
      </fieldset>
      <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <input
          type="checkbox"
          checked={Boolean(desktop.mobile)}
          onChange={(event) =>
            onChange(
              event.target.checked
                ? { ...desktop, mobile: { x: desktop.x, y: desktop.y } }
                : { x: desktop.x, y: desktop.y },
            )
          }
        />
        <span>Use different framing on mobile</span>
      </label>
      {desktop.mobile && (
        <fieldset
          style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 12 }}
        >
          <legend style={{ marginBottom: 12 }}>Mobile framing</legend>
          {controls(true)}
        </fieldset>
      )}
      <Button
        type="button"
        variant="outline"
        onClick={() => onChange(undefined)}
      >
        Reset to center
      </Button>
    </div>
  );
}
