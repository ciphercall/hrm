import permissions from "./permissions";

export const menuItems = [
  {
    isHeadr: true,
    title: "menu",
  },
  {
    title: "Job Circular",
    icon: "heroicons-outline:briefcase",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Circular",
        childlink: "circulars",
        permission: permissions.circular.read,
      },
      {
        childtitle: "Candidate",
        childlink: "candidate",
        permission: permissions.candidate.read,
      },
      {
        childtitle: "Interview",
        childlink: "interview",
        permission: permissions.interview.read,
      },
    ],
  },
  {
    title: "HR",
    icon: "heroicons-outline:users",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Employees",
        childlink: "employees",
        permission: permissions.employee.read,
      },
      {
        childtitle: "Employee Facility",
        childlink: "employee-facility",
        permission: permissions.employeeFacility.read,
      },
      {
        childtitle: "Employee Transfer",
        childlink: "employee-transfers",
        permission: permissions.employeeTransfer.read,
      },
      {
        childtitle: "Attendance",
        childlink: "attendance",
        permission: permissions.attendance.read,
      },
      // {
      //   childtitle: 'Attendance Create',
      //   childlink: 'attendance-write',
      //   permission: permissions.attendance.create
      // },
      {
        //childtitle: 'Attendance Summary (Sector)',
        childtitle: "Attendance Summary",
        childlink: "sector-att-summary",
        permission: permissions.attendance.read,
      },
      {
        childtitle: "All Attendance Summary",
        childlink: "total-attendance-summary",
        permission: permissions.allAttendanceSummary.read,
      },
      {
        childtitle: "Emp Attendance Count",
        childlink: "get-att-summery",
        permission: permissions.attendance.read,
      },
      {
        childtitle: "Emp Attendance Track",
        childlink: "employee-attendance-track",
        permission: permissions.attendance.read,
      },
      {
        childtitle: "Holiday",
        childlink: "holiday",
        permission: permissions.holiday.read,
      },
      {
        childtitle: "Notice",
        childlink: "notice",
        permission: permissions.notice.read,
      },
      {
        childtitle: "Increment",
        childlink: "increment",
        permission: permissions.increment.read,
      },
      {
        childtitle: "Probationary Increment ",
        childlink: "probation-increment",
        permission: permissions.incrementProbation.read,
      },
      {
        childtitle: "Provident Fund",
        childlink: "provident-fund",
        permission: permissions.providentFund.read,
      },
      {
        childtitle: "Close Provident Fund",
        childlink: "provident-fund-close",
        permission: permissions.providentFund.read,
      },
      {
        childtitle: "Payroll",
        childlink: "payroll",
        activePaths: ["payrolls-list"],
        permission: permissions.payroll.read,
      },
      // {
      //   childtitle: 'Create Payroll ',
      //   childlink: 'generate-payroll',
      //   permission: permissions.payroll.read
      // },
      {
        childtitle: "Payroll Summaries",
        childlink: "payroll-summaries",
        permission: permissions.payroll.read,
      },
      {
        childtitle: "Bank Payroll Summaries",
        childlink: "bank-payroll-summaries",
        permission: permissions.payroll.read,
      },
      {
        childtitle: "Old Payroll",
        childlink: "old-payroll",
        permission: permissions.payroll.read,
      },
      {
        childtitle: "Old Payroll Summaries",
        childlink: "old-payroll-summaries",
        permission: permissions.payroll.read,
      },
      {
        childtitle: "Old Bank Payroll Summaries",
        childlink: "old-bank-payroll-summaries",
        permission: permissions.payroll.read,
      },
      {
        childtitle: "Guest",
        childlink: "guest",
        permission: permissions.guest.read,
      },

      {
        childtitle: "Employee Facility Ledger",
        childlink: "emp-fac-ledger",
        permission: permissions.employeeFacility.read,
      },
      {
        childtitle: "Bank List",
        childlink: "banklist",
        permission: permissions.termination.read,
      },
      {
        childtitle: "Punishment",
        childlink: "punishments",
        permission: permissions.punishment.read,
      },
      {
        childtitle: "Termination",
        childlink: "termination",
        permission: permissions.termination.read,
      },
    ],
  },
  {
    title: "Machines & Attendance",
    icon: "heroicons-outline:server-stack",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Attendance Requests",
        childlink: "attendance-requests",
        permission: permissions.attendance.read,
      },
      {
        childtitle: "Attendance Supervisors",
        childlink: "attendance-supervisors",
        permission: permissions.attendance.read,
      },
      {
        childtitle: "Attendance Devices",
        childlink: "attendance-devices",
        permission: permissions.attendance.read,
      },
      {
        childtitle: "Registered Android Faces",
        childlink: "registered-android-faces",
        permission: permissions.attendance.read,
      },
      {
        childtitle: "Team attendance details",
        childlink: "single-employee-attendance-details",
        permission: permissions.attendance.read,
      },
      {
        childtitle: "Attendance history",
        childlink: "attendance-history-report",
        permission: permissions.attendance.read,
      },
    ],
  },
  {
    title: "Leave Management",
    icon: "heroicons-outline:paper-clip",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Leave Application",
        childlink: "leaves",
        permission: permissions.leave.read,
      },
      {
        childtitle: "Leave Policy",
        childlink: "new-leave-policies",
        activePaths: ["new-lvp"],
        permission: permissions.newLeavePolicy.read,
      },
      {
        childtitle: "Leave Stock",
        childlink: "new-leave-stock",
        permission: permissions.newLeaveStock.read,
      },
      {
        childtitle: "Leave Ledger",
        childlink: "new-leave-ledgers",
        permission: permissions.newLeaveLedger.read,
      },
      {
        childtitle: "Leave Adjustment",
        childlink: "new-leave-adjustments",
        permission: permissions.newLeaveAdjustment.read,
      },
      {
        childtitle: "Leave Types",
        childlink: "leave-types",
        permission: permissions.leaveType.read,
      },
    ],
  },
  {
    title: "Bonus Management",
    icon: "heroicons-outline:currency-bangladeshi",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Bonus Add",
        childlink: "bonus",
        permission: permissions.bonus.read,
      },
      {
        childtitle: "Bonus",
        childlink: "bonus-index",
        permission: permissions.bonus.read,
      },
      {
        childtitle: "Bonus Top Sheet",
        childlink: "bonus-summaries",
        permission: permissions.bonus.read,
      },
    ],
  },
  {
    title: "Contractual Worker",
    icon: "heroicons-outline:user-group",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Manage Workers",
        childlink: "contractual-workers",
        activePaths: ["contract-worker"],
        permission: permissions.contractualWorker.read,
      },
      {
        childtitle: "Worker Attendance",
        childlink: "worker-attendances",
        permission: permissions.workerAttendance.read,
      },
      {
        childtitle: "Create Payment",
        childlink: "generate-worker-payment",
        permission: permissions.contractualWorkerPayment.read,
      },
      {
        childtitle: "Manage Payment",
        childlink: "contractual-payments",
        permission: permissions.contractualWorkerPayment.read,
      },
    ],
  },

  {
    title: "Meal Management",
    icon: "heroicons-outline:adjustments-vertical",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Bazar",
        childlink: "bazar",
        permission: permissions.bazar.read,
      },
      {
        childtitle: "Bazar Item",
        childlink: "bazaritem",
        permission: permissions.bazarItem.read,
      },
      {
        childtitle: "Bazar Deposit",
        childlink: "bazardeposit",
        permission: permissions.bazarDeposit.read,
      },
      {
        childtitle: "Meals",
        childlink: "meals",
        permission: permissions.meal.read,
      },
      {
        childtitle: "Meal Cost Report",
        childlink: "meal-cost-report",
        permission: permissions.meal.read,
      },
      {
        childtitle: "Mess Deposit",
        childlink: "messdeposit",
        permission: permissions.messDeposit.read,
      },
      {
        childtitle: "Meal Summary",
        childlink: "sector-meal-summary",
        permission: permissions.meal.read,
      },
      {
        childtitle: "Meal Cost Summary",
        childlink: "meal-cost-summary",
        permission: permissions.meal.read,
      },
      {
        childtitle: "Employee Meal Track",
        childlink: "employee-meal-track",
        permission: permissions.meal.read,
      },
      {
        childtitle: "Employee Meal Update",
        childlink: "individual-meal-update",
        permission: permissions.meal.read,
      },
      {
        childtitle: "Guest Meal View",
        childlink: "guest-meal-view",
        permission: permissions.meal.read,
      },
    ],
  },
  {
    title: "Loan Management",
    icon: "heroicons-outline:credit-card",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Loan",
        childlink: "loan",
        permission: permissions.loan.read,
      },
      {
        childtitle: "Loan Payment",
        childlink: "payloan",
        permission: permissions.loanPayment.read,
      },
    ],
  },
  {
    title: "KPI & Performance",
    icon: "heroicons-outline:question-mark-circle",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "KPI Questions",
        childlink: "kpi-questions",
        permission: permissions.kpiQuestion.read,
      },
      {
        childtitle: "KPI Assessments",
        childlink: "kpi-assessments",
        permission: permissions.assessment.read,
      },
      {
        childtitle: "KPI Assessment Results",
        childlink: "asmnt-results",
        activePaths: ["asmnt-results-details", "asmnt-results-update"],
        strictActive: true,
        permission: permissions.assessmentResult.read,
      },
      {
        childtitle: "Take Assessment",
        childlink: "asmnt-results-create",
        strictActive: true,
        permission: permissions.assessmentResult.create,
      },
      // {
      //   childtitle: 'Employee KPI',
      //   childlink: 'employee-kpi',
      //   permission: permissions.empKpi.read
      // },
      {
        childtitle: "Kpi Assessment Report",
        childlink: "kpi-wise-report",
        permission: permissions.kAssessmentReport.read,
      },
      {
        childtitle: "Performance Ass Report",
        childlink: "performance-wise-report",
        permission: permissions.pAssessmentReport.read,
      },
    ],
  },

  {
    title: "HR Settings",
    icon: "heroicons-outline:user-group",
    isOpen: true,
    hideFor: "!admin",
    isHide: false,
    child: [
      {
        childtitle: "Companies",
        childlink: "companies",
        permission: permissions.company.read,
      },
      {
        childtitle: "Sectors",
        childlink: "sectors",
        permission: permissions.sector.read,
      },
      {
        childtitle: "Departments",
        childlink: "departments",
        permission: permissions.department.read,
      },
      {
        childtitle: "Designations",
        childlink: "designations",
        permission: permissions.designation.read,
      },
      {
        childtitle: "Shifts",
        childlink: "shifts",
        permission: permissions.shift.read,
      },

      {
        childtitle: "HrSetting",
        childlink: "hrsetting",
        permission: permissions.hrSetting.read,
      },
    ],
  },
  {
    title: "User & Admin",
    icon: "heroicons-outline:user",
    isOpen: true,
    hideFor: "!admin",
    isHide: false,
    child: [
      {
        childtitle: "Permissions",
        childlink: "permissions",
        permission: permissions.permissions.read,
      },
      {
        childtitle: "Roles",
        childlink: "roles",
        permission: permissions.roles.read,
      },
      {
        childtitle: "Users",
        childlink: "users",
        activePaths: ["create-user", "update-user", "user-details"],
        permission: permissions.user.read,
      },
      // {
      //   childtitle: 'Create User',
      //   childlink: 'create-user',
      //   permission: permissions.user.create
      // },
      // {
      //   childtitle: 'Update User',
      //   childlink: 'update-user/0',
      //   permission: permissions.user.update
      // },
      {
        childtitle: "User Activity",
        childlink: "user-activity",
        permission: permissions.userActivity.read,
      },
      {
        childtitle: "Log Activity",
        childlink: "log-activity",
        permission: permissions.logActivity.read,
      },
    ],
  },
  {
    title: "Settings",
    icon: "heroicons-outline:cog-6-tooth",
    isOpen: true,
    hideFor: "!admin",
    isHide: false,
    child: [
      {
        childtitle: "SMS",
        childlink: "sms",
        permission: permissions.sms.read,
        childicon: "heroicons:wrench-screwdriver",
      },
      {
        childtitle: "SMS Sending",
        childlink: "sms-send",
        permission: permissions.smsSend.read,
        childicon: "heroicons:paper-airplane",
      },
    ],
  },
];

