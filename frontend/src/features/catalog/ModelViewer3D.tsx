"use client";

import { type ComponentType, type HTMLAttributes, useEffect } from "react";

type ModelViewerTagProps = HTMLAttributes<HTMLElement> & {
  src: string;
  alt?: string;
  "camera-controls"?: boolean;
  "auto-rotate"?: boolean;
  ar?: boolean;
};

const ModelViewerTag = "model-viewer" as unknown as ComponentType<ModelViewerTagProps>;

interface ModelViewer3DProps {
  src: string;
  alt: string;
}

export function ModelViewer3D({ src, alt }: ModelViewer3DProps) {
  useEffect(() => {
    import("@google/model-viewer");
  }, []);

  return (
    <div className="aspect-[3/4] w-full overflow-hidden rounded-lg border bg-muted">
      <ModelViewerTag
        src={src}
        alt={alt}
        camera-controls
        auto-rotate
        ar
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
