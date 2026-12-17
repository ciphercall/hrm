import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Menu } from "@headlessui/react";
import { Link } from "react-router-dom";
import Icon from "./Icon";

function FloatingItems({ trigger, items }) {
  const panel = useRef(null);
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    visibility: "hidden",
  });
  useLayoutEffect(() => {
    const place = () => {
      if (!trigger.current || !panel.current) return;
      const rect = trigger.current.getBoundingClientRect();
      const { width, height } = panel.current.getBoundingClientRect();
      const top =
        rect.bottom + height + 8 > window.innerHeight
          ? Math.max(8, rect.top - height - 6)
          : rect.bottom + 6;
      setPosition({
        top,
        left: Math.max(
          8,
          Math.min(rect.right - width, window.innerWidth - width - 8)
        ),
        visibility: "visible",
      });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [trigger]);
  return createPortal(
    <Menu.Items
      ref={panel}
      style={position}
      className="fixed z-[10000] w-[180px] rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl focus:outline-none dark:border-slate-600 dark:bg-slate-800"
    >
      {items.map((item) => (
        <Menu.Item key={item.label}>
          {({ active }) => {
            const className = `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${item.danger ? "text-red-600 dark:text-red-400" : "text-slate-700 dark:text-slate-200"} ${active ? "bg-slate-100 dark:bg-slate-700" : ""}`;
            const content = (
              <>
                <Icon icon={item.icon} className="text-lg" />
                <span>{item.label}</span>
              </>
            );
            return item.to ? (
              <Link to={item.to} className={className}>
                {content}
              </Link>
            ) : (
              <button
                type="button"
                onClick={item.onClick}
                className={className}
              >
                {content}
              </button>
            );
          }}
        </Menu.Item>
      ))}
    </Menu.Items>,
    document.body
  );
}

export default function TableActionMenu({ label, items = [] }) {
  const trigger = useRef(null);
  if (!items.length) return null;
  return (
    <Menu as="div">
      {({ open }) => (
        <>
          <Menu.Button
            ref={trigger}
            aria-label={label}
            className="inline-flex h-8 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-600 dark:bg-slate-800"
          >
            <Icon icon="heroicons:ellipsis-horizontal" />
          </Menu.Button>
          {open && <FloatingItems trigger={trigger} items={items} />}
        </>
      )}
    </Menu>
  );
}