export const topMenu = [
  {
    title: "Dashboard",
    icon: "heroicons-outline:home",
    link: "/app/home",
    child: [
      {
        childtitle: "Analytics Dashboard",
        childlink: "dashboard",
        childicon: "heroicons:presentation-chart-line",
      },
      {
        childtitle: "Ecommerce Dashboard",
        childlink: "ecommerce",
        childicon: "heroicons:shopping-cart",
      },
      {
        childtitle: "Project  Dashboard",
        childlink: "project",
        childicon: "heroicons:briefcase",
      },
      {
        childtitle: "CRM Dashboard",
        childlink: "crm",
        childicon: "ri:customer-service-2-fill",
      },
      {
        childtitle: "Banking Dashboard",
        childlink: "banking",
        childicon: "heroicons:wrench-screwdriver",
      },
    ],
  },
  {
    title: "App",
    icon: "heroicons-outline:chip",
    link: "/app/home",
    child: [
      {
        childtitle: "Calendar",
        childlink: "calender",
        childicon: "heroicons-outline:calendar",
      },
      {
        childtitle: "Kanban",
        childlink: "kanban",
        childicon: "heroicons-outline:view-boards",
      },
      {
        childtitle: "Todo",
        childlink: "todo",
        childicon: "heroicons-outline:clipboard-check",
      },
      {
        childtitle: "Projects",
        childlink: "projects",
        childicon: "heroicons-outline:document",
      },
    ],
  },
  {
    title: "Pages",
    icon: "heroicons-outline:view-boards",
    link: "/app/home",
    megamenu: [
      {
        megamenutitle: "Authentication",
        megamenuicon: "heroicons-outline:user",
        singleMegamenu: [
          {
            m_childtitle: "Signin One",
            m_childlink: "/",
          },
          {
            m_childtitle: "Signin Two",
            m_childlink: "/login2",
          },
          {
            m_childtitle: "Signin Three",
            m_childlink: "/login3",
          },
          {
            m_childtitle: "Signup One",
            m_childlink: "/register",
          },
          {
            m_childtitle: "Signup Two",
            m_childlink: "/register/register2",
          },
          {
            m_childtitle: "Signup Three",
            m_childlink: "/register/register3",
          },
          {
            m_childtitle: "Forget Password One",
            m_childlink: "/forgot-password",
          },
          {
            m_childtitle: "Forget Password Two",
            m_childlink: "/forgot-password2",
          },
          {
            m_childtitle: "Forget Password Three",
            m_childlink: "/forgot-password3",
          },
          {
            m_childtitle: "Lock Screen One",
            m_childlink: "/lock-screen",
          },
          {
            m_childtitle: "Lock Screen Two",
            m_childlink: "/lock-screen2",
          },
          {
            m_childtitle: "Lock Screen Three",
            m_childlink: "/lock-screen3",
          },
        ],
      },

      {
        megamenutitle: "Components",
        megamenuicon: "heroicons-outline:user",
        singleMegamenu: [
          {
            m_childtitle: "typography",
            m_childlink: "typography",
          },
          {
            m_childtitle: "colors",
            m_childlink: "colors",
          },
          {
            m_childtitle: "alert",
            m_childlink: "alert",
          },
          {
            m_childtitle: "button",
            m_childlink: "button",
          },
          {
            m_childtitle: "card",
            m_childlink: "card",
          },
          {
            m_childtitle: "carousel",
            m_childlink: "carousel",
          },
          {
            m_childtitle: "dropdown",
            m_childlink: "dropdown",
          },
          {
            m_childtitle: "image",
            m_childlink: "image",
          },
          {
            m_childtitle: "modal",
            m_childlink: "modal",
          },
          {
            m_childtitle: "Progress bar",
            m_childlink: "progress-bar",
          },
          {
            m_childtitle: "Placeholder",
            m_childlink: "placeholder",
          },

          {
            m_childtitle: "Tab & Accordion",
            m_childlink: "tab-accordion",
          },
        ],
      },
      {
        megamenutitle: "Forms",
        megamenuicon: "heroicons-outline:user",
        singleMegamenu: [
          {
            m_childtitle: "Input",
            m_childlink: "input",
          },
          {
            m_childtitle: "Input group",
            m_childlink: "input-group",
          },
          {
            m_childtitle: "Input layout",
            m_childlink: "input-layout",
          },
          {
            m_childtitle: "Form validation",
            m_childlink: "form-validation",
          },
          {
            m_childtitle: "Wizard",
            m_childlink: "form-wizard",
          },
          {
            m_childtitle: "Input mask",
            m_childlink: "input-mask",
          },
          {
            m_childtitle: "File input",
            m_childlink: "file-input",
          },
          {
            m_childtitle: "Form repeater",
            m_childlink: "form-repeater",
          },
          {
            m_childtitle: "Textarea",
            m_childlink: "textarea",
          },
          {
            m_childtitle: "Checkbox",
            m_childlink: "checkbox",
          },
          {
            m_childtitle: "Radio button",
            m_childlink: "radio-button",
          },
          {
            m_childtitle: "Switch",
            m_childlink: "switch",
          },
        ],
      },
      {
        megamenutitle: "Utility",
        megamenuicon: "heroicons-outline:user",
        singleMegamenu: [
          {
            m_childtitle: "Invoice",
            m_childlink: "invoice",
          },
          {
            m_childtitle: "Pricing",
            m_childlink: "pricing",
          },

          // {
          //   m_childtitle: "Testimonial",
          //   m_childlink: "testimonial",
          // },
          {
            m_childtitle: "FAQ",
            m_childlink: "faq",
          },
          {
            m_childtitle: "Blank page",
            m_childlink: "blank-page",
          },
          {
            m_childtitle: "Blog",
            m_childlink: "blog",
          },
          {
            m_childtitle: "404 page",
            m_childlink: "/404",
          },
          {
            m_childtitle: "Coming Soon",
            m_childlink: "/coming-soon",
          },
          {
            m_childtitle: "Under Maintanance page",
            m_childlink: "/under-construction",
          },
        ],
      },
    ],
  },

  {
    title: "Widgets",
    icon: "heroicons-outline:view-grid-add",
    link: "form-elements",
    child: [
      {
        childtitle: "Basic",
        childlink: "basic",
        childicon: "heroicons-outline:document-text",
      },
      {
        childtitle: "Statistic",
        childlink: "statistic",
        childicon: "heroicons-outline:document-text",
      },
    ],
  },

  {
    title: "Extra",
    icon: "heroicons-outline:template",

    child: [
      {
        childtitle: "Basic Table",
        childlink: "table-basic",
        childicon: "heroicons-outline:table",
      },
      {
        childtitle: "Advanced table",
        childlink: "table-advanced",
        childicon: "heroicons-outline:table",
      },
      {
        childtitle: "Apex chart",
        childlink: "appex-chart",
        childicon: "heroicons-outline:chart-bar",
      },
      {
        childtitle: "Chart js",
        childlink: "chartjs",
        childicon: "heroicons-outline:chart-bar",
      },
      {
        childtitle: "Map",
        childlink: "map",
        childicon: "heroicons-outline:map",
      },
    ],
  },
];

