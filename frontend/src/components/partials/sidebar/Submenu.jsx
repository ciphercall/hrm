import React, { useMemo } from "react";
import { useSelector } from "react-redux";
import { Collapse } from "react-collapse";
import { NavLink, useLocation } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Multilevel from "./Multi";
import AuthorizationService from "@/services/AuthorizationService";
import { isMenuRouteActive } from "./routeMatch";

const Submenu = ({
  activeSubmenu,
  item,
  i,
  toggleMultiMenu,
  activeMultiMenu,
}) => {
  const user = useSelector((state) => state.auth.user);
  const svc = useMemo(() => new AuthorizationService(user || null), [user]);
  const { pathname } = useLocation();

  return (
    <Collapse isOpened={activeSubmenu === i}>
      <ul className="sub-menu  space-y-4  ">
        {item.child
          ?.map((item) => ({ ...item, canShow: svc.canShow(item?.permission) }))
          ?.filter((item) => item?.canShow)
          ?.map((subItem, j) => (
            <li key={j} className="block pl-4 pr-1 first:pt-4  last:pb-4">
              {subItem?.multi_menu ? (
                <div>
                  <div
                    onClick={() => toggleMultiMenu(j)}
                    className={`${
                      activeMultiMenu
                        ? " text-black dark:text-white font-medium"
                        : "text-slate-600 dark:text-slate-300"
                    } text-sm flex space-x-3 items-center transition-all duration-150 cursor-pointer rtl:space-x-reverse`}
                  >
                    <span
                      className={`${
                        activeMultiMenu === j
                          ? " bg-slate-900 dark:bg-slate-300 ring-4 ring-opacity-[15%] ring-black-500 dark:ring-slate-300 dark:ring-opacity-20"
                          : ""
                      } h-2 w-2 rounded-full border border-slate-600 dark:border-white inline-block flex-none `}
                    ></span>
                    <span className="flex-1">{subItem.childtitle}</span>
                    <span className="flex-none">
                      <span
                        className={`menu-arrow transform transition-all duration-300 ${
                          activeMultiMenu === j ? " rotate-90" : ""
                        }`}
                      >
                        <Icon icon="ph:caret-right" />
                      </span>
                    </span>
                  </div>
                  <Multilevel
                    activeMultiMenu={activeMultiMenu}
                    j={j}
                    subItem={subItem}
                  />
                </div>
              ) : (
                <NavLink to={subItem.childlink}>
                  {({ isActive }) => {
                    const active =
                      isActive || isMenuRouteActive(pathname, subItem);
                    return (
                      <span
                        className={`${
                          active
                            ? " text-teal-800 dark:text-teal-100 font-semibold rounded-md bg-teal-600/10 dark:bg-teal-300/10 ring-1 ring-inset ring-teal-700/20 dark:ring-teal-200/20 px-2 py-1 -ml-2"
                            : "text-slate-600 dark:text-slate-300"
                        } text-sm flex space-x-3 items-center transition-all duration-150 rtl:space-x-reverse`}
                      >
                        {subItem?.childicon ? (
                          <span className="menu-icon">
                            <Icon icon={subItem.childicon} />
                          </span>
                        ) : (
                          <span
                            className={`${
                              active
                                ? " bg-slate-900 dark:bg-slate-300 ring-4 ring-opacity-[15%] ring-black-500 dark:ring-slate-300 dark:ring-opacity-20"
                                : ""
                            } h-2 w-2 rounded-full border border-slate-600 dark:border-white inline-block flex-none`}
                          ></span>
                        )}
                        <span className="flex-1">{subItem.childtitle}</span>
                      </span>
                    );
                  }}
                </NavLink>
              )}
            </li>
          ))}
      </ul>
    </Collapse>
  );
};

export default Submenu;
