import "@/utils/pdfBrowserRuntime";
import React, { useEffect, useRef, useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { Document, Page, pdfjs } from "react-pdf";
import Icon from "./Icon";
import PdfAnnotationLayer from "./PdfAnnotationLayer";
import {
  emptyHistory,
  commitMarks,
  undoMarks,
  redoMarks,
  buildAnnotatedPdf,
} from "./pdfAnnotations";
import { preparePrintDocument } from "./pdfPrintDocument";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "./GlobalPdfViewer.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

const PdfLoading = ({ text = "Preparing PDF…" }) => (
  <div
    className="global-pdf-message global-pdf-loading"
    role="status"
    aria-live="polite"
  >
    <Icon icon="heroicons:arrow-path" className="global-pdf-loading-spinner" />
    <strong>{text}</strong>
    <span>Please wait while the report is updated.</span>
  </div>
);

const Thumbnail = ({ number, selected, onSelect }) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      className={`global-pdf-thumbnail ${selected ? "is-selected" : ""}`}
      aria-label={`Go to page ${number}`}
      aria-current={selected ? "page" : undefined}
      onClick={onSelect}
    >
      <div className="global-pdf-thumbnail-paper">
        {visible && (
          <Page
            pageNumber={number}
            width={112}
            renderTextLayer={false}
            renderAnnotationLayer={false}
            loading={<span>…</span>}
          />
        )}
      </div>
      <span>Page {number}</span>
    </button>
  );
};

const PreviewPage = ({
  number,
  width,
  contentRef,
  initialRatio,
  marks,
  tool,
  color,
  thickness,
  onCommit,
}) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [ratio, setRatio] = useState(initialRatio);
  const [rendered, setRendered] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { root: contentRef.current, rootMargin: "800px 0px" }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [contentRef]);
  return (
    <div
      ref={ref}
      className="global-pdf-paper"
      data-page-number={number}
      aria-label={`PDF page ${number}`}
      style={{ width, minHeight: width * ratio }}
    >
      {visible && (
        <Page
          pageNumber={number}
          width={width}
          loading={<div className="global-pdf-message">Rendering page…</div>}
          onLoadSuccess={(value) => {
            const viewport = value.getViewport({ scale: 1 });
            setRatio(viewport.height / viewport.width);
          }}
          onRenderSuccess={() => setRendered(true)}
        />
      )}
      {rendered && (
        <PdfAnnotationLayer
          marks={marks}
          tool={tool}
          color={color}
          thickness={thickness}
          ratio={ratio}
          onCommit={onCommit}
        />
      )}
    </div>
  );
};