import User1 from "@/assets/images/users/default-male-avatar.png";
import User2 from "@/assets/images/users/default-female-avatar.png";
import User3 from "@/assets/images/users/default-male-avatar.png";
import User4 from "@/assets/images/users/default-female-avatar.png";
export const notifications = [
  {
    title: "Your order is placed",
    desc: "Amet minim mollit non deser unt ullamco est sit aliqua.",

    image: User1,
    link: "#",
  },
  {
    title: "Congratulations Darlene  🎉",
    desc: "Won the monthly best seller badge",
    unread: true,
    image: User2,
    link: "#",
  },
  {
    title: "Revised Order 👋",
    desc: "Won the monthly best seller badge",

    image: User3,
    link: "#",
  },
  {
    title: "Brooklyn Simmons",
    desc: "Added you to Top Secret Project group...",

    image: User4,
    link: "#",
  },
];

export const message = [
  {
    title: "Wade Warren",
    desc: "Hi! How are you doing?.....",
    active: true,
    hasnotifaction: true,
    notification_count: 1,
    image: User1,
    link: "#",
  },
  {
    title: "Savannah Nguyen",
    desc: "Hi! How are you doing?.....",
    active: false,
    hasnotifaction: false,
    image: User2,
    link: "#",
  },
  {
    title: "Ralph Edwards",
    desc: "Hi! How are you doing?.....",
    active: false,
    hasnotifaction: true,
    notification_count: 8,
    image: User3,
    link: "#",
  },
  {
    title: "Cody Fisher",
    desc: "Hi! How are you doing?.....",
    active: true,
    hasnotifaction: false,
    image: User4,
    link: "#",
  },
  {
    title: "Savannah Nguyen",
    desc: "Hi! How are you doing?.....",
    active: false,
    hasnotifaction: false,
    image: User2,
    link: "#",
  },
  {
    title: "Ralph Edwards",
    desc: "Hi! How are you doing?.....",
    active: false,
    hasnotifaction: true,
    notification_count: 8,
    image: User3,
    link: "#",
  },
  {
    title: "Cody Fisher",
    desc: "Hi! How are you doing?.....",
    active: true,
    hasnotifaction: false,
    image: User4,
    link: "#",
  },
];

