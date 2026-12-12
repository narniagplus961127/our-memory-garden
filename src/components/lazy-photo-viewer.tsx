"use client";

import { lazy, Suspense, type ComponentProps } from "react";
import { Modal } from "./modal";
const Viewer = lazy(() =>
  import("./photo-viewer").then(({ PhotoViewer }) => ({
    default: PhotoViewer,
  })),
);

export function PhotoViewer(props: ComponentProps<typeof Viewer>) {
  return (
    <Suspense
      fallback={
        <Modal
          title={props.navigation ? "Photos" : "Photo"}
          label={
            props.label ??
            (props.navigation ? "Photo grid viewer" : "Photo viewer")
          }
          closeLabel="Close photo viewer"
          onClose={props.onClose}
          returnFocus={props.trigger}
          className="photo-lightbox"
        >
          <div className="photo-lightbox-stage">
            <div className="photo-lightbox-loading" role="status">
              Loading photo…
            </div>
          </div>
        </Modal>
      }
    >
      <Viewer {...props} />
    </Suspense>
  );
}
