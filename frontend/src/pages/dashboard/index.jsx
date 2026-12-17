import DeferredWidget from "@/components/DeferredWidget";
import React, { lazy, Suspense, useState } from "react";
import { useSelector } from "react-redux";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";

import GroupChart22 from "@/components/partials/widget/chart/group-chart-22";

import HomeBredCurbs from "./HomeBredCurbs";
const TrackingParcel = lazy(
  () => import("../../components/partials/widget/activity")
);
const Customer = lazy(
  () => import("../../components/partials/widget/customer")
);
const CalendarView = lazy(
  () => import("@/components/partials/widget/CalendarView")
);

import SectorAttandanceSummary from "@/components/encaps/dashboard/SectorAttendanceSummary";
import NoticeView from "@/components/partials/widget/NoticeView";
import DashboardCharts from "./DashboardCharts";
import SectorOverview from "./SectorOverview";
import DashboardTabBar from "./DashboardTabBar";
import "./Dashboard.css";
const ZktecoDashboard = lazy(() => import("../zkteco/ZktecoDashboard"));
const ZktecoRegisterUser = lazy(() => import("../zkteco/ZktecoRegisterUser"));

const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const [activeTab, setActiveTab] = useState("web");
  const activeDashboard = activeTab === "web" ? "web" : "device";
  const deviceView = activeTab === "register" ? "register" : "dashboard";
  const activateTab = (tab) => {
    setActiveTab(tab);
  };

  return (
    <div className="hrm-dashboard">
      <DashboardTabBar activeTab={activeTab} onActivate={activateTab} />
      <HomeBredCurbs
        showDateFilters={false}
        title={
          activeDashboard === "web"
            ? "HRM Dashboard"
            : deviceView === "dashboard"
              ? "Device Dashboard"
              : "Register Users"
        }
      />

      <div>
        <div
          className={activeDashboard === "web" ? "p-4 sm:p-5" : "p-0"}
          role="tabpanel"
        >
          {activeDashboard === "web" ? (
            <>
              <header className="relative mb-5 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-green-100 to-emerald-200 p-5 shadow-sm dark:border-emerald-800 dark:from-emerald-950 dark:via-emerald-900 dark:to-green-900 sm:p-7">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-emerald-500"
                />
                <div className="relative flex flex-wrap items-center justify-between gap-5">
                  <div className="flex items-center gap-4">
                    <span className="rounded-2xl border border-emerald-200 bg-white/70 p-3 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">
                      <Icon
                        icon="heroicons-outline:users"
                        className="h-7 w-7"
                      />
                    </span>
                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
                        {greeting}
                        {user?.name ? `, ${user.name}` : ""}
                      </p>
                      <h1 className="text-2xl font-bold tracking-tight text-emerald-950 dark:text-emerald-50 sm:text-3xl">
                        Workforce dashboard
                      </h1>
                      <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
                        A live overview of employees, attendance and meal
                        operations.
                      </p>
                    </div>
                  </div>
                  <span className="rounded-xl border border-emerald-200 bg-white/70 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100">
                    {new Intl.DateTimeFormat("en", {
                      dateStyle: "medium",
                    }).format(new Date())}
                  </span>
                </div>
              </header>
              <div className="mb-5">
                <GroupChart22 />
              </div>
              <DashboardCharts />
              <SectorOverview />
              <div className="mb-5 grid grid-cols-12 items-start gap-5">
                <div className="col-span-12 xl:col-span-8">
                  <Card
                    className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700"
                    bodyClass="p-0"
                  >
                    <SectorAttandanceSummary />
                  </Card>
                </div>
                <div className="col-span-12 xl:col-span-4">
                  <NoticeView />
                </div>
              </div>
              <div className="grid grid-cols-12 items-start gap-5">
                <div className="col-span-12 xl:col-span-8 space-y-5">
                  <Card
                    title="Employee performance"
                    subtitle="Assessment leaderboard by sector and month"
                    className="rounded-2xl border border-slate-200 dark:border-slate-700"
                  >
                    <DeferredWidget minHeight={250}>
                      <Customer />
                    </DeferredWidget>
                  </Card>
                  <Card
                    title="Recent activity"
                    subtitle="Latest recorded user actions"
                    className="rounded-2xl border border-slate-200 dark:border-slate-700"
                  >
                    <DeferredWidget minHeight={200}>
                      <TrackingParcel />
                    </DeferredWidget>
                  </Card>
                </div>
                <div className="col-span-12 xl:col-span-4">
                  <Card
                    title="Calendar"
                    subtitle="Date reference"
                    className="rounded-2xl border border-slate-200 dark:border-slate-700"
                  >
                    <DeferredWidget minHeight={300}>
                      <CalendarView />
                    </DeferredWidget>
                  </Card>
                </div>
              </div>
            </>
          ) : (
            <div>
              <Suspense fallback={<div className="py-6">Loading...</div>}>
                {deviceView === "dashboard" ? (
                  <ZktecoDashboard embedded />
                ) : (
                  <ZktecoRegisterUser embedded />
                )}
              </Suspense>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