export const colors = {
  primary: "#4669FA",
  secondary: "#A0AEC0",
  danger: "#F1595C",
  black: "#111112",
  warning: "#FA916B",
  info: "#0CE7FA",
  light: "#425466",
  success: "#50C793",
  "gray-f7": "#F7F8FC",
  dark: "#1E293B",
  "dark-gray": "#0F172A",
  gray: "#68768A",
  gray2: "#EEF1F9",
  "dark-light": "#CBD5E1",
};

export const hexToRGB = (hex, alpha) => {
  var r = parseInt(hex.slice(1, 3), 16),
    g = parseInt(hex.slice(3, 5), 16),
    b = parseInt(hex.slice(5, 7), 16);

  if (alpha) {
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
  } else {
    return "rgb(" + r + ", " + g + ", " + b + ")";
  }
};

export const topFilterLists = [
  {
    name: "Inbox",
    value: "all",
    icon: "uil:image-v",
  },
  {
    name: "Starred",
    value: "fav",
    icon: "heroicons:star",
  },
  {
    name: "Sent",
    value: "sent",
    icon: "heroicons-outline:paper-airplane",
  },

  {
    name: "Drafts",
    value: "drafts",
    icon: "heroicons-outline:pencil-alt",
  },
  {
    name: "Spam",
    value: "spam",
    icon: "heroicons:information-circle",
  },
  {
    name: "Trash",
    value: "trash",
    icon: "heroicons:trash",
  },
];

