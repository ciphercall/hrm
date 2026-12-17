import { Dialog, Transition } from "@headlessui/react";
import React, { Fragment, useState } from "react";
import Icon from "@/components/ui/Icon";

import { useEffect } from "react";
import Button from "./Button";
import Tooltip from "./Tooltip";

const StatusUpdateModal = ({
  open,
  setOpen,
  status,
  loading,
  onConfirm,
  noFade,
  disableBackdrop,
  className = "max-w-xl",
  children,
  footerContent,
  centered,
  scrollContent,
  themeClass = "bg-warning-600",
  title = "Basic Modal",
  uncontrol,
  label = "Basic Modal",
  labelClass = "btn-warning",
  ref,
  hideTrigger = false,
}) => {
  const [showModal, setShowModal] = useState(false);

  const closeModal = () => {
    setShowModal(false);
  };

  const openModal = () => {
    setShowModal(!showModal);
  };

  const returnNull = () => {
    return null;
  };

  const handleSubmit = async () => {
    try {
      await onConfirm();
    } catch (err) {
      console.log(err);
    }
  };

  function getBtnColor(status) {
    const yellow = ["pending", "inactive"];
    const info = ["hired", "authorized", "ongoing"];
    const red = ["declined", "closed", "canceled", "rejected", "terminated"];
    const success = ["active", "approved", "open", "selected", "published"];
    const secondary = ["waiting"];

    const isSuccess = success.includes(status?.toLowerCase());
    if (isSuccess) return "btn-success";

    const isDanger = red.includes(status?.toLowerCase());
    if (isDanger) return "btn-danger";

    const isInfo = info.includes(status?.toLowerCase());
    if (isInfo) return "btn-info";

    const isSecondary = secondary.includes(status?.toLowerCase());
    if (isSecondary) return "btn-secondary";

    const isWarning = yellow.includes(status?.toLowerCase());
    if (isWarning) return "btn-warning";

    // return 'btn-warning';
  }

  return (
    <>
      {uncontrol ? (
        <>
          <button
            type="button"
            onClick={openModal}
            className={`btn ${getBtnColor(status) || labelClass}`}
          >
            {label}
          </button>
          <Transition appear show={showModal} as={Fragment}>
            <Dialog
              as="div"
              className="relative z-[99999]"
              onClose={!disableBackdrop ? closeModal : returnNull}
            >
              {!disableBackdrop && (
                <Transition.Child
                  as={Fragment}
                  enter={noFade ? "" : "duration-300 ease-out"}
                  enterFrom={noFade ? "" : "opacity-0"}
                  enterTo={noFade ? "" : "opacity-100"}
                  leave={noFade ? "" : "duration-200 ease-in"}
                  leaveFrom={noFade ? "" : "opacity-100"}
                  leaveTo={noFade ? "" : "opacity-0"}
                >
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-filter backdrop-blur-sm" />
                </Transition.Child>
              )}

              <div className="fixed inset-0 overflow-y-auto">
                <div
                  className={`flex min-h-full justify-center text-center p-6 ${
                    centered ? "items-center" : "items-start "
                  }`}
                >
                  <Transition.Child
                    as={Fragment}
                    enter={noFade ? "" : "duration-300  ease-out"}
                    enterFrom={noFade ? "" : "opacity-0 scale-95"}
                    enterTo={noFade ? "" : "opacity-100 scale-100"}
                    leave={noFade ? "" : "duration-200 ease-in"}
                    leaveFrom={noFade ? "" : "opacity-100 scale-100"}
                    leaveTo={noFade ? "" : "opacity-0 scale-95"}
                  >
                    <Dialog.Panel
                      className={`w-full transform overflow-hidden rounded-md
                 bg-white dark:bg-slate-800 text-left align-middle shadow-xl transition-alll ${className}`}
                    >
                      <div
                        className={`relative overflow-hidden py-4 px-5 text-white flex justify-between  ${themeClass}`}
                      >
                        <h2 className="capitalize leading-6 tracking-wider font-medium text-base text-white">
                          {title}
                        </h2>
                        <button onClick={closeModal} className="text-[22px]">
                          <Icon icon="heroicons-outline:x" />
                        </button>
                      </div>
                      <div
                        className={`px-6 py-8 ${
                          scrollContent ? "overflow-y-auto max-h-[400px]" : ""
                        }`}
                      >
                        {children}
                      </div>
                      {footerContent && (
                        <div className="px-4 py-3 flex justify-end space-x-3 border-t border-slate-100 dark:border-slate-700">
                          {footerContent}
                        </div>
                      )}
                    </Dialog.Panel>
                  </Transition.Child>
                </div>
              </div>
            </Dialog>
          </Transition>
        </>
      ) : (
        <>
          {!hideTrigger && (
            <Tooltip
              content="Click to Change"
              placement="top"
              arrow
              animation="shift-away"
              theme="warning"
            >
              <Button
                type="button"
                onClick={() => setOpen(true)}
                className={`btn-sm ${
                  getBtnColor(status) || labelClass
                } rounded-xl`}
              >
                {label}
              </Button>
            </Tooltip>
          )}
          <Transition appear show={open} as={Fragment}>
            <Dialog
              as="div"
              className="relative z-[99999]"
              onClose={() => setOpen(false)}
            >
              <Transition.Child
                as={Fragment}
                enter={noFade ? "" : "duration-300 ease-out"}
                enterFrom={noFade ? "" : "opacity-0"}
                enterTo={noFade ? "" : "opacity-100"}
                leave={noFade ? "" : "duration-200 ease-in"}
                leaveFrom={noFade ? "" : "opacity-100"}
                leaveTo={noFade ? "" : "opacity-0"}
              >
                {!disableBackdrop && (
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-filter backdrop-blur-sm" />
                )}
              </Transition.Child>

              <div className="fixed inset-0 overflow-y-auto">
                <div
                  className={`flex min-h-full justify-center text-center p-6 ${
                    centered ? "items-center" : "items-start "
                  }`}
                >
                  <Transition.Child
                    as={Fragment}
                    enter={noFade ? "" : "duration-300  ease-out"}
                    enterFrom={noFade ? "" : "opacity-0 scale-95"}
                    enterTo={noFade ? "" : "opacity-100 scale-100"}
                    leave={noFade ? "" : "duration-200 ease-in"}
                    leaveFrom={noFade ? "" : "opacity-100 scale-100"}
                    leaveTo={noFade ? "" : "opacity-0 scale-95"}
                  >
                    <Dialog.Panel
                      className={`w-full transform overflow-hidden rounded-md
                 bg-white dark:bg-slate-800 text-left align-middle shadow-xl transition-alll ${className}`}
                    >
                      <div
                        className={`relative overflow-hidden py-4 px-5 text-white flex justify-between  ${themeClass}`}
                      >
                        <h2 className="capitalize leading-6 tracking-wider font-medium text-base text-white">
                          {title}
                        </h2>
                        <button
                          onClick={() => setOpen(false)}
                          className="text-[22px]"
                        >
                          <Icon icon="heroicons-outline:x" />
                        </button>
                      </div>
                      <div
                        className={`px-6 py-8 ${
                          scrollContent ? "overflow-y-auto max-h-[400px]" : ""
                        }`}
                      >
                        {children}

                        <div className="flex justify-center">
                          <div className="grid grid-cols-2 gap-4 my-2 w-2/3">
                            <Button
                              type="button"
                              text="Update"
                              className="btn-primary btn-sm rounded-xl"
                              onClick={() => handleSubmit()}
                              isLoading={loading}
                            />
                            <Button
                              type="button"
                              text="Cancel"
                              className="btn-danger btn-sm rounded-xl"
                              onClick={() => setOpen(false)}
                            />
                          </div>
                        </div>
                      </div>
                      {footerContent && (
                        <div className="px-4 py-3 flex justify-end space-x-3 border-t border-slate-100 dark:border-slate-700">
                          {footerContent}
                        </div>
                      )}
                    </Dialog.Panel>
                  </Transition.Child>
                </div>
              </div>
            </Dialog>
          </Transition>
        </>
      )}
    </>
  );
};

export default StatusUpdateModal;
