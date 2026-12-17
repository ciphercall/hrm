import React from "react";
import useDarkMode from "@/hooks/useDarkMode";
import { Link } from "react-router-dom";
import useWidth from "@/hooks/useWidth";

import MainLogo from "@/assets/images/logo/logo.svg";
import LogoWhite from "@/assets/images/logo/logo-white.svg";
import MobileLogo from "@/assets/images/logo/logo-c.svg";
import MobileLogoWhite from "@/assets/images/logo/logo-c-white.svg";
const Logo = () => {
  const [isDark] = useDarkMode();
  const { width, breakpoints } = useWidth();

  return (
    <div className="shrink-0">
      <Link
        to="/dashboard"
        className={
          width < breakpoints.xl
            ? "inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-white/60 shadow-sm dark:border-white/10"
            : "inline-flex"
        }
      >
        {width >= breakpoints.xl ? (
          <img src={isDark ? LogoWhite : MainLogo} alt="" />
        ) : (
          <img
            src={isDark ? MobileLogoWhite : MobileLogo}
            alt="HRM ERP"
            className="h-full w-full object-cover"
          />
        )}
      </Link>
    </div>
  );
};

export default Logo;
