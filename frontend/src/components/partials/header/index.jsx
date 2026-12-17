import React from "react";
import Icon from "@/components/ui/Icon";
import SwitchDark from "./Tools/SwitchDark";
import HorizentalMenu from "./Tools/HorizentalMenu";
import useWidth from "@/hooks/useWidth";
import useSidebar from "@/hooks/useSidebar";
import useNavbarType from "@/hooks/useNavbarType";
import useMenulayout from "@/hooks/useMenulayout";
import useSkin from "@/hooks/useSkin";
import Logo from "./Tools/Logo";
import SearchModal from "./Tools/SearchModal";
import Profile from "./Tools/Profile";
import Notification from "./Tools/Notification";
import Language from "./Tools/Language";
import useRtl from "@/hooks/useRtl";
import useMobileMenu from "@/hooks/useMobileMenu";
import LiveDateTime from "./Tools/LiveDateTime";

const Header = ({ className = "custom-class" }) => {
  const [collapsed, setMenuCollapsed] = useSidebar();
  const { width, breakpoints } = useWidth();
  const [navbarType] = useNavbarType();
  const navbarTypeClass = () => {
    switch (navbarType) {
      case "floating":
        return "floating  has-sticky-header";
      case "sticky":
        return "sticky top-0 z-[999]";
      case "static":
        return "static";
      case "hidden":
        return "hidden";
      default:
        return "sticky top-0";
    }
  };
  const [menuType] = useMenulayout();
  const [skin] = useSkin();
  const [isRtl] = useRtl();

  const [mobileMenu, setMobileMenu] = useMobileMenu();

  const handleOpenMobileMenu = () => {
    setMobileMenu(!mobileMenu);
  };

  const borderSwicthClass = () => {
    if (skin === "bordered" && navbarType !== "floating") {
      return "border-b border-slate-200 dark:border-slate-700";
    } else if (skin === "bordered" && navbarType === "floating") {
      return "border border-slate-200 dark:border-slate-700";
    } else {
      return "dark:border-b dark:border-slate-700 dark:border-opacity-60";
    }
  };
  return (
    <header className={className + " " + navbarTypeClass()}>
      <div
        className={` app-header app-gradient-header md:px-6 px-[15px]  dark:bg-slate-800 shadow-base dark:shadow-base3 bg-white
        ${borderSwicthClass()}
             ${
               menuType === "horizontal" && width > breakpoints.xl
                 ? "py-1"
                 : "md:py-5 py-3"
             }
        `}
      >
        <div
          className={`flex min-w-0 items-center justify-between h-full ${menuType === "horizontal" ? "" : ""}`}
        >
          {/* For Vertical  */}

          {menuType === "vertical" && (
            <div className="flex min-w-0 items-center md:space-x-4 space-x-2 rtl:space-x-reverse">
              {collapsed && width >= breakpoints.xl && (
                <button
                  className="text-xl text-slate-900 dark:text-white"
                  onClick={() => setMenuCollapsed(!collapsed)}
                >
                  {isRtl ? (
                    <Icon icon="akar-icons:arrow-left" />
                  ) : (
                    <Icon icon="akar-icons:arrow-right" />
                  )}
                </button>
              )}
              {width < breakpoints.xl && <Logo />}
              {/* open mobile menu handlaer*/}
              {width < breakpoints.xl && width >= breakpoints.md && (
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-slate-300/50 bg-white/35 text-slate-700 shadow-sm backdrop-blur transition-all duration-200 hover:border-teal-400/60 hover:bg-teal-400/10 hover:text-teal-700 active:scale-95 dark:border-slate-600/60 dark:bg-slate-800/50 dark:text-slate-100 dark:hover:text-teal-200"
                  onClick={handleOpenMobileMenu}
                >
                  <Icon
                    icon="heroicons-outline:menu-alt-3"
                    className="text-xl"
                  />
                </button>
              )}
              {width < breakpoints.md && <SearchModal />}
            </div>
          )}
          {menuType === "vertical" && width >= breakpoints.md && (
            <div className="flex min-w-0 flex-1 items-center justify-center px-4">
              <SearchModal />
            </div>
          )}
          {/* For Horizontal  */}
          {menuType === "horizontal" && (
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <Logo />
              {/* open mobile menu handlaer*/}
              {width <= breakpoints.xl && (
                <div
                  className="cursor-pointer text-slate-900 dark:text-white text-2xl"
                  onClick={handleOpenMobileMenu}
                >
                  <Icon icon="heroicons-outline:menu-alt-3" />
                </div>
              )}
            </div>
          )}
          {/*  Horizontal  Main Menu */}
          {menuType === "horizontal" && width >= breakpoints.xl ? (
            <HorizentalMenu />
          ) : null}
          {/* Nav Tools  */}
          <div className="nav-tools flex shrink-0 items-center lg:space-x-6 space-x-3 rtl:space-x-reverse">
            <LiveDateTime />
            <Language />
            <SwitchDark />
            {width >= breakpoints.md && <Notification />}
            {width >= breakpoints.md && <Profile />}
            {width <= breakpoints.md && (
              <button
                type="button"
                aria-label="Open navigation menu"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-slate-300/50 bg-white/35 text-slate-700 shadow-sm backdrop-blur transition-all duration-200 hover:border-teal-400/60 hover:bg-teal-400/10 hover:text-teal-700 active:scale-95 dark:border-slate-600/60 dark:bg-slate-800/50 dark:text-slate-100 dark:hover:text-teal-200"
                onClick={handleOpenMobileMenu}
              >
                <Icon icon="heroicons-outline:menu-alt-3" className="text-xl" />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
