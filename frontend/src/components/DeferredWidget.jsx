import { Suspense, useEffect, useRef, useState } from "react";

// Load a dashboard widget near the viewport, then keep it mounted while scrolling.
export default function DeferredWidget({ children, minHeight = 200 }) {
  const containerRef = useRef(null);
  const [visible, setVisible] = useState(
    () => typeof IntersectionObserver === "undefined"
  );
  const placeholder = <div style={{ minHeight }} aria-busy="true" />;

  useEffect(() => {
    if (visible) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "120px" }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={containerRef}>
      {visible ? (
        <Suspense fallback={placeholder}>{children}</Suspense>
      ) : (
        placeholder
      )}
    </div>
  );
}