export const bottomFilterLists = [
  {
    name: "personal",
    value: "personal",
    icon: "heroicons:chevron-double-right",
  },
  {
    name: "Social",
    value: "social",
    icon: "heroicons:chevron-double-right",
  },
  {
    name: "Promotions",
    value: "promotions",
    icon: "heroicons:chevron-double-right",
  },
  {
    name: "Business",
    value: "business",
    icon: "heroicons:chevron-double-right",
  },
];

import meetsImage1 from "@/assets/images/svg/sk.svg";
import meetsImage2 from "@/assets/images/svg/path.svg";
import meetsImage3 from "@/assets/images/svg/dc.svg";
import meetsImage4 from "@/assets/images/svg/sk.svg";

export const meets = [
  {
    img: meetsImage1,
    title: "Meeting with client",
    date: "01 Nov 2021",
    meet: "Zoom meeting",
  },
  {
    img: meetsImage2,
    title: "Design meeting (team)",
    date: "01 Nov 2021",
    meet: "Skyp meeting",
  },
  {
    img: meetsImage3,
    title: "Background research",
    date: "01 Nov 2021",
    meet: "Google meeting",
  },
  {
    img: meetsImage4,
    title: "Meeting with client",
    date: "01 Nov 2021",
    meet: "Zoom meeting",
  },
];
import file1Img from "@/assets/images/icon/file-1.svg";
import file2Img from "@/assets/images/icon/pdf-1.svg";
import file3Img from "@/assets/images/icon/zip-1.svg";
import file4Img from "@/assets/images/icon/pdf-2.svg";
import file5Img from "@/assets/images/icon/scr-1.svg";

