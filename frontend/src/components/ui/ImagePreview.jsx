import React, { useEffect, useRef, useState } from "react";
import { Dialog } from "@headlessui/react";
import "./ImagePreview.css";

export default function ImagePreview({
  src,
  fallback,
  className,
  label = "Image preview",
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const scrollPosition = useRef({ x: 0, y: 0 });
  const panelRef = useRef(null);
  useEffect(() => {
    setFailed(false);
    setOpen(false);
  }, [src]);
  useEffect(() => {
    if (!open) return undefined;
    let secondFrame = 0;
    const restoreScroll = () => {
      window.scrollTo(scrollPosition.current.x, scrollPosition.current.y);
      document.documentElement.scrollTop = scrollPosition.current.y;
      document.body.scrollTop = scrollPosition.current.y;
    };
    const firstFrame = window.requestAnimationFrame(() => {
      restoreScroll();
      secondFrame = window.requestAnimationFrame(restoreScroll);
    });
    const restoreTimer = window.setTimeout(restoreScroll, 120);
    return () => {
      window.cancelAnimationFrame(firstFrame);
      if (secondFrame) window.cancelAnimationFrame(secondFrame);
      window.clearTimeout(restoreTimer);
    };
  }, [open]);
  const available = Boolean(src) && !failed;
  const photo = (
    <img
      className={className}
      src={available ? src : fallback}
      alt={label}
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
  return (
    <>
      {available ? (
        <button
          type="button"
          className="image-preview-trigger"
          aria-label={`Open ${label}`}
          onClick={() => {
            scrollPosition.current = { x: window.scrollX, y: window.scrollY };
            setOpen(true);
          }}
        >
          {photo}
        </button>
      ) : (
        photo
      )}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        className="image-preview-dialog"
        initialFocus={panelRef}
      >
        <div className="image-preview-backdrop" aria-hidden="true" />
        <div className="image-preview-position">
          <Dialog.Panel
            ref={panelRef}
            tabIndex={-1}
            className="image-preview-panel"
          >
            <Dialog.Title className="sr-only">{label}</Dialog.Title>
            <button
              type="button"
              className="image-preview-close"
              aria-label="Close image preview"
              onClick={() => setOpen(false)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
            <img
              className="image-preview-full"
              src={src}
              alt={label}
              onError={() => {
                setFailed(true);
                setOpen(false);
              }}
            />
          </Dialog.Panel>
        </div>
      </Dialog>
    </>
  );
}
