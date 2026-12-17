import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import useDarkMode from "@/hooks/useDarkMode";
import useSidebar from "@/hooks/useSidebar";
import useSemiDark from "@/hooks/useSemiDark";
import useSkin from "@/hooks/useSkin";

// import images
import MobileLogo from "@/assets/images/logo/logo-c.svg";
import MobileLogoWhite from "@/assets/images/logo/logo-c-white.svg";

const SidebarLogo = ({ menuHover }) => {
  const [isDark] = useDarkMode();
  const [collapsed, setMenuCollapsed] = useSidebar();
  // semi dark
  const [isSemiDark] = useSemiDark();
  // skin
  const [skin] = useSkin();
  return (
    <div
      className={` logo-segment app-gradient-header flex h-[84px] min-h-[84px] justify-between items-center z-[9] py-0 px-4 
      ${menuHover ? "logo-hovered" : ""}
      ${
        skin === "bordered"
          ? " border-b border-r-0 border-slate-200 dark:border-slate-700"
          : " border-none"
      }
      
      `}
    >
      <Link to="/dashboard">
        <div className="flex items-center space-x-4">
          <div className="logo-icon flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-white via-white/95 to-teal-100/90 p-0.5 shadow-md shadow-slate-950/15 dark:from-slate-100 dark:via-white dark:to-teal-100">
            {!isDark && !isSemiDark ? (
              <img
                src={MobileLogo}
                alt="HRM ERP"
                className="h-full w-full rounded-lg object-contain"
              />
            ) : (
              <img
                src={MobileLogoWhite}
                alt="HRM ERP"
                className="h-full w-full rounded-lg object-contain"
              />
            )}
          </div>

          {(!collapsed || menuHover) && (
            <div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                HRM ERP
              </h1>
            </div>
          )}
        </div>
      </Link>

      {(!collapsed || menuHover) && (
        <button
          type="button"
          onClick={() => setMenuCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/20 bg-slate-950/10 text-slate-700 shadow-sm transition-all duration-200 hover:scale-105 hover:border-teal-300/60 hover:bg-teal-400/15 hover:text-teal-700 active:scale-95 dark:text-slate-200 dark:hover:text-teal-200 motion-reduce:transform-none motion-reduce:transition-none"
        >
          <Icon
            icon="heroicons-outline:chevron-double-left"
            className={`text-lg transition-transform duration-300 ${collapsed ? "rotate-180" : "rotate-0"}`}
          />
        </button>
      )}
    </div>
  );
};

export default SidebarLogo;