export const files = [
  {
    img: file1Img,
    title: "Dashboard.fig",
    date: "06 June 2021 / 155MB",
  },
  {
    img: file2Img,
    title: "Ecommerce.pdf",
    date: "06 June 2021 / 155MB",
  },
  {
    img: file3Img,
    title: "Job portal_app.zip",
    date: "06 June 2021 / 155MB",
  },
  {
    img: file4Img,
    title: "Ecommerce.pdf",
    date: "06 June 2021 / 155MB",
  },
  {
    img: file5Img,
    title: "Screenshot.jpg",
    date: "06 June 2021 / 155MB",
  },
];

// ecommarce data

import blackJumper from "@/assets/images/e-commerce/product-card/classical-black-tshirt.png";
import blackTshirt from "@/assets/images/e-commerce/product-card/black-t-shirt.png";
import checkShirt from "@/assets/images/e-commerce/product-card/check-shirt.png";
import grayJumper from "@/assets/images/e-commerce/product-card/gray-jumper.png";
import grayTshirt from "@/assets/images/e-commerce/product-card/gray-t-shirt.png";
import pinkBlazer from "@/assets/images/e-commerce/product-card/pink-blazer.png";
import redTshirt from "@/assets/images/e-commerce/product-card/red-t-shirt.png";
import yellowFrok from "@/assets/images/e-commerce/product-card/yellow-frok.png";
import yellowJumper from "@/assets/images/e-commerce/product-card/yellow-jumper.png";