// Accept any renderer Document; controls and theme are shared across reports.
const GlobalPdfViewer = ({
  children,
  title = "Print preview",
  height = 800,
  filename = "report.pdf",
  toolbarActions,
  beforePrintActions,
  initialZoom = 1,
  printOrientation,
  onPreparingChange,
}) => {
  const [url, setUrl] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [sidebar, setSidebar] = useState(true);
  const [zoom, setZoom] = useState(initialZoom);
  const [width, setWidth] = useState(800);
  const [printRequest, setPrintRequest] = useState(0);
  const [printHtml, setPrintHtml] = useState(null);
  const [bytes, setBytes] = useState(null);
  const [histories, setHistories] = useState({});
  const [tool, setTool] = useState(null);
  const [color, setColor] = useState("#dc2626");
  const [thickness, setThickness] = useState(3);
  const [ratio, setRatio] = useState(0.707);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  useEffect(() => {
    setZoom(initialZoom);
  }, [initialZoom]);
  const exportUrls = useRef(new Set());
  const history = histories[page] || emptyHistory();
  const content = useRef(null);
  useEffect(
    () => () => {
      exportUrls.current.forEach((value) => URL.revokeObjectURL(value));
    },
    []
  );
  useEffect(() => {
    let active = true;
    let objectUrl;
    onPreparingChange?.(true);
    setUrl(null);
    setError("");
    setPage(1);
    setPages(0);
    setPrintRequest(0);
    setHistories({});
    setBytes(null);
    setPrintHtml(null);
    setExportError("");
    // Let the loading state paint before the renderer starts its synchronous layout work.
    let timer;
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        if (!active) return;
        Promise.resolve()
          .then(() => pdf(children).toBlob())
          .then(async (blob) => {
            const sourceBytes = await blob.arrayBuffer();
            if (!active) return;
            objectUrl = URL.createObjectURL(blob);
            setBytes(sourceBytes);
            setUrl(objectUrl);
            onPreparingChange?.(false);
          })
          .catch((err) => {
            if (active) {
              console.error(err);
              setError("Could not prepare the PDF preview.");
              onPreparingChange?.(false);
            }
          });
      }, 0);
    });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [children, retry, onPreparingChange]);
  useEffect(() => {
    if (!url || error) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(240, entry.contentRect.width - 32))
    );
    if (content.current) observer.observe(content.current);
    return () => observer.disconnect();
  }, [url, pages, sidebar, error]);
  useEffect(() => {
    const element = content.current;
    if (!element || !url || error) return;
    const handleWheel = (event) => {
      if (
        !event.ctrlKey ||
        !event.target.closest(".global-pdf-paper") ||
        !event.deltaY
      )
        return;
      event.preventDefault();
      setZoom((value) =>
        Math.max(
          0.5,
          Math.min(
            2,
            Math.round((value + (event.deltaY < 0 ? 0.1 : -0.1)) * 100) / 100
          )
        )
      );
    };
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, [url, pages, sidebar, error]);
  useEffect(() => {
    const element = content.current;
    if (!element || !pages) return;
    let frame;
    const trackPage = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const target =
          element.getBoundingClientRect().top +
          Math.min(120, element.clientHeight / 4);
        const papers = element.querySelectorAll("[data-page-number]");
        let current = 1;
        for (const paper of papers) {
          if (paper.getBoundingClientRect().top <= target)
            current = Number(paper.dataset.pageNumber);
          else break;
        }
        setPage(current);
      });
    };
    element.addEventListener("scroll", trackPage, { passive: true });
    return () => {
      element.removeEventListener("scroll", trackPage);
      cancelAnimationFrame(frame);
    };
  }, [pages, url, sidebar, error]);
  const selectPage = (value) => {
    const next = Math.max(1, Math.min(pages || 1, value));
    setPage(next);
    const element = content.current;
    const paper = element?.querySelector(`[data-page-number="${next}"]`);
    if (paper)
      element.scrollTo({
        top:
          element.scrollTop +
          paper.getBoundingClientRect().top -
          element.getBoundingClientRect().top -
          16,
        left: 0,
      });
  };
  const updateHistory = (change, number = page) =>
    setHistories((previous) => ({
      ...previous,
      [number]: change(previous[number] || emptyHistory()),
    }));
  const exportPdf = async (print = false) => {
    if (!bytes || exporting) return;
    setExporting(true);
    setExportError("");
    try {
      const marked = Object.values(histories).some(
        (value) => value.present.length
      );
      const blob = marked
        ? await buildAnnotatedPdf(bytes, histories)
        : new Blob([bytes], { type: "application/pdf" });
      if (print) {
        setPrintHtml(
          await preparePrintDocument(blob, pdfjs, title, printOrientation)
        );
        setPrintRequest((value) => value + 1);
      } else {
        const outputUrl = URL.createObjectURL(blob);
        exportUrls.current.add(outputUrl);
        const link = document.createElement("a");
        link.href = outputUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => {
          URL.revokeObjectURL(outputUrl);
          exportUrls.current.delete(outputUrl);
        }, 60000);
      }
    } catch (err) {
      console.error(err);
      setExportError("Could not export the marked PDF. Please try again.");
    } finally {
      setExporting(false);
    }
  };
  return (
    <section
      className="global-pdf-viewer"
      aria-label={`${title} PDF viewer`}
      aria-busy={!error && (!url || !pages)}
      style={{ "--pdf-height": `${height}px` }}
    >
      <header className="global-pdf-toolbar">
        <button
          type="button"
          aria-label="Toggle page previews"
          aria-expanded={sidebar}
          onClick={() => setSidebar((value) => !value)}
        >
          <Icon icon="heroicons:bars-3" />
        </button>
        <strong className="global-pdf-title">{title}</strong>
        <div className="global-pdf-navigation">
          <button
            type="button"
            aria-label="Previous page"
            disabled={!pages || page <= 1}
            onClick={() => selectPage(page - 1)}
          >
            <Icon icon="heroicons:chevron-left" />
          </button>
          <label className="global-pdf-page-number">
            <span className="sr-only">Page number</span>
            <input
              placeholder="Page number"
              type="number"
              min={1}
              max={pages || 1}
              value={page}
              disabled={!pages}
              onChange={(event) => selectPage(Number(event.target.value) || 1)}
            />
            <span>/ {pages || "—"}</span>
          </label>
          <button
            type="button"
            aria-label="Next page"
            disabled={!pages || page >= pages}
            onClick={() => selectPage(page + 1)}
          >
            <Icon icon="heroicons:chevron-right" />
          </button>
        </div>
        <div className="global-pdf-zoom">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={zoom <= 0.5}
            onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}
          >
            −
          </button>
          <button type="button" title="Fit to width" onClick={() => setZoom(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            disabled={zoom >= 2}
            onClick={() => setZoom((value) => Math.min(2, value + 0.25))}
          >
            +
          </button>
        </div>
        <div className="global-pdf-tools">
          <button
            type="button"
            aria-label="Pen tools"
            title="Pen tools"
            aria-pressed={Boolean(tool)}
            disabled={!pages}
            className={tool ? "is-active" : ""}
            onClick={() => setTool((value) => (value ? null : "pen"))}
          >
            <Icon icon="heroicons:pencil" />
          </button>
          <button
            type="button"
            disabled={!bytes || Boolean(error) || exporting}
            onClick={() => exportPdf()}
            aria-label="Download PDF with marks"
            title="Download PDF with marks"
          >
            <Icon icon="heroicons:arrow-down-tray" />
          </button>
          {beforePrintActions}
          <button
            type="button"
            disabled={!bytes || Boolean(error) || exporting}
            onClick={() => exportPdf(true)}
            aria-label="Print PDF with marks"
            title="Print PDF with marks"
          >
            <Icon icon="heroicons:printer" />
          </button>
          {toolbarActions}
        </div>
      </header>
      {tool && (
        <div className="global-pdf-pen-toolbar" aria-label="Pen settings">
          <div className="global-pdf-pen-modes">
            {[
              ["pen", "Pen", "heroicons:pencil"],
              ["highlighter", "Highlighter", "heroicons:paint-brush"],
              ["eraser", "Eraser", "mdi:eraser"],
            ].map(([mode, label, icon]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={tool === mode}
                className={tool === mode ? "is-active" : ""}
                onClick={() => setTool(mode)}
              >
                <Icon icon={icon} />
                {label}
              </button>
            ))}
          </div>
          <label className="global-pdf-pen-color">
            Color{" "}
            <input
              aria-label="Pen color"
              type="color"
              value={color}
              onChange={(event) => setColor(event.target.value)}
            />
          </label>
          <label className="global-pdf-pen-size">
            Thickness{" "}
            <input
              aria-label="Pen thickness"
              type="range"
              min="1"
              max="12"
              value={thickness}
              onChange={(event) => setThickness(Number(event.target.value))}
            />
            <span>{thickness}</span>
          </label>
          <div className="global-pdf-pen-history">
            <button
              type="button"
              disabled={!history.past.length}
              onClick={() => updateHistory(undoMarks)}
              title="Undo"
            >
              <Icon icon="heroicons:arrow-uturn-left" />
              Undo
            </button>
            <button
              type="button"
              disabled={!history.future.length}
              onClick={() => updateHistory(redoMarks)}
              title="Redo"
            >
              <Icon icon="heroicons:arrow-uturn-right" />
              Redo
            </button>
            <button
              type="button"
              disabled={!history.present.length}
              onClick={() => updateHistory((value) => commitMarks(value, []))}
            >
              <Icon icon="heroicons:trash" />
              Clear page
            </button>
            <button type="button" onClick={() => setTool(null)}>
              Done
            </button>
          </div>
          <span className="global-pdf-pen-hint">
            Marks are included when you download or print.
          </span>
        </div>
      )}
      {exportError && (
        <p className="global-pdf-export-error" role="alert">
          {exportError}
        </p>
      )}
      {error ? (
        <div className="global-pdf-message" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Try again
          </button>
        </div>
      ) : !url ? (
        <PdfLoading />
      ) : (
        <Document
          file={url}
          className={`global-pdf-layout ${sidebar ? "" : "without-sidebar"}`}
          loading={<PdfLoading text="Loading PDF…" />}
          onLoadSuccess={async (document) => {
            const first = await document.getPage(1);
            const viewport = first.getViewport({ scale: 1 });
            setRatio(viewport.height / viewport.width);
            setPages(document.numPages);
          }}
          onLoadError={() => setError("Could not load the PDF preview.")}
        >
          {sidebar && (
            <aside
              className="global-pdf-sidebar"
              aria-label="PDF page previews"
            >
              <p>
                Pages <span>{pages}</span>
              </p>
              {Array.from({ length: pages }, (_, index) => (
                <Thumbnail
                  key={index}
                  number={index + 1}
                  selected={page === index + 1}
                  onSelect={() => selectPage(index + 1)}
                />
              ))}
            </aside>
          )}
          <div className="global-pdf-content" ref={content}>
            {Array.from({ length: pages }, (_, index) => {
              const number = index + 1;
              return (
                <PreviewPage
                  key={`${url}-${number}`}
                  number={number}
                  width={Math.round(width * zoom)}
                  contentRef={content}
                  initialRatio={ratio}
                  marks={(histories[number] || emptyHistory()).present}
                  tool={tool}
                  color={color}
                  thickness={thickness}
                  onCommit={(marks) =>
                    updateHistory((value) => commitMarks(value, marks), number)
                  }
                />
              );
            })}
          </div>
        </Document>
      )}
      {printRequest > 0 && printHtml && (
        <iframe
          key={printRequest}
          title="Print report"
          srcDoc={printHtml}
          className="global-pdf-print-frame"
          onLoad={(event) => {
            event.currentTarget.contentWindow.focus();
            event.currentTarget.contentWindow.print();
          }}
        />
      )}
    </section>
  );
};
export default GlobalPdfViewer;
