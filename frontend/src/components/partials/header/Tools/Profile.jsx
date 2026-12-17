import React, { useState } from "react";
import Dropdown from "@/components/ui/Dropdown";
import Icon from "@/components/ui/Icon";
import { Menu, Transition } from "@headlessui/react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logOut } from "@/store/api/auth/authSlice";

import defaultAvatar from "@/components/ui/defaultAvatar";
import DashboardService from "@/services/DashboardService";
import AuthService from "@/services/AuthService";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

async function clearCache(setIsCacheClearing) {
  setIsCacheClearing(true);
  try {
    await new DashboardService().cacheClear();
    DashboardService.clearClientCache();

    let latestBuildId = null;
    try {
      const response = await fetch(`/app-version.json?check=${Date.now()}`, {
        cache: "no-store",
      });
      if (response.ok) {
        const version = await response.json();
        latestBuildId = version?.buildId || null;
      }
    } catch {
      // A version check failure should not prevent the cache refresh.
    }

    if (latestBuildId && latestBuildId !== __APP_BUILD_ID__) {
      const result = await Swal.fire({
        title: "Update available",
        text: "A newer app version is available. Reload now to use it?",
        icon: "info",
        showCancelButton: true,
        confirmButtonText: "Reload now",
        cancelButtonText: "Later",
        reverseButtons: true,
      });

      if (!result.isConfirmed) {
        toast.info("Cache cleared. Reload the page later to apply the update.");
        return;
      }
    }

    toast.success("Cache cleared. Reloading the page...");
    window.setTimeout(() => window.location.reload(), 700);
  } catch (err) {
    console.log(err);
    toast.error("Something went wrong!");
  } finally {
    setIsCacheClearing(false);
  }
}

const profileLabel = () => {
  const { user } = useSelector((state) => state.auth);
  const roleLabel =
    (Array.isArray(user?.roles2)
      ? user.roles2
          .map((r) => r?.roleName)
          .filter(Boolean)
          .join(", ")
      : "") ||
    user?.designation ||
    "";

  return (
    <div className="flex items-center">
      <div className="flex-1 ltr:mr-[10px] rtl:ml-[10px]">
        <div className="lg:h-8 lg:w-8 h-7 w-7 rounded-full">
          <img
            src={
              user?.image ||
              user?.photo ||
              defaultAvatar(user?.gender || user?.employee?.gender)
            }
            alt={user?.name || "Account avatar"}
            onError={(event) => {
              event.currentTarget.src = defaultAvatar(
                user?.gender || user?.employee?.gender
              );
            }}
            className="block w-full h-full object-cover rounded-full"
          />
        </div>
      </div>
      <div className="flex-none text-slate-600 dark:text-white text-sm font-normal items-center lg:flex hidden overflow-hidden text-ellipsis whitespace-nowrap">
        <div className="max-w-[140px] overflow-hidden">
          <span className="overflow-hidden text-ellipsis whitespace-nowrap block leading-tight">
            {user?.name || "No user found"}
          </span>
          {roleLabel ? (
            <span className="overflow-hidden text-ellipsis whitespace-nowrap block text-xs font-light text-slate-400 dark:text-slate-400 leading-tight">
              {roleLabel}
            </span>
          ) : null}
        </div>
        <span className="text-base inline-block ltr:ml-[10px] rtl:mr-[10px]">
          <Icon icon="heroicons-outline:chevron-down"></Icon>
        </span>
      </div>
    </div>
  );
};

const Profile = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isCacheClearing, setIsCacheClearing] = useState(false);

  const handleLogout = () => {
    // Clear user data from local storage
    localStorage.removeItem("user");
    dispatch(logOut());
  };

  const ProfileMenu = [
    {
      label: "Profile",
      icon: "heroicons-outline:user",

      action: () => {
        navigate("/profile");
      },
    },
    {
      label: "Chat",
      icon: "heroicons-outline:chat",
      action: () => {
        navigate("/chat");
      },
    },
    {
      label: "Email",
      icon: "heroicons-outline:mail",
      action: () => {
        navigate("/email");
      },
    },
    {
      label: "Todo",
      icon: "heroicons-outline:clipboard-check",
      action: () => {
        navigate("/todo");
      },
    },
    // {
    //   label: 'Settings',
    //   icon: 'heroicons-outline:cog',
    //   action: () => {
    //     navigate('/settings');
    //   }
    // },
    // {
    //   label: 'Price',
    //   icon: 'heroicons-outline:credit-card',
    //   action: () => {
    //     navigate('/pricing');
    //   }
    // },
    // {
    //   label: 'Faq',
    //   icon: 'heroicons-outline:information-circle',
    //   action: () => {
    //     navigate('/faq');
    //   }
    // },
    {
      label: isCacheClearing ? "Clearing cache..." : "Cache Clear",
      icon: "heroicons-outline:trash",
      disabled: isCacheClearing,
      action: () =>
        isCacheClearing ? undefined : clearCache(setIsCacheClearing),
    },

    {
      label: "Logout",
      icon: "heroicons-outline:login",
      action: () => {
        dispatch(handleLogout);
      },
    },
  ];

  return (
    <Dropdown
      label={profileLabel()}
      classMenuItems="w-[220px] top-[58px] !rounded-2xl !border-emerald-100/80 !bg-white/95 p-2 shadow-[0_18px_50px_rgba(15,118,110,0.16)] backdrop-blur-xl dark:!border-slate-700/80 dark:!bg-slate-800/95 dark:shadow-[0_18px_50px_rgba(0,0,0,0.35)]"
    >
      {ProfileMenu.map((item, index) => (
        <Menu.Item key={index}>
          {({ active }) => (
            <div
              onClick={() => item.action()}
              aria-disabled={item.disabled || undefined}
              className={`group mb-0.5 block cursor-pointer rounded-xl transition-all duration-200 last:mb-0 ${
                item.disabled
                  ? "cursor-wait opacity-60"
                  : item.label === "Logout"
                    ? active
                      ? "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"
                      : "text-rose-500 dark:text-rose-400"
                    : active
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                      : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <div className="px-2.5 py-2">
                <div className="flex items-center gap-3">
                  <span
                    className={`grid h-9 w-9 flex-none place-items-center rounded-lg text-lg transition-all duration-200 ${
                      item.label === "Logout"
                        ? "bg-rose-50 text-rose-500 group-hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-400"
                        : "bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 dark:bg-emerald-400/10 dark:text-emerald-400"
                    }`}
                  >
                    <Icon icon={item.icon} />
                  </span>
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
              </div>
            </div>
          )}
        </Menu.Item>
      ))}
    </Dropdown>
  );
};

export default Profile;