export const products = [
  {
    img: blackJumper,
    category: "men",
    name: "Classical Black T-Shirt Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt. The best cotton black branded shirt. The best cotton black branded shirt. The best cotton black branded shirt. The best cotton black branded shirt.",
    rating: "4.8",
    price: 489,
    oldPrice: "$700",
    percent: "40%",
    brand: "apple",
  },
  {
    img: blackTshirt,
    category: "men",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 20,
    oldPrice: "$700",
    percent: "40%",
    brand: "apex",
  },
  {
    img: checkShirt,
    category: "women",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 120,
    oldPrice: "$700",
    percent: "40%",
    brand: "easy",
  },
  {
    img: grayJumper,
    category: "women",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 70,
    oldPrice: "$700",
    percent: "40%",
    brand: "pixel",
  },
  {
    img: grayTshirt,
    category: "baby",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 30,
    oldPrice: "$700",
    percent: "40%",
    brand: "apex",
  },
  {
    img: pinkBlazer,
    category: "women",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 40,
    oldPrice: "$700",
    percent: "40%",
    brand: "apple",
  },
  {
    img: redTshirt,
    category: "women",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 90,
    oldPrice: "$700",
    percent: "40%",
    brand: "easy",
  },
  {
    img: yellowFrok,
    category: "women",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 80,
    oldPrice: "$700",
    percent: "40%",
    brand: "pixel",
  },
  {
    img: yellowJumper,
    category: "furniture",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 20,
    oldPrice: "$700",
    percent: "40%",
    brand: "samsung",
  },
];

export const categories = [
  { label: "All", value: "all", count: "9724" },
  { label: "Men", value: "men", count: "1312" },
  { label: "Women", value: "women", count: "3752" },
  { label: "Child", value: "child", count: "985" },
  { label: "Baby", value: "baby", count: "745" },
  { label: "Footwear", value: "footwear", count: "1280" },
  { label: "Furniture", value: "furniture", count: "820" },
  { label: "Mobile", value: "mobile", count: "2460" },
];

