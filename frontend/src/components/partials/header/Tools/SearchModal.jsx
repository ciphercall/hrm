import { Dialog, Transition, Combobox } from "@headlessui/react";
import { Fragment, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Icon from "@/components/ui/Icon";
import { menuItems } from "@/constant/data";
import AuthorizationService from "@/services/AuthorizationService";

const buildSearchList = (user) => {
  const authorization = new AuthorizationService(user || null);

  return menuItems.flatMap((menu) => {
    if (menu.isHeadr || authorization.hide(menu?.hideFor)) return [];
    if (!menu.child?.length) {
      return menu.link
        ? [{ id: menu.link, name: menu.title, path: menu.link }]
        : [];
    }

    return menu.child.flatMap((child) => {
      if (!authorization.canShow(child?.permission)) return [];
      if (child.multi_menu?.length) {
        return child.multi_menu
          .filter((nested) => nested && !authorization.hide(nested?.hideFor))
          .map((nested) => ({
            id: nested.childlink || nested.link,
            name: nested.childtitle || nested.title,
            group: `${menu.title} / ${child.childtitle}`,
            path: nested.childlink || nested.link,
          }))
          .filter((item) => item.id);
      }

      return child.childlink
        ? [
            {
              id: child.childlink,
              name: child.childtitle,
              group: menu.title,
              path: child.childlink,
            },
          ]
        : [];
    });
  });
};

const SearchModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const searchList = useMemo(() => buildSearchList(user), [user]);

  const closeModal = () => setIsOpen(false);
  const openModal = () => {
    setQuery("");
    setIsOpen(true);
  };

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen((current) => !current);
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const actionAliases = "create add new view details index list edit update";
  const filteredSearchList = normalizedQuery
    ? searchList.filter((item) => {
        const searchableText = `${item.name} ${
          item.group || ""
        } ${actionAliases}`.toLowerCase();
        return queryTokens.every((token) => searchableText.includes(token));
      })
    : searchList.slice(0, 8);

  const handleSelect = (item) => {
    if (!item?.path) return;
    closeModal();
    navigate(item.path);
  };

  return (
    <>
      <button
        type="button"
        className="flex h-11 w-[min(360px,100%)] min-w-0 items-center gap-2.5 whitespace-nowrap rounded-full border border-emerald-300 bg-white/70 px-3.5 text-sm text-slate-500 shadow-[inset_0_1px_7px_rgba(15,118,110,0.10)] backdrop-blur-md transition-all duration-200 hover:border-cyan-400 hover:bg-white hover:shadow-[inset_0_1px_9px_rgba(6,182,212,0.16)] dark:border-emerald-500/40 dark:bg-slate-800/70 dark:text-slate-300 dark:shadow-[inset_0_1px_8px_rgba(16,185,129,0.10)] dark:hover:border-cyan-400/60 dark:hover:bg-slate-800 dark:hover:shadow-[inset_0_1px_10px_rgba(6,182,212,0.14)] max-sm:h-10 max-sm:w-[clamp(118px,calc(100vw-270px),168px)] max-sm:justify-start max-sm:rounded-full max-sm:gap-1.5 max-sm:border-emerald-400/40 max-sm:bg-emerald-400/10 max-sm:px-2 max-sm:shadow-[0_2px_10px_rgba(20,184,166,0.08)] max-sm:hover:bg-emerald-400/15 max-sm:active:scale-[.98] 2xl:w-[420px]"
        onClick={openModal}
        aria-label="Search navigation"
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-400">
          <Icon icon="heroicons-outline:search" />
        </span>
        <span className="block min-w-0 flex-1 truncate text-left max-sm:hidden">
          Search navigation...
        </span>
        <span className="hidden min-w-0 flex-1 truncate text-left text-xs max-sm:block">
          Search...
        </span>
        <span className="shrink-0 rounded-md border border-emerald-100 bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-600 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-400 max-sm:hidden">
          Ctrl K
        </span>
      </button>

      <Transition show={isOpen} as={Fragment} afterLeave={() => setQuery("")}>
        <Dialog
          as="div"
          className="fixed inset-0 z-[9999] overflow-y-auto p-4 pt-20 md:pt-[20vh]"
          onClose={closeModal}
        >
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
          </Transition.Child>

          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0 scale-95"
            enterTo="opacity-100 scale-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-95"
          >
            <Dialog.Panel className="relative mx-auto max-w-2xl overflow-hidden rounded-2xl border border-emerald-100/80 bg-white/95 shadow-[0_24px_70px_rgba(15,118,110,0.20)] backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-800/95 dark:shadow-[0_24px_70px_rgba(0,0,0,0.45)]">
              <Combobox onChange={handleSelect}>
                <div className="flex items-center border-b border-emerald-100/80 bg-gradient-to-r from-emerald-50/70 to-cyan-50/40 px-4 dark:border-slate-700 dark:from-emerald-400/10 dark:to-cyan-400/5">
                  <Icon
                    icon="heroicons-outline:search"
                    className="text-xl text-emerald-600 dark:text-emerald-400"
                  />
                  <Combobox.Input
                    autoFocus
                    className="h-14 w-full flex-1 border-none bg-transparent px-3 text-base text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0 dark:text-slate-200"
                    placeholder="Search pages and navigation..."
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  <span className="rounded border border-slate-200 px-2 py-1 text-[10px] text-slate-400 dark:border-slate-600">
                    ESC
                  </span>
                </div>

                <Combobox.Options
                  static
                  className="max-h-80 space-y-1 overflow-y-auto p-2 text-sm"
                >
                  {filteredSearchList.length === 0 ? (
                    <div className="px-4 py-8 text-center text-slate-500 dark:text-slate-300">
                      No navigation found
                    </div>
                  ) : (
                    filteredSearchList.map((item) => (
                      <Combobox.Option key={item.id} value={item}>
                        {({ active }) => (
                          <div
                            className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-all ${
                              active
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                                : "text-slate-700 dark:text-slate-200"
                            }`}
                          >
                            <span
                              className={`grid h-9 w-9 flex-none place-items-center rounded-lg text-lg ${
                                active
                                  ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300"
                                  : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400"
                              }`}
                            >
                              <Icon icon="heroicons-outline:document-search" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium">
                                {item.name}
                              </span>
                              {item.group && (
                                <span
                                  className={`mt-0.5 block truncate text-xs ${
                                    active
                                      ? "text-emerald-500 dark:text-emerald-400"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {item.group}
                                </span>
                              )}
                            </span>
                            <Icon
                              icon="heroicons-outline:arrow-right"
                              className={`flex-none transition-transform ${
                                active
                                  ? "translate-x-0 text-emerald-500"
                                  : "-translate-x-1 text-slate-300"
                              }`}
                            />
                          </div>
                        )}
                      </Combobox.Option>
                    ))
                  )}
                </Combobox.Options>

                <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-700">
                  <span>↑↓ Navigate</span>
                  <span>Enter to open</span>
                </div>
              </Combobox>
            </Dialog.Panel>
          </Transition.Child>
        </Dialog>
      </Transition>
    </>
  );
};

export default SearchModal;
