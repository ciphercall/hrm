import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Collapse } from "react-collapse";
import Icon from "@/components/ui/Icon";
import { toggleActiveChat } from "@/pages/app/chat/store";
import { useDispatch, useSelector } from "react-redux";
import useMobileMenu from "@/hooks/useMobileMenu";
import Submenu from "./Submenu";
import AuthorizationService from "@/services/AuthorizationService";
import { isMenuRouteActive } from "./routeMatch";

const Navmenu = ({ menus }) => {
  const [activeSubmenu, setActiveSubmenu] = useState(null);

  const user = useSelector((state) => state.auth.user);
  const svc = useMemo(() => new AuthorizationService(user || null), [user]);

  const toggleSubmenu = (i) => {
    if (activeSubmenu === i) {
      setActiveSubmenu(null);
    } else {
      setActiveSubmenu(i);
    }
  };

  const location = useLocation();
  const locationName = location.pathname.replace("/", "");
  const [mobileMenu, setMobileMenu] = useMobileMenu();
  const [activeMultiMenu, setMultiMenu] = useState(null);
  const dispatch = useDispatch();

  const toggleMultiMenu = (j) => {
    if (activeMultiMenu === j) {
      setMultiMenu(null);
    } else {
      setMultiMenu(j);
    }
  };

  const isLocationMatch = (targetLocation) => {
    return isMenuRouteActive(location.pathname, { childlink: targetLocation });
  };

  const isChildLocationMatch = (childItem) =>
    isMenuRouteActive(location.pathname, childItem);

  const hasActiveChild = (item) =>
    item.child?.some(
      (childItem) =>
        isChildLocationMatch(childItem) ||
        childItem.multi_menu?.some((nestedItem) =>
          isLocationMatch(nestedItem.multiLink)
        )
    ) ?? false;

  useEffect(() => {
    let submenuIndex = null;
    let multiMenuIndex = null;
    menus.forEach((item, i) => {
      if (isLocationMatch(item.link)) {
        submenuIndex = i;
      }

      if (item.child) {
        item.child.forEach((childItem, j) => {
          if (isChildLocationMatch(childItem)) {
            submenuIndex = i;
          }

          if (childItem.multi_menu) {
            childItem.multi_menu.forEach((nestedItem) => {
              if (isLocationMatch(nestedItem.multiLink)) {
                submenuIndex = i;
                multiMenuIndex = j;
              }
            });
          }
        });
      }
    });
    document.title = `HRM ERP | ${locationName}`;

    setActiveSubmenu(submenuIndex);
    setMultiMenu(multiMenuIndex);
    dispatch(toggleActiveChat(false));
    if (mobileMenu) {
      setMobileMenu(false);
    }
  }, [location]);

  return (
    <>
      <ul>
        {menus
          ?.map((item) => ({ ...item, isHide: svc.hide(item?.hideFor) }))
          ?.filter((item) => !item?.isHide)
          ?.map((item, i) => (
            <li
              key={i}
              className={` single-sidebar-menu 
              ${item.child ? "item-has-children" : ""}
              ${activeSubmenu === i ? "open" : ""}
              ${hasActiveChild(item) ? "has-active-child" : ""}
              ${locationName === item.link ? "menu-item-active" : ""}`}
            >
              {/* single menu with no childred*/}
              {!item.child && !item.isHeadr && (
                <NavLink className="menu-link" to={item.link}>
                  <span className="menu-icon flex-grow-0">
                    <Icon icon={item.icon} />
                  </span>
                  <div className="text-box flex-grow">{item.title}</div>
                  {item.badge && (
                    <span className="menu-badge">{item.badge}</span>
                  )}
                </NavLink>
              )}
              {/* only for menulabel */}
              {item.isHeadr && !item.child && (
                <div className="menulabel">{item.title}</div>
              )}
              {/*    !!sub menu parent   */}
              {item.child && (
                <div
                  className={`menu-link ${
                    activeSubmenu === i
                      ? "parent_active not-collapsed"
                      : "collapsed"
                  }`}
                  onClick={() => toggleSubmenu(i)}
                >
                  <div className="flex-1 flex items-start">
                    <span className="menu-icon">
                      <Icon icon={item.icon} />
                    </span>
                    <div className="text-box">{item.title}</div>
                  </div>
                  <div className="flex-0">
                    <div
                      className={`menu-arrow transform transition-all duration-300 ${
                        activeSubmenu === i ? " rotate-90" : ""
                      }`}
                    >
                      <Icon icon="heroicons-outline:chevron-right" />
                    </div>
                  </div>
                </div>
              )}

              <Submenu
                activeSubmenu={activeSubmenu}
                item={item}
                i={i}
                toggleMultiMenu={toggleMultiMenu}
                activeMultiMenu={activeMultiMenu}
              />
            </li>
          ))}
      </ul>
    </>
  );
};

export default Navmenu;