export const brands = [
  { label: "Apple", value: "apple", count: "9724" },
  { label: "Apex", value: "apex", count: "1312" },
  { label: "Easy", value: "easy", count: "3752" },
  { label: "Pixel", value: "pixel", count: "985" },
  { label: "Samsung", value: "samsung", count: "2460" },
];

export const price = [
  {
    label: "$0 - $199",
    value: {
      min: 0,
      max: 199,
    },
    count: "9724",
  },
  {
    label: "$200 - $449",
    value: {
      min: 200,
      max: 499,
    },
    count: "1312",
  },
  {
    label: "$450 - $599",
    value: {
      min: 450,
      max: 599,
    },
    count: "3752",
  },
  {
    label: "$600 - $799",
    value: {
      min: 600,
      max: 799,
    },
    count: "985",
  },
  {
    label: "$800 & Above",
    value: {
      min: 800,
      max: 1000,
    },
    count: "745",
  },
];

export const ratings = [
  { name: 5, value: 5, count: "9724" },
  { name: 4, value: 4, count: "1312" },
  { name: 3, value: 3, count: "3752" },
  { name: 2, value: 2, count: "985" },
  { name: 1, value: 1, count: "2460" },
];

export const selectOptions = [
  {
    value: "option1",
    label: "Option 1",
  },
  {
    value: "option2",
    label: "Option 2",
  },
  {
    value: "option3",
    label: "Option 3",
  },
];
export const selectCategory = [
  {
    value: "option1",
    label: "Top Rated",
  },
  {
    value: "option2",
    label: "Option 2",
  },
  {
    value: "option3",
    label: "Option 3",
  },
];

import bkash from "@/assets/images/e-commerce/cart-icon/bkash.png";
import fatoorah from "@/assets/images/e-commerce/cart-icon/fatoorah.png";
import instamojo from "@/assets/images/e-commerce/cart-icon/instamojo.png";
import iyzco from "@/assets/images/e-commerce/cart-icon/iyzco.png";
import nagad from "@/assets/images/e-commerce/cart-icon/nagad.png";
import ngenious from "@/assets/images/e-commerce/cart-icon/ngenious.png";
import payfast from "@/assets/images/e-commerce/cart-icon/payfast.png";
import payku from "@/assets/images/e-commerce/cart-icon/payku.png";
import paypal from "@/assets/images/e-commerce/cart-icon/paypal.png";
import paytm from "@/assets/images/e-commerce/cart-icon/paytm.png";
import razorpay from "@/assets/images/e-commerce/cart-icon/razorpay.png";
import ssl from "@/assets/images/e-commerce/cart-icon/ssl.png";
import stripe from "@/assets/images/e-commerce/cart-icon/stripe.png";
import truck from "@/assets/images/e-commerce/cart-icon/truck.png";
import vougepay from "@/assets/images/e-commerce/cart-icon/vougepay.png";
import AuthorizationService from "@/services/AuthorizationService";

export const payments = [
  {
    img: bkash,
    value: "bkash",
  },
  {
    img: fatoorah,
    value: "fatoorah",
  },
  {
    img: instamojo,
    value: "instamojo",
  },
  {
    img: iyzco,
    value: "iyzco",
  },
  {
    img: nagad,
    value: "nagad",
  },
  {
    img: ngenious,
    value: "ngenious",
  },

  {
    img: payfast,
    value: "payfast",
  },
  {
    img: payku,
    value: "payku",
  },
  {
    img: paypal,
    value: "paypal",
  },
  {
    img: paytm,
    value: "paytm",
  },
  {
    img: razorpay,
    value: "razorpay",
  },
  {
    img: ssl,
    value: "ssl",
  },
  {
    img: stripe,
    value: "stripe",
  },
  {
    img: truck,
    value: "truck",
  },
  {
    img: vougepay,
    value: "vougepay",
  },
];
