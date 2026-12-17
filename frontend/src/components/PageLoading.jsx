import React from "react";
import useDarkMode from "@/hooks/useDarkMode";
import Logo from "@/assets/images/logo/logo-c.svg";
import "./PageLoading.css";

export default function PageLoading({ fullscreen = false }) {
  const [isDark] = useDarkMode();
  if (fullscreen) {
    return (
      <section
        className={`page-loading page-loading-fullscreen main-workspace chick-loading ${isDark ? "page-loading-dark" : ""}`}
        aria-busy="true"
        aria-label="Loading workspace"
      >
        <div className="chick-loading-card">
          <img
            className="chick-loading-logo"
            src={Logo}
            alt="HRM ERP"
            width="88"
            height="44"
          />
          <div className="chick-loading-scene" aria-hidden="true">
            <div className="chick-loading-halo" />
            <div className="chick-loading-speed">
              <i />
              <i />
              <i />
            </div>
            <div className="chick-loading-shadow" />
            <svg
              className="chick-loading-runner"
              viewBox="0 0 180 160"
              fill="none"
            >
              <g
                className="chick-loading-leg chick-loading-leg-back"
                stroke="#e99628"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M94 112v22l16 8m-16-8-10 9" />
              </g>
              <g
                className="chick-loading-leg chick-loading-leg-front"
                stroke="#f5a52d"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M79 113v21l17 9m-17-9-10 8" />
              </g>
              <g className="chick-loading-body">
                <path d="M48 86Q20 65 32 57Q44 60 59 73" fill="#efb52f" />
                <ellipse cx="84" cy="90" rx="43" ry="34" fill="#f7c948" />
                <ellipse cx="92" cy="98" rx="28" ry="23" fill="#ffdf70" />
                <path
                  d="M111 39q-15-22-21-10l10 15q-24-14-22-1l23 9"
                  fill="#ffd962"
                />
                <circle cx="113" cy="63" r="31" fill="#ffda59" />
                <path d="m140 64 20 9-20 8" fill="#f39a31" />
                <circle cx="124" cy="59" r="5.5" fill="#293344" />
                <circle cx="125.5" cy="57.5" r="1.8" fill="white" />
                <ellipse
                  cx="127"
                  cy="76"
                  rx="7"
                  ry="4"
                  fill="#f5a17b"
                  opacity=".65"
                />
                <path
                  className="chick-loading-wing"
                  d="M65 86q-4 29 22 22 12-5 12-16-14 9-24-2"
                  fill="#eeb334"
                />
              </g>
            </svg>
            <div className="chick-loading-track" />
          </div>
          <h2>Getting things ready…</h2>
          <p role="status">Your workspace is on its way.</p>
          <span
            className="page-loading-dots chick-loading-progress"
            aria-hidden="true"
          >
            <i />
            <i />
            <i />
          </span>
        </div>
      </section>
    );
  }
  return (
    <section
      className={`page-loading ${fullscreen ? "page-loading-fullscreen" : ""} ${isDark ? "page-loading-dark" : ""}`}
      aria-busy="true"
      aria-label="Loading workspace"
    >
      <div className="page-loading-content">
        <header className="page-loading-brand">
          <img src={Logo} alt="HRM ERP" width="88" height="44" />
          <div>
            <h2>Preparing your workspace</h2>
            <p role="status">Loading your page…</p>
          </div>
          <span className="page-loading-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </header>
        <div className="page-loading-preview" aria-hidden="true">
          <div className="page-loading-title">
            <span className="page-loading-bar" />
            <span className="page-loading-bar" />
          </div>
          <div className="page-loading-panel">
            <div className="page-loading-panel-heading">
              <span className="page-loading-bar" />
            </div>
            <div className="page-loading-fields">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index}>
                  <span className="page-loading-bar page-loading-label" />
                  <span className="page-loading-bar page-loading-input" />
                </div>
              ))}
            </div>
          </div>
          <div className="page-loading-panel">
            <div className="page-loading-panel-heading">
              <span className="page-loading-bar" />
            </div>
            <div className="page-loading-columns">
              {Array.from({ length: 5 }, (_, index) => (
                <span key={index} className="page-loading-bar" />
              ))}
            </div>
            {Array.from({ length: 4 }, (_, index) => (
              <div className="page-loading-row" key={index}>
                {Array.from({ length: 5 }, (_, cell) => (
                  <div key={cell}>
                    <span className="page-loading-bar" />
                    <span className="page-loading-bar page-loading-secondary" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
