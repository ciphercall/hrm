import React, { useEffect, lazy, Suspense } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import AuthService from "./services/AuthService";
import { NotificationProvider } from "./hooks/useFrontendNotifications";

// home pages  & dashboard
//import Dashboard from "./pages/dashboard";
const Dashboard = lazy(() => import("./pages/dashboard"));
const Ecommerce = lazy(() => import("./pages/dashboard/ecommerce"));
const CrmPage = lazy(() => import("./pages/dashboard/crm"));
const ProjectPage = lazy(() => import("./pages/dashboard/project"));
const BankingPage = lazy(() => import("./pages/dashboard/banking"));

const Login = lazy(() => import("./pages/auth/login"));
const Login2 = lazy(() => import("./pages/auth/login2"));
const Login3 = lazy(() => import("./pages/auth/login3"));
const Register = lazy(() => import("./pages/auth/register"));
const Register2 = lazy(() => import("./pages/auth/register2"));
const Register3 = lazy(() => import("./pages/auth/register3"));
const ForgotPass = lazy(() => import("./pages/auth/forgot-password"));
const ForgotPass2 = lazy(() => import("./pages/auth/forgot-password2"));
const ForgotPass3 = lazy(() => import("./pages/auth/forgot-password3"));
const LockScreen = lazy(() => import("./pages/auth/lock-screen"));
const LockScreen2 = lazy(() => import("./pages/auth/lock-screen2"));
const LockScreen3 = lazy(() => import("./pages/auth/lock-screen3"));
const Error = lazy(() => import("./pages/404"));

// Employees page
const EmployeesIndex = lazy(() => import("./pages/employees/EmployeesIndex"));
const ZktecoDashboard = lazy(() => import("./pages/zkteco/ZktecoDashboard"));
const ZktecoRegisterUser = lazy(
  () => import("./pages/zkteco/ZktecoRegisterUser")
);

const Layout = lazy(() => import("./layout/Layout"));
import AuthLayout from "./layout/AuthLayout";

// components pages
const Button = lazy(() => import("./pages/components/button"));
const Dropdown = lazy(() => import("./pages/components/dropdown"));
const Badges = lazy(() => import("./pages/components/badges"));
const Colors = lazy(() => import("./pages/components/colors"));
const Typography = lazy(() => import("./pages/components/typography"));
const Alert = lazy(() => import("./pages/components/alert"));
const Progressbar = lazy(() => import("./pages/components/progress-bar"));
const Card = lazy(() => import("./pages/components/card"));
const Image = lazy(() => import("./pages/components/image"));
const Placeholder = lazy(() => import("./pages/components/placeholder"));
const Tooltip = lazy(() => import("./pages/components/tooltip-popover"));
const Modal = lazy(() => import("./pages/components/modal"));
const Carousel = lazy(() => import("./pages/components/carousel"));
const Pagination = lazy(() => import("./pages/components/pagination"));
const TabsAc = lazy(() => import("./pages/components/tab-accordion"));
const Video = lazy(() => import("./pages/components/video"));

// forms components
const InputPage = lazy(() => import("./pages/forms/input"));
const TextareaPage = lazy(() => import("./pages/forms/textarea"));
const CheckboxPage = lazy(() => import("./pages/forms/checkbox"));
const RadioPage = lazy(() => import("./pages/forms/radio-button"));
const SwitchPage = lazy(() => import("./pages/forms/switch"));
const InputGroupPage = lazy(() => import("./pages/forms/input-group"));
const InputlayoutPage = lazy(() => import("./pages/forms/input-layout"));
const InputMask = lazy(() => import("./pages/forms/input-mask"));
const FormValidation = lazy(() => import("./pages/forms/form-validation"));
const FileInput = lazy(() => import("./pages/forms/file-input"));
const FormRepeater = lazy(() => import("./pages/forms/form-repeater"));
const FormWizard = lazy(() => import("./pages/forms/form-wizard"));
const SelectPage = lazy(() => import("./pages/forms/select"));
const Flatpicker = lazy(() => import("./pages/forms/date-time-picker"));

// chart page
const AppexChartPage = lazy(() => import("./pages/chart/appex-chart"));
const ChartJs = lazy(() => import("./pages/chart/chartjs"));
const Recharts = lazy(() => import("./pages/chart/recharts"));

// map page
const MapPage = lazy(() => import("./pages/map"));

// table pages
const BasicTablePage = lazy(() => import("./pages/table/table-basic"));
const TanstackTable = lazy(() => import("./pages/table/react-table"));

// utility pages
const InvoicePage = lazy(() => import("./pages/utility/invoice"));
const InvoiceAddPage = lazy(() => import("./pages/utility/invoice-add"));
const InvoicePreviewPage = lazy(
  () => import("./pages/utility/invoice-preview")
);
const InvoiceEditPage = lazy(() => import("./pages/utility/invoice-edit"));
const PricingPage = lazy(() => import("./pages/utility/pricing"));
const BlankPage = lazy(() => import("./pages/utility/blank-page"));
const ComingSoonPage = lazy(() => import("./pages/utility/coming-soon"));
const UnderConstructionPage = lazy(
  () => import("./pages/utility/under-construction")
);
const BlogPage = lazy(() => import("./pages/utility/blog"));
const BlogDetailsPage = lazy(() => import("./pages/utility/blog/blog-details"));
const FaqPage = lazy(() => import("./pages/utility/faq"));
const Settings = lazy(() => import("./pages/utility/settings"));
const Profile = lazy(() => import("./pages/utility/profile"));
const IconPage = lazy(() => import("./pages/icons"));
const NotificationPage = lazy(() => import("./pages/utility/notifications"));
const NotificationRulesPage = lazy(() => import("./pcns/RulesPage"));
const ChangelogPage = lazy(() => import("./pages/changelog"));

// widget pages
const BasicWidget = lazy(() => import("./pages/widget/basic-widget"));
const StatisticWidget = lazy(() => import("./pages/widget/statistic-widget"));

// app page
const TodoPage = lazy(() => import("./pages/app/todo"));
const EmailPage = lazy(() => import("./pages/app/email"));
const ChatPage = lazy(() => import("./pages/app/chat"));
const ProjectPostPage = lazy(() => import("./pages/app/projects"));
const ProjectDetailsPage = lazy(
  () => import("./pages/app/projects/project-details")
);

const KanbanPage = lazy(() => import("./pages/app/kanban"));
const CalenderPage = lazy(() => import("./pages/app/calendar"));

//Ecommerce-Pages

const EcommercePage = lazy(() => import("./pages/ecommerce"));

import Loading from "@/components/Loading";
import PageLoading from "@/components/PageLoading";
const ProductDetails = lazy(() =>
  import("./pages/ecommerce/productDetails").then((module) => ({
    default: module.ProductDetails,
  }))
);
const Cart = lazy(() => import("./pages/ecommerce/cart"));
const Wishlist = lazy(() => import("./pages/ecommerce/wish-list"));
const Orders = lazy(() => import("./pages/ecommerce/orders"));
const OrderDetails = lazy(() => import("./pages/ecommerce/orderDetails"));
const Checkout = lazy(() => import("./pages/ecommerce/checkout"));
const EditProduct = lazy(() => import("./pages/ecommerce/edit-product"));
const Customers = lazy(() => import("./pages/ecommerce/customers"));
const Sellers = lazy(() => import("./pages/ecommerce/sellers"));
const AddProduct = lazy(() => import("./pages/ecommerce/add-product"));
const InvoiceEPage = lazy(() => import("./pages/ecommerce/invoice-ecompage"));
const CompanyIndex = lazy(() => import("./pages/companies/CompanyIndex"));
const CompanyFormPage = lazy(() => import("./pages/companies/CompanyFormPage"));
const CompanyDetailsPage = lazy(
  () => import("./pages/companies/CompanyDetailsPage")
);
const SMSIndex = lazy(() => import("./pages/sms/SMSIndex"));
const SMSSend = lazy(() => import("./pages/sms-send/SMSSend"));
const SectorIndex = lazy(() => import("./pages/sectors/SectorIndex"));
const SectorFormPage = lazy(() => import("./pages/sectors/SectorFormPage"));
const SectorDetailsPage = lazy(
  () => import("./pages/sectors/SectorDetailsPage")
);
const DepartmentIndex = lazy(
  () => import("./pages/departments/DepartmentIndex")
);
const DepartmentFormPage = lazy(
  () => import("./pages/departments/DepartmentFormPage")
);
const DepartmentDetailsPage = lazy(
  () => import("./pages/departments/DepartmentDetailsPage")
);
const DesignationIndex = lazy(
  () => import("./pages/designation/DesignationIndex")
);
const DesignationFormPage = lazy(
  () => import("./pages/designation/DesignationFormPage")
);
const DesignationDetailsPage = lazy(
  () => import("./pages/designation/DesignationDetailsPage")
);

const CircularIndex = lazy(() => import("./pages/circular/CircularIndex"));
const CircularForm = lazy(() => import("./pages/circular/CircularForm"));
const UpdateCircular = lazy(() => import("./pages/circular/UpdateCircular"));
const CircularDetails = lazy(
  () => import("./components/encaps/circulars/CircularDetails")
);

const ShiftsIndex = lazy(() => import("./pages/shifts/ShiftsIndex"));
const ShiftFormPage = lazy(() => import("./pages/shifts/ShiftFormPage"));
const ShiftDetailsPage = lazy(() => import("./pages/shifts/ShiftDetailsPage"));
const LeaveForm = lazy(() => import("./pages/leave/LeaveForm"));
const LeaveDetailsPage = lazy(() => import("./pages/leave/LeaveDetails"));
const LeaveIndex = lazy(() => import("./pages/leave/LeaveIndex"));
const LeaveTypeFormPage = lazy(
  () => import("./pages/leavetype/LeaveTypeFormPage")
);
const LeaveTypeDetailsPage = lazy(
  () => import("./pages/leavetype/LeaveTypeDetailsPage")
);
const LeaveTypeIndex = lazy(() => import("./pages/leavetype/LeaveTypeIndex"));
const MessDepositIndex = lazy(
  () => import("./pages/messdeposit/MessDepositIndex")
);
const MessDepositFormPage = lazy(
  () => import("./pages/messdeposit/MessDepositFormPage")
);
const MessDepositDetailsPage = lazy(
  () => import("./pages/messdeposit/MessDepositDetailsPage")
);
const BazarDepositFormPage = lazy(
  () => import("./pages/bazardeposit/BazarDepositFormPage")
);
const BazarDepositDetailsPage = lazy(
  () => import("./pages/bazardeposit/BazarDepositDetailsPage")
);
const BazarDepositIndex = lazy(
  () => import("./pages/bazardeposit/BazarDepositIndex")
);
const BazarDetailsPage = lazy(() => import("./pages/bazar/BazarDetailsPage"));
const BazarIndex = lazy(() => import("./pages/bazar/BazarIndex"));
const BazarForm = lazy(() => import("./pages/bazar/BazarForm"));
const BazarItemFormPage = lazy(
  () => import("./pages/bazaritem/BazarItemFormPage")
);
const BazarItemDetailsPage = lazy(
  () => import("./pages/bazaritem/BazarItemDetailsPage")
);
const BazarItemIndex = lazy(() => import("./pages/bazaritem/BazarItemIndex"));
const EmployeeTransferForm = lazy(
  () => import("./pages/employee-transfer/EmployeeTransferForm")
);
const EmployeeTransferDetailsPage = lazy(
  () => import("./pages/employee-transfer/EmployeeTransferDetails")
);
const EmployeeTransferIndex = lazy(
  () => import("./pages/employee-transfer/EmployeeTransferIndex")
);
const PrintEmpTransfer = lazy(
  () => import("./pages/employee-transfer/PrintEmpTransfer")
);
const AttendanceIndex = lazy(
  () => import("./pages/attendance/AttendanceIndex")
);
const AttendanceUpdate = lazy(
  () => import("./pages/attendance/AttendanceUpdate")
);
const AttendanceDetails = lazy(
  () => import("./pages/attendance/AttendanceDetails")
);
const AttendanceWrite = lazy(
  () => import("./pages/attendance/AttendanceWrite")
);
const HolidayIndex = lazy(() => import("./pages/holiday/HolidayIndex"));
const HolidayForm = lazy(() => import("./pages/holiday/HolidayForm"));
const HolidayDetails = lazy(() => import("./pages/holiday/HolidayDetails"));
const BazarUpdate = lazy(() => import("./pages/bazar/BazarUpdate"));
const EmployeeFacilityIndex = lazy(
  () => import("./pages/employee-facility/EmployeeFacilityIndex")
);
const EmployeeFacilityDetails = lazy(
  () => import("./pages/employee-facility/EmployeeFacilityDetails")
);
const EmployeeFacilityForm = lazy(
  () => import("./pages/employee-facility/EmployeeFacilityForm")
);
const EmployeeKpiIndex = lazy(
  () => import("./pages/employee-kpi/EmployeeKpiIndex")
);
const EmployeeKpiForm = lazy(
  () => import("./pages/employee-kpi/EmployeeKpiForm")
);
const UpdateEmployeeKpi = lazy(
  () => import("./pages/employee-kpi/UpdateEmployeeKpi")
);
const PayrollIndex = lazy(() => import("./pages/payroll/PayrollIndex"));
const PayrollForm = lazy(() => import("./pages/payroll/PayrollForm"));
const UpdatePayroll = lazy(() => import("./pages/payroll/UpdatePayroll"));
const PayrollDetails = lazy(
  () => import("./components/encaps/payrolls/PayrollDetails")
);
const OldPayrollIndex = lazy(() => import("./pages/oldPayroll/OldPayrollIndex"));
const OldPayrollForm = lazy(() => import("./pages/oldPayroll/OldPayrollForm"));
const OldUpdatePayroll = lazy(
  () => import("./pages/oldPayroll/OldUpdatePayroll")
);
const OldPayrollDetails = lazy(
  () => import("./components/encaps/oldPayrolls/OldPayrollDetails")
);
const GuestIndex = lazy(() => import("./pages/guest/GuestIndex"));
const GuestForm = lazy(() => import("./pages/guest/GuestForm"));
const GuestDetails = lazy(() => import("./pages/guest/GuestDetails"));
const LoanIndex = lazy(() => import("./pages/loan/LoanIndex"));
const LoanFormPage = lazy(() => import("./pages/loan/LoanFormPage"));
const LoanDetailsPage = lazy(() => import("./pages/loan/LoanDetailsPage"));
const IncrementIndex = lazy(() => import("./pages/increment/IncrementIndex"));
const IncrementForm = lazy(() => import("./pages/increment/IncrementForm"));
const IncrementDetails = lazy(
  () => import("./pages/increment/IncrementDetails")
);
const ProvidentFundIndex = lazy(
  () => import("./pages/provident-fund/ProvidentFundIndex")
);
const ProvidentFundForm = lazy(
  () => import("./pages/provident-fund/ProvidentFundForm")
);
const ProvidentFundDetails = lazy(
  () => import("./pages/provident-fund/ProvidentFundDetails")
);
const PrintPFund = lazy(() => import("./pages/provident-fund/PrintPFund"));
const NoticeIndex = lazy(() => import("./pages/notice/NoticeIndex"));
const NoticeForm = lazy(() => import("./pages/notice/NoticeForm"));
const CandidateDetailsPage = lazy(
  () => import("./pages/candidate/CandidateDetails")
);
const CandidateIndex = lazy(() => import("./pages/candidate/CandidateIndex"));
const HrSettingIndex = lazy(() => import("./pages/hrsetting/HrSettingIndex"));
const HrSettingFormPage = lazy(
  () => import("./pages/hrsetting/HrSettingFormPage")
);
const HrSettingDetailsPage = lazy(
  () => import("./pages/hrsetting/HrSettingDetailsPage")
);
const TerminationIndex = lazy(
  () => import("./pages/termination/TerminationIndex")
);
const TerminationForm = lazy(
  () => import("./pages/termination/TerminationForm")
);
const TerminationDetails = lazy(
  () => import("./pages/termination/TerminationDetails")
);
const PrintTermination = lazy(
  () => import("./pages/termination/PrintTermination")
);
const InterviewIndex = lazy(() => import("./pages/interview/InterviewIndex"));
const InterviewForm = lazy(() => import("./pages/interview/InterviewForm"));
const InterviewUpdate = lazy(() => import("./pages/interview/InterviewUpdate"));
const InterviewDetails = lazy(
  () => import("./components/encaps/interviews/InterviewDetails")
);
const MealIndex = lazy(() => import("@/pages/meal/MealIndex"));
const CreateMeal = lazy(() => import("@/pages/meal/CreateMeal"));
const UpdateMeal = lazy(() => import("@/pages/meal/UpdateMeal"));
const MealDetails = lazy(() => import("@/pages/meal/MealDetails"));
const UpdateEmpFac = lazy(
  () => import("./pages/employee-facility/UpdateEmpFac")
);
const EmployeeKpiDetails = lazy(
  () => import("./components/encaps/employeekpis/EmployeeKpiDetails")
);
const EmpFacLedger = lazy(
  () => import("./pages/facility-ledgers/EmpFacLedger")
);
const LedgerDetails = lazy(
  () => import("./pages/facility-ledgers/LedgerDetails")
);
const PrintLayout = lazy(() => import("./layout/PrintLayout"));
const PrintEmployees = lazy(() => import("./pages/employees/PrintEmployees"));
const EmployeeDetails = lazy(() => import("./pages/employees/EmployeeDetails"));
const EmployeeForm = lazy(() => import("./pages/employees/EmployeeForm"));
const EmployeeUpdate = lazy(() => import("./pages/employees/EmployeeUpdate"));
const SectorAttSummary = lazy(
  () => import("./pages/attendance/SectorAttSummary")
);
const PrintSectorAttSummary = lazy(
  () => import("./pages/attendance/PrintSectorAttSummary")
);
const PrintMessDeposits = lazy(
  () => import("./pages/messdeposit/PrintMessDeposits")
);
const PrintCandidates = lazy(() => import("./pages/candidate/PrintCandidates"));
const PrintNotices = lazy(() => import("./pages/notice/PrintNotices"));
const PrintLoans = lazy(() => import("./pages/loan/PrintLoans"));
const PrintEmployeeFacilities = lazy(
  () => import("./pages/employee-facility/PrintEmployeeFacilities")
);
const PrintInterviews = lazy(() => import("./pages/interview/PrintInterviews"));
const PrintBazarDeposits = lazy(
  () => import("./pages/bazardeposit/PrintBazarDeposits")
);
const PrintEmployeeKpis = lazy(
  () => import("./pages/employee-kpi/PrintEmployeeKpis")
);
const PrintIncrements = lazy(() => import("./pages/increment/PrintIncrements"));
const PrintPayrolls = lazy(() => import("./pages/payroll/PrintPayrolls"));
const OldPrintPayrolls = lazy(
  () => import("./pages/oldPayroll/OldPrintPayrolls")
);
const PrintBazs = lazy(() => import("./pages/bazar/PrintBazs"));
const PrintBazDetails = lazy(() => import("./pages/bazar/PrintBazDetails"));
const PrintEmpDetails = lazy(() => import("./pages/employees/PrintEmpDetails"));
const PrintPayDetails = lazy(() => import("./pages/payroll/PrintPayDetails"));
const OldPrintPayDetails = lazy(
  () => import("./pages/oldPayroll/OldPrintPayDetails")
);
const PrintLeaves = lazy(() => import("./pages/leave/PrintLeaves"));
const PrintGuests = lazy(() => import("./pages/guest/PrintGuests"));
const PermissionsIndex = lazy(
  () => import("./pages/permissions/PermissionsIndex")
);
const Roles = lazy(() => import("./pages/roles/RolesIndex"));
const PrintRoleDetails = lazy(() => import("./pages/roles/PrintRoleDetails"));
const UsersIndex = lazy(() => import("./pages/users/UsersIndex"));
const CreateUser = lazy(() => import("./pages/users/CreateUser"));
const UpdateUser = lazy(() => import("./pages/users/UpdateUser"));
const PrintUser = lazy(() => import("./pages/users/PrintUser"));

const CandidateForm = lazy(() => import("./pages/candidate/CandidateForm"));
const UpdateCandidate = lazy(() => import("./pages/candidate/UpdateCandidate"));
const UserDetails = lazy(() => import("./pages/users/UserDetails"));
const RoleUpdate = lazy(() => import("./pages/roles/RoleUpdate"));
const CreateRole = lazy(() => import("./pages/roles/CreateRole"));
const RoleDetails = lazy(() => import("./pages/roles/RoleDetails"));
const UserActivityIndex = lazy(
  () => import("./pages/user-activity/UserActivityIndex")
);
const KPIQuestionIndex = lazy(
  () => import("./pages/kpi-questions/KPIQuestionIndex")
);
const QuestionFormPage = lazy(
  () => import("./pages/kpi-questions/QuestionFormPage")
);
const QuestionDetailsPage = lazy(
  () => import("./pages/kpi-questions/QuestionDetailsPage")
);
const TakeAssessment = lazy(
  () => import("./pages/assessment-result/TakeAssessment")
);
const BankListIndex = lazy(() => import("./pages/bank-list/BankListIndex"));
const BankListForm = lazy(() => import("./pages/bank-list/BankListForm"));
const BankListDetails = lazy(() => import("./pages/bank-list/BankListDetails"));
const PrintBankList = lazy(() => import("./pages/bank-list/PrintBankList"));
const LoanPaymentIndex = lazy(
  () => import("./pages/pay-loan/LoanPaymentIndex")
);
const PaymentFormPage = lazy(() => import("./pages/pay-loan/PaymentFormPage"));
const PaymentDetailsPage = lazy(
  () => import("./pages/pay-loan/PaymentDetailsPage")
);
const PrintLoanPayment = lazy(
  () => import("./pages/pay-loan/PrintLoanPayment")
);
const PrintMeals = lazy(() => import("@/pages/meal/PrintMeals"));
const PrintMealDetails = lazy(() => import("@/pages/meal/PrintMealDetails"));
const PrintMealSummary = lazy(() => import("@/pages/meal/PrintMealSummary"));
const PrintMealCostSummary = lazy(
  () => import("@/pages/meal/PrintMealCostSummary")
);
const AssessmentResultIndex = lazy(
  () => import("./pages/assessment-result/AssessmentResultIndex")
);
const AsmntResultDetails = lazy(
  () => import("./pages/assessment-result/AsmntResultDetails")
);
const AsmntResUpdate = lazy(
  () => import("./pages/assessment-result/AsmntResUpdate")
);
const KPIAssessmentIndex = lazy(
  () => import("./pages/kpi-assessment/KPIAssessmentIndex")
);
const AssessmentFormPage = lazy(
  () => import("./pages/kpi-assessment/AssessmentFormPage")
);
const AssessmentDetailsPage = lazy(
  () => import("./pages/kpi-assessment/AssessmentDetailsPage")
);
const GeneratePayroll = lazy(() => import("./pages/payroll/GeneratePayroll"));
const OldGeneratePayroll = lazy(
  () => import("./pages/oldPayroll/OldGeneratePayroll")
);
const PrintAttendance = lazy(
  () => import("./pages/attendance/PrintAttendance")
);
const PayrollSummaries = lazy(() => import("./pages/payroll/PayrollSummaries"));
const OldPayrollSummaries = lazy(
  () => import("./pages/oldPayroll/OldPayrollSummaries")
);
const PrintPayrollSummaries = lazy(
  () => import("./pages/payroll/PrintPayrollSummaries")
);
const OldPrintPayrollSummaries = lazy(
  () => import("./pages/oldPayroll/OldPrintPayrollSummaries")
);
const ViewPayrollTable = lazy(() => import("./pages/payroll/ViewPayrollTable"));
const OldViewPayrollTable = lazy(
  () => import("./pages/oldPayroll/OldViewPayrollTable")
);
const PrintPayrollSummariesDetails = lazy(
  () => import("./pages/payroll/PrintPayrollSummariesDetails")
);
const OldPrintPayrollSummariesDetails = lazy(
  () => import("./pages/oldPayroll/OldPrintPayrollSummariesDetails")
);
const UpdatePayrolls = lazy(() => import("./pages/payroll/UpdatePayrolls"));
const OldUpdatePayrolls = lazy(
  () => import("./pages/oldPayroll/OldUpdatePayrolls")
);
const OldPrintPayrollGenerate = lazy(
  () => import("./pages/oldPayroll/OldPrintPayrollGenerate")
);
const EmployeeFacilityFormVertical = lazy(
  () => import("./pages/employee-facility/EmployeeFacilityFormVertical")
);
const BazarCostReport = lazy(() => import("./pages/bazar/BazarCostReport"));
const PrintEmpFacilityDetails = lazy(
  () => import("./pages/employee-facility/PrintEmpFacilityDetails")
);
const EmployeeMealTrack = lazy(() => import("@/pages/meal/EmployeeMealTrack"));
const PrintEmployeeMealTrack = lazy(
  () => import("@/pages/meal/PrintEmployeeMealTrack")
);

const SectorMealSummary = lazy(() => import("@/pages/meal/SectorMealSummary"));
const MealCostSummary = lazy(() => import("@/pages/meal/MealCostSummary"));
const PrintAttendanceDetails = lazy(
  () => import("./pages/attendance/PrintAttendanceDetails")
);
const PrintKpiQues = lazy(() => import("./pages/kpi-questions/PrintKpiQues"));
const PrintKpiAssessment = lazy(
  () => import("./pages/kpi-assessment/PrintKpiAssessment")
);
const PrintAssessmentResult = lazy(
  () => import("./pages/assessment-result/PrintAssessmentResult")
);
const PrintAssessmentResultDetails = lazy(
  () => import("./pages/assessment-result/PrintAssessmentResultDetails")
);
const PrintBazarCostReport = lazy(
  () => import("./pages/bazar/PrintBazarCostReport")
);
const PrintEmployeeFacLedger = lazy(
  () => import("./pages/facility-ledgers/PrintEmployeeFacLedger")
);
const LogActivityIndex = lazy(
  () => import("./pages/log-activity/LogActivityIndex")
);
const NoticeDetails = lazy(() => import("./pages/notice/NoticeDetails"));
const PrintNoticeDetails = lazy(
  () => import("./pages/notice/PrintNoticeDetails")
);
const ContractWorkerForm = lazy(
  () => import("./pages/contract-workers/ContractWorkerForm")
);
const ContractWorkerIndex = lazy(
  () => import("./pages/contract-workers/ContractWorkerIndex")
);
const ContractWorkerDetails = lazy(
  () => import("./pages/contract-workers/ContractWorkerDetails")
);
const PrintContractWorkerDetails = lazy(
  () => import("./pages/contract-workers/PrintContractWorkerDetails")
);
const PrintContractualWorker = lazy(
  () => import("./pages/contract-workers/PrintContractualWorker")
);
const CreateWorkerAttendance = lazy(
  () => import("./pages/contractual-worker-attendance/CreateWorkerAttendance")
);
const WorkerAttendanceDetails = lazy(
  () => import("./pages/contractual-worker-attendance/WorkerAttendanceDetails")
);
const UpdateWorkerAttendance = lazy(
  () => import("./pages/contractual-worker-attendance/UpdateWorkerAttendance")
);
const WorkerAttendanceIndex = lazy(
  () => import("./pages/contractual-worker-attendance/WorkerAttendanceIndex")
);
const PrintContractualWorkerAttendance = lazy(
  () =>
    import("./pages/contractual-worker-attendance/PrintContractualWorkerAttendance")
);
const PrintWorkerAttendanceDetails = lazy(
  () =>
    import("./pages/contractual-worker-attendance/PrintWorkerAttendanceDetails")
);
const GenerateWorkerPayment = lazy(
  () => import("./pages/worker-payment/GenerateWorkerPayment")
);
const PrintGenerateWorkerPayment = lazy(
  () => import("./pages/worker-payment/PrintGenerateWorkerPayment")
);
const ContractualPaymentsIndex = lazy(
  () => import("./pages/contractual-payments/ContractualPaymentsIndex")
);
const PrintContractualPayment = lazy(
  () => import("./pages/contractual-payments/PrintContractualPayment")
);
const ContractualPaymentDetails = lazy(
  () => import("./pages/contractual-payments/ContractualPaymentDetails")
);
const PrintContractualPaymentDetails = lazy(
  () => import("./pages/contractual-payments/PrintContractualPaymentDetails")
);
const PrintUserActivity = lazy(
  () => import("./pages/user-activity/PrintUserActivity")
);
const PrintLogActivity = lazy(
  () => import("./pages/log-activity/PrintLogActivity")
);
const PrintPayrollGenerate = lazy(
  () => import("./pages/payroll/PrintPayrollGenerate")
);
const CloseProvidentFund = lazy(
  () => import("./pages/provident-fund/CloseProvidentFund")
);
const EmployeeAttendanceTrack = lazy(
  () => import("./pages/attendance/EmployeeAttendanceTrack")
);
const SingleEmployeeAttendanceDetails = lazy(
  () => import("./pages/attendance/SingleEmployeeAttendanceDetails")
);
const AttendanceHistoryReport = lazy(
  () => import("./pages/attendance/AttendanceHistoryReport")
);
const IndividualMealUpdate = lazy(
  () => import("@/pages/meal/IndividualMealUpdate")
);
const PunishmentIndex = lazy(
  () => import("./pages/punishment/PunishmentIndex")
);
const PunishmentForm = lazy(() => import("./pages/punishment/PunishmentForm"));
const PunishmentDetails = lazy(
  () => import("./pages/punishment/PunishmentDetails")
);
const PrintPunishment = lazy(
  () => import("./pages/punishment/PrintPunishment")
);
const GetAttendanceSummery = lazy(
  () => import("./pages/attendance/GetAttendanceSummery")
);
const PrintEmployeeAttCount = lazy(
  () => import("./pages/attendance/PrintEmployeeAttCount")
);
const Bonus = lazy(() => import("./pages/bonus/Bonus"));
const BonusIndex = lazy(() => import("./pages/bonus/BonusIndex"));
const BonusSummaries = lazy(() => import("./pages/bonus/BonusSummaries"));
const BonusSumView = lazy(() => import("./pages/bonus/BonusSumView"));
const PrintBonus = lazy(() => import("./pages/bonus/PrintBonus"));
const PrintBonusAdd = lazy(() => import("./pages/bonus/PrintBonusAdd"));
const PrintBonusSummaries = lazy(
  () => import("./pages/bonus/PrintBonusSummaries")
);
const PrintBonusSummariesDetails = lazy(
  () => import("./pages/bonus/PrintBonusSummariesDetails")
);
const BankPayrollSummaries = lazy(
  () => import("./pages/payroll/BankPayrollSummaries")
);
const OldBankPayrollSummaries = lazy(
  () => import("./pages/oldPayroll/OldBankPayrollSummaries")
);
const PrintBankPayrollSummaries = lazy(
  () => import("./pages/payroll/PrintBankPayrollSummaries")
);
const OldPrintBankPayrollSummaries = lazy(
  () => import("./pages/oldPayroll/OldPrintBankPayrollSummaries")
);
// import AuthService from './services/AuthService'; // Import AuthService
const GuestMealSummery = lazy(() => import("@/pages/meal/GuestMealSummery"));
const PrintGuestMealSummery = lazy(
  () => import("@/pages/meal/PrintGuestMealSummery")
);
//
const AllAttendanceSummary = lazy(
  () => import("./pages/attendance/AllAttendanceSummary")
);
const PrintAllAttendanceSummary = lazy(
  () => import("./pages/attendance/PrintAllAttendanceSummary")
);
const AttendanceRequestsPage = lazy(
  () => import("./pages/attendance-ops/AttendanceRequestsPage")
);
const AttendanceSupervisorAssignmentsPage = lazy(
  () => import("./pages/attendance-ops/AttendanceSupervisorAssignmentsPage")
);
const AttendanceDevicesPage = lazy(
  () => import("./pages/attendance-ops/AttendanceDevicesPage")
);
const RegisteredAndroidFacesPage = lazy(
  () => import("./pages/attendance-ops/RegisteredAndroidFacesPage")
);
//New leave management
const NewLeavePolicyIndex = lazy(
  () => import("./pages/new-leave-policy/NewLeavePolicyIndex")
);
const NewLeavePolicyFormPage = lazy(
  () => import("./pages/new-leave-policy/NewLeavePolicyFormPage")
);
const NewLeavePolicyDetails = lazy(
  () => import("./pages/new-leave-policy/NewLeavePolicyDetails")
);
const NewLeaveStockIndex = lazy(
  () => import("./pages/new-leave-stock/NewLeaveStockIndex")
);
const NewLeaveStockPrint = lazy(
  () => import("./pages/new-leave-stock/NewLeaveStockPrint")
);
const NewLeaveLedgerIndex = lazy(
  () => import("./pages/new-leave-ledger/NewLeaveLedgerIndex")
);
const NewLeaveLedgerPrint = lazy(
  () => import("./pages/new-leave-ledger/NewLeaveLedgerPrint")
);
const NewLeaveAdjustmentFormPage = lazy(
  () => import("./pages/new-leave-adjustment/NewLeaveAdjustmentFormPage")
);
const NewLeaveAdjustmentDetails = lazy(
  () => import("./pages/new-leave-adjustment/NewLeaveAdjustmentDetails")
);
const NewLeaveAdjustmentIndex = lazy(
  () => import("./pages/new-leave-adjustment/NewLeaveAdjustmentIndex")
);
const NewLeaveAdjustmentPrint = lazy(
  () => import("./pages/new-leave-adjustment/NewLeaveAdjustmentPrint")
);
const IncrementProbation = lazy(
  () => import("./pages/increment/IncrementProbation")
);
const PrintProbationIncrements = lazy(
  () => import("./pages/increment/PrintProbationIncrements")
);

const KPIQuestionWiseReport = lazy(
  () => import("./pages/kpi-assessment-report/KPIQuestionWiseReport")
);
const PerformanceQuestionWiseReport = lazy(
  () => import("./pages/kpi-assessment-report/PerformanceQuestionWiseReport")
);
const PrintKPIQuestionWiseReport = lazy(
  () => import("./pages/kpi-assessment-report/PrintKPIQuestionWiseReport")
);
const PrintPerformanceQuestionWiseReport = lazy(
  () =>
    import("./pages/kpi-assessment-report/PrintPerformanceQuestionWiseReport")
);

function App() {
  // const navigate = useNavigate();
  // const authService = new AuthService();

  // // Token expiration check on app load and every minute
  // useEffect(() => {
  //   const checkTokenValidity = () => {
  //     const isValidToken = authService.validateToken();
  //     if (!isValidToken) {
  //       // Token is invalid or expired, redirect to login
  //       navigate('/');
  //     }
  //   };

  //   // Run the check immediately on app load
  //   checkTokenValidity();

  //   // Set up an interval to check token validity every minute
  //   const interval = setInterval(() => {
  //     checkTokenValidity();
  //   }, 15 * 1000); // Check every 15 seconds

  //   // Cleanup the interval when the component unmounts
  //   return () => clearInterval(interval);
  // }, [navigate]);
  const navigate = useNavigate();

  // Token expiration check on app load
  useEffect(() => {
    const authService = new AuthService();
    const isValidToken = authService.validateToken();

    if (!isValidToken) {
      // If token is invalid or expired, redirect to login
      // navigate('/login');
    }
  }, [navigate]);
  return (
    <main className="App  relative">
      <Routes>
        <Route path="/zkteco/dashboard" element={<ZktecoDashboard />} />
        <Route path="/zkteco/register-user" element={<ZktecoRegisterUser />} />
        <Route path="/" element={<AuthLayout />}>
          <Route path="/" element={<Login />} />
          <Route path="/login2" element={<Login2 />} />
          <Route path="/login3" element={<Login3 />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register2" element={<Register2 />} />
          <Route path="/register3" element={<Register3 />} />
          <Route path="/forgot-password" element={<ForgotPass />} />
          <Route path="/forgot-password2" element={<ForgotPass2 />} />
          <Route path="/forgot-password3" element={<ForgotPass3 />} />
          <Route path="/lock-screen" element={<LockScreen />} />
          <Route path="/lock-screen2" element={<LockScreen2 />} />
          <Route path="/lock-screen3" element={<LockScreen3 />} />
        </Route>
        <Route path="/_print/*" element={<PrintLayout />}>
          <Route path="employees" element={<PrintEmployees />} />
          <Route path="messdeposit" element={<PrintMessDeposits />} />
          <Route path="candidate" element={<PrintCandidates />} />
          <Route path="notice" element={<PrintNotices />} />
          <Route path="loan" element={<PrintLoans />} />
          <Route path="empfacility" element={<PrintEmployeeFacilities />} />
          <Route
            path="circular"
            element={<Navigate to="/circulars" replace />}
          />
          <Route path="interview" element={<PrintInterviews />} />
          <Route path="bazardeposit" element={<PrintBazarDeposits />} />
          <Route path="empkpi" element={<PrintEmployeeKpis />} />
          <Route path="increment" element={<PrintIncrements />} />
          <Route
            path="probation-increment-print"
            element={<PrintProbationIncrements />}
          />
          <Route
            path="kpi-assessment-print"
            element={<PrintKPIQuestionWiseReport />}
          />
          <Route
            path="performance-assessment-print"
            element={<PrintPerformanceQuestionWiseReport />}
          />
          <Route path="payroll" element={<PrintPayrolls />} />
          <Route path="old-payroll-print" element={<OldPrintPayrolls />} />
          <Route
            path="payrollgenerateprint"
            element={<PrintPayrollGenerate />}
          />
          <Route
            path="old-payrollgenerateprint"
            element={<OldPrintPayrollGenerate />}
          />
          <Route
            path="w-payment-generate-print"
            element={<PrintGenerateWorkerPayment />}
          />
          <Route path="bonus-index-print" element={<PrintBonus />} />
          <Route path="bonus-add-print" element={<PrintBonusAdd />} />
          <Route path="bonus-sum-print" element={<PrintBonusSummaries />} />
          <Route
            path="bonus-sum-details-print"
            element={<PrintBonusSummariesDetails />}
          />
          <Route path="bazar" element={<PrintBazs />} />
          {/* Define id like this */}
          <Route path="bazd/:id" element={<PrintBazDetails />} />
          <Route path="empd/:id" element={<PrintEmpDetails />} />
          <Route
            path="c-w-d-print/:id"
            element={<PrintContractWorkerDetails />}
          />
          <Route path="payd/:id" element={<PrintPayDetails />} />
          <Route path="old-payd/:id" element={<OldPrintPayDetails />} />
          <Route
            path="noticedetailsprint/:id"
            element={<PrintNoticeDetails />}
          />
          <Route path="roledetailsprint/:id" element={<PrintRoleDetails />} />
          <Route path="leaves" element={<PrintLeaves />} />
          <Route path="guest" element={<PrintGuests />} />
          <Route path="payrollsummp" element={<PrintPayrollSummaries />} />
          <Route
            path="old-payrollsummp"
            element={<OldPrintPayrollSummaries />}
          />
          <Route
            path="viewpaysumprintd"
            element={<PrintPayrollSummariesDetails />}
          />
          <Route
            path="old-viewpaysumprintd"
            element={<OldPrintPayrollSummariesDetails />}
          />
          <Route path="cworkerprint" element={<PrintContractualWorker />} />
          <Route
            path="cworkerattendanceprint"
            element={<PrintContractualWorkerAttendance />}
          />
          <Route path="payd/:id" element={<PrintPayDetails />} />
          <Route
            path="cworkerattendancedetailsp/:id"
            element={<PrintWorkerAttendanceDetails />}
          />
          <Route
            path="c-w-payment-print"
            element={<PrintContractualPayment />}
          />
          <Route
            path="cpaymentdetailsp/:id"
            element={<PrintContractualPaymentDetails />}
          />
          <Route path="userprint" element={<PrintUser />} />

          <Route path="banklp" element={<PrintBankList />} />
          <Route path="loanpay" element={<PrintLoanPayment />} />
          <Route path="mealp" element={<PrintMeals />} />
          <Route path="meald/:id" element={<PrintMealDetails />} />
          <Route path="costreportp" element={<PrintBazarCostReport />} />
          <Route path="transferp" element={<PrintEmpTransfer />} />
          <Route path="pfundp" element={<PrintPFund />} />
          <Route path="terminationp" element={<PrintTermination />} />
          <Route path="useraprint" element={<PrintUserActivity />} />
          <Route path="logaprint" element={<PrintLogActivity />} />

          <Route
            path="empfacilityprintd/:id"
            element={<PrintEmpFacilityDetails />}
          />
          <Route path="attendances" element={<PrintAttendance />} />
          <Route path="att-sum-print" element={<PrintSectorAttSummary />} />
          <Route
            path="att-emp-count-print"
            element={<PrintEmployeeAttCount />}
          />
          <Route
            path="pay-bank-sum-print"
            element={<PrintBankPayrollSummaries />}
          />
          <Route
            path="old-pay-bank-sum-print"
            element={<OldPrintBankPayrollSummaries />}
          />
          <Route path="meal-sum-print" element={<PrintMealSummary />} />
          <Route
            path="meal-cost-sum-print"
            element={<PrintMealCostSummary />}
          />

          <Route
            path="emp-meal-track-print"
            element={<PrintEmployeeMealTrack />}
          />

          <Route
            path="attendanceprintd/:id"
            element={<PrintAttendanceDetails />}
          />
          <Route
            path="assessresultprintd/:id"
            element={<PrintAssessmentResultDetails />}
          />
          <Route path="kpiquesp" element={<PrintKpiQues />} />
          <Route path="kpiassessp" element={<PrintKpiAssessment />} />
          <Route path="assessresp" element={<PrintAssessmentResult />} />
          <Route path="facledgerp" element={<PrintEmployeeFacLedger />} />
          <Route path="punishment-print" element={<PrintPunishment />} />
          <Route
            path="guest-meal-view-print"
            element={<PrintGuestMealSummery />}
          />
          {/*  */}
          <Route
            path="all-att-sum-print"
            element={<PrintAllAttendanceSummary />}
          />
          {/* new leave management */}
          <Route
            path="new-leave-stock-print"
            element={<NewLeaveStockPrint />}
          />
          <Route
            path="new-leave-ledger-print"
            element={<NewLeaveLedgerPrint />}
          />
          <Route
            path="new-leave-adj-print"
            element={<NewLeaveAdjustmentPrint />}
          />
        </Route>
        <Route
          path="/*"
          element={
            <NotificationProvider>
              <Layout />
            </NotificationProvider>
          }
        >
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="ecommerce" element={<Ecommerce />} />
          <Route path="crm" element={<CrmPage />} />
          <Route path="project" element={<ProjectPage />} />
          <Route path="banking" element={<BankingPage />} />
          {/* App pages */}
          <Route path="todo" element={<TodoPage />} />
          <Route path="email" element={<EmailPage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="projects" element={<ProjectPostPage />} />
          <Route path={"projects/:id"} element={<ProjectDetailsPage />} />
          <Route path="project-details" element={<ProjectDetailsPage />} />
          <Route path="kanban" element={<KanbanPage />} />
          <Route path="calender" element={<CalenderPage />} />
          {/* Components pages */}
          <Route path="button" element={<Button />} />
          <Route path="dropdown" element={<Dropdown />} />
          <Route path="badges" element={<Badges />} />
          <Route path="colors" element={<Colors />} />
          <Route path="typography" element={<Typography />} />
          <Route path="alert" element={<Alert />} />
          <Route path="progress-bar" element={<Progressbar />} />
          <Route path="card" element={<Card />} />
          <Route path="image" element={<Image />} />
          <Route path="Placeholder" element={<Placeholder />} />
          <Route path="tooltip-popover" element={<Tooltip />} />
          <Route path="modal" element={<Modal />} />
          <Route path="carousel" element={<Carousel />} />
          <Route path="Paginations" element={<Pagination />} />
          <Route path="tab-accordion" element={<TabsAc />} />
          <Route path="video" element={<Video />} />
          <Route path="input" element={<InputPage />} />
          <Route path="textarea" element={<TextareaPage />} />
          <Route path="checkbox" element={<CheckboxPage />} />
          <Route path="radio-button" element={<RadioPage />} />
          <Route path="switch" element={<SwitchPage />} />
          <Route path="input-group" element={<InputGroupPage />} />
          <Route path="input-layout" element={<InputlayoutPage />} />
          <Route path="input-mask" element={<InputMask />} />
          <Route path="form-validation" element={<FormValidation />} />
          <Route path="file-input" element={<FileInput />} />
          <Route path="form-repeater" element={<FormRepeater />} />
          <Route path="form-wizard" element={<FormWizard />} />
          <Route path="select" element={<SelectPage />} />
          <Route path="date-time-picker" element={<Flatpicker />} />
          <Route path="appex-chart" element={<AppexChartPage />} />
          <Route path="chartjs" element={<ChartJs />} />
          <Route path="recharts" element={<Recharts />} />
          <Route path="map" element={<MapPage />} />
          <Route path="table-basic" element={<BasicTablePage />} />
          <Route path="react-table" element={<TanstackTable />} />
          <Route path="invoice" element={<InvoicePage />} />
          <Route path="invoice-add" element={<InvoiceAddPage />} />
          <Route path="invoice-preview" element={<InvoicePreviewPage />} />
          <Route path="invoice-edit" element={<InvoiceEditPage />} />
          <Route path="pricing" element={<PricingPage />} />
          <Route path="blank-page" element={<BlankPage />} />
          <Route path="blog" element={<BlogPage />} />
          <Route path="blog-details" element={<BlogDetailsPage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="settings" element={<Settings />} />
          <Route path="profile" element={<Profile />} />
          <Route path="basic" element={<BasicWidget />} />
          <Route path="statistic" element={<StatisticWidget />} />
          <Route path="icons" element={<IconPage />} />
          <Route path="notifications" element={<NotificationPage />} />
          <Route path="notifications/rules" element={<NotificationRulesPage />} />
          <Route path="changelog" element={<ChangelogPage />} />

          <Route path="products" element={<EcommercePage />} />
          <Route path="products/:id" element={<ProductDetails />} />
          <Route path="cart" element={<Cart />} />
          <Route path="wishlist" element={<Wishlist />} />
          <Route path="orders" element={<Orders />} />
          <Route path="order-details" element={<OrderDetails />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="add-product" element={<AddProduct />} />
          <Route path="edit-product" element={<EditProduct />} />
          <Route path="customers" element={<Customers />} />
          <Route path="sellers" element={<Sellers />} />
          <Route path="invoice-ecommerce" element={<InvoiceEPage />} />
          {/* PPHL ERP pages */}
          <Route path="companies" element={<CompanyIndex />} />
          <Route path="company-create" element={<CompanyFormPage />} />
          <Route path="company-edit/:id" element={<CompanyFormPage />} />
          <Route path="company-details/:id" element={<CompanyDetailsPage />} />
          <Route path="sms" element={<SMSIndex />} />
          <Route path="sms-send" element={<SMSSend />} />
          <Route path="sectors" element={<SectorIndex />} />
          <Route path="sector-create" element={<SectorFormPage />} />
          <Route path="sector-edit/:id" element={<SectorFormPage />} />
          <Route path="sector-details/:id" element={<SectorDetailsPage />} />
          <Route path="departments" element={<DepartmentIndex />} />
          <Route path="department-create" element={<DepartmentFormPage />} />
          <Route path="department-edit/:id" element={<DepartmentFormPage />} />
          <Route
            path="department-details/:id"
            element={<DepartmentDetailsPage />}
          />
          <Route path="designations" element={<DesignationIndex />} />
          <Route path="designation-create" element={<DesignationFormPage />} />
          <Route
            path="designation-edit/:id"
            element={<DesignationFormPage />}
          />
          <Route
            path="designation-details/:id"
            element={<DesignationDetailsPage />}
          />

          <Route path="circulars" element={<CircularIndex />} />
          <Route path="circular-create" element={<CircularForm />} />
          <Route path="update-circular/:id" element={<UpdateCircular />} />
          <Route path="circular-details/:id" element={<CircularDetails />} />

          <Route path="shifts" element={<ShiftsIndex />} />
          <Route path="shift-create" element={<ShiftFormPage />} />
          <Route path="shift-edit/:id" element={<ShiftFormPage />} />
          <Route path="shift-details/:id" element={<ShiftDetailsPage />} />
          <Route path="employees" element={<EmployeesIndex />} />
          <Route path="employee-create" element={<EmployeeForm />} />
          <Route path="update-employee/:id" element={<EmployeeUpdate />} />
          <Route path="employee-details/:id" element={<EmployeeDetails />} />

          <Route path="leaves" element={<LeaveIndex />} />
          <Route path="leave-create" element={<LeaveForm />} />
          <Route path="leave-edit/:id" element={<LeaveForm />} />
          <Route path="leave-details/:id" element={<LeaveDetailsPage />} />
          <Route path="leave-types" element={<LeaveTypeIndex />} />
          <Route path="leave-type-create" element={<LeaveTypeFormPage />} />
          <Route path="leave-type-edit/:id" element={<LeaveTypeFormPage />} />
          <Route
            path="leave-type-details/:id"
            element={<LeaveTypeDetailsPage />}
          />
          <Route path="messdeposit" element={<MessDepositIndex />} />
          <Route path="messdeposit-create" element={<MessDepositFormPage />} />
          <Route
            path="messdeposit-update/:id"
            element={<MessDepositFormPage />}
          />
          <Route
            path="messdeposit-details/:id"
            element={<MessDepositDetailsPage />}
          />
          <Route path="bazardeposit" element={<BazarDepositIndex />} />
          <Route
            path="bazardeposit-create"
            element={<BazarDepositFormPage />}
          />
          <Route
            path="bazardeposit-update/:id"
            element={<BazarDepositFormPage />}
          />
          <Route
            path="bazardeposit-details/:id"
            element={<BazarDepositDetailsPage />}
          />
          <Route path="bazar" element={<BazarIndex />} />
          <Route path="bazar-details/:id" element={<BazarDetailsPage />} />
          <Route path="bazar-create" element={<BazarForm />} />
          <Route path="bazar-update/:id" element={<BazarUpdate />} />
          <Route path="interview-update/:id" element={<InterviewUpdate />} />
          <Route path="interview-details/:id" element={<InterviewDetails />} />
          <Route path="bazaritem" element={<BazarItemIndex />} />
          <Route path="bazaritem-create" element={<BazarItemFormPage />} />
          <Route path="bazaritem-update/:id" element={<BazarItemFormPage />} />
          <Route
            path="bazaritem-details/:id"
            element={<BazarItemDetailsPage />}
          />
          <Route path="attendance" element={<AttendanceIndex />} />
          <Route
            path="attendance-requests"
            element={<AttendanceRequestsPage />}
          />
          <Route
            path="attendance-supervisors"
            element={<AttendanceSupervisorAssignmentsPage />}
          />
          <Route
            path="attendance-devices"
            element={<AttendanceDevicesPage />}
          />
          <Route
            path="registered-android-faces"
            element={<RegisteredAndroidFacesPage />}
          />
          <Route path="attendance/:id/update" element={<AttendanceUpdate />} />
          <Route
            path="employee-attendance-track"
            element={<EmployeeAttendanceTrack />}
          />
          <Route
            path="single-employee-attendance-details"
            element={<SingleEmployeeAttendanceDetails />}
          />
          <Route
            path="attendance-history-report"
            element={<AttendanceHistoryReport />}
          />
          <Route
            path="attendance/:id/details"
            element={<AttendanceDetails />}
          />
          <Route path="attendance-write" element={<AttendanceWrite />} />
          <Route
            path="employee-transfer-create"
            element={<EmployeeTransferForm />}
          />
          <Route
            path="employee-transfer-edit/:id"
            element={<EmployeeTransferForm />}
          />
          <Route
            path="employee-transfer-details/:id"
            element={<EmployeeTransferDetailsPage />}
          />
          <Route path="sector-att-summary" element={<SectorAttSummary />} />
          <Route path="get-att-summery" element={<GetAttendanceSummery />} />
          <Route path="holiday" element={<HolidayIndex />} />
          <Route path="holiday-create" element={<HolidayForm />} />
          <Route path="holiday-edit/:id" element={<HolidayForm />} />
          <Route path="holiday-details/:id" element={<HolidayDetails />} />

          <Route
            path="employee-transfers"
            element={<EmployeeTransferIndex />}
          />
          <Route path="employee-facility" element={<EmployeeFacilityIndex />} />
          <Route
            path="employee-facility-details/:id"
            element={<EmployeeFacilityDetails />}
          />
          <Route
            path="employee-facility-create"
            element={<EmployeeFacilityFormVertical />}
          />
          <Route
            path="update-employee-facility/:id"
            element={<UpdateEmpFac />}
          />
          <Route path="bonus" element={<Bonus />} />
          <Route path="bonus-index" element={<BonusIndex />} />
          <Route path="bonus-summaries" element={<BonusSummaries />} />
          <Route path="bonus-sum-view" element={<BonusSumView />} />

          <Route path="employee-kpi" element={<EmployeeKpiIndex />} />
          <Route path="employee-kpi-create" element={<EmployeeKpiForm />} />
          <Route
            path="update-employee-kpi/:id"
            element={<UpdateEmployeeKpi />}
          />
          <Route path="empkpi-details/:id" element={<EmployeeKpiDetails />} />
          <Route path="payroll" element={<PayrollIndex />} />
          <Route path="old-payroll" element={<OldPayrollIndex />} />
          <Route path="payroll-create" element={<PayrollForm />} />
          <Route path="old-payroll-create" element={<OldPayrollForm />} />
          <Route path="update-payroll/:id" element={<UpdatePayroll />} />
          <Route
            path="old-update-payroll/:id"
            element={<OldUpdatePayroll />}
          />
          <Route path="payroll-details/:id" element={<PayrollDetails />} />
          <Route
            path="old-payroll-details/:id"
            element={<OldPayrollDetails />}
          />
          <Route path="guest" element={<GuestIndex />} />
          <Route path="guest-create" element={<GuestForm />} />
          <Route path="guest-edit/:id" element={<GuestForm />} />
          <Route path="guest-details/:id" element={<GuestDetails />} />
          <Route path="loan" element={<LoanIndex />} />
          <Route path="loan-create" element={<LoanFormPage />} />
          <Route path="loan-update/:id" element={<LoanFormPage />} />
          <Route path="loan-details/:id" element={<LoanDetailsPage />} />
          <Route path="increment" element={<IncrementIndex />} />
          <Route path="increment-create" element={<IncrementForm />} />
          <Route path="increment-edit/:id" element={<IncrementForm />} />
          <Route path="increment-details/:id" element={<IncrementDetails />} />
          <Route path="probation-increment" element={<IncrementProbation />} />

          <Route path="provident-fund" element={<ProvidentFundIndex />} />
          <Route
            path="provident-fund-withdraw"
            element={<ProvidentFundForm />}
          />
          <Route
            path="provident-fund-edit/:id"
            element={<ProvidentFundForm />}
          />
          <Route
            path="provident-fund-details/:id"
            element={<ProvidentFundDetails />}
          />
          <Route path="provident-fund-close" element={<CloseProvidentFund />} />
          <Route path="notice" element={<NoticeIndex />} />
          <Route path="notice-create" element={<NoticeForm />} />
          <Route path="notice-edit/:id" element={<NoticeForm />} />
          <Route path="notice-details/:id" element={<NoticeDetails />} />

          <Route path="hrsetting" element={<HrSettingIndex />} />
          <Route path="hrsetting-create" element={<HrSettingFormPage />} />
          <Route path="hrsetting-edit/:id" element={<HrSettingFormPage />} />
          <Route
            path="hrsetting-details/:id"
            element={<HrSettingDetailsPage />}
          />
          <Route path="guest" element={<GuestIndex />} />
          <Route path="loan" element={<LoanIndex />} />

          <Route path="candidate" element={<CandidateIndex />} />
          <Route
            path="candidate-details/:id"
            element={<CandidateDetailsPage />}
          />
          <Route path="candidate-create" element={<CandidateForm />} />
          <Route path="update-candidate/:id" element={<UpdateCandidate />} />
          <Route path="termination" element={<TerminationIndex />} />
          <Route path="termination-create" element={<TerminationForm />} />
          <Route path="termination-edit/:id" element={<TerminationForm />} />
          <Route
            path="termination-details/:id"
            element={<TerminationDetails />}
          />
          <Route path="interview" element={<InterviewIndex />} />
          <Route path="interview-create" element={<InterviewForm />} />
          <Route path="meals" element={<MealIndex />} />
          <Route path="create-meal" element={<CreateMeal />} />
          <Route path="update-meal/:id" element={<UpdateMeal />} />
          <Route path="view-meal/:id" element={<MealDetails />} />

          <Route path="emp-fac-ledger" element={<EmpFacLedger />} />
          <Route path="emp-fac-ledger/:id" element={<LedgerDetails />} />
          <Route path="permissions" element={<PermissionsIndex />} />
          <Route path="roles" element={<Roles />} />
          <Route path="roles/:id" element={<RoleDetails />} />
          <Route path="update-role/:id" element={<RoleUpdate />} />
          <Route path="create-role" element={<CreateRole />} />
          <Route path="users" element={<UsersIndex />} />
          <Route path="user-details/:id" element={<UserDetails />} />
          <Route path="create-user" element={<CreateUser />} />
          <Route path="update-user/:id" element={<UpdateUser />} />
          <Route path="user-activity" element={<UserActivityIndex />} />
          <Route path="log-activity" element={<LogActivityIndex />} />

          <Route path="kpi-questions" element={<KPIQuestionIndex />} />
          <Route path="kpi-questions-create" element={<QuestionFormPage />} />
          <Route
            path="kpi-questions-update/:id"
            element={<QuestionFormPage />}
          />
          <Route
            path="kpi-questions-details/:id"
            element={<QuestionDetailsPage />}
          />
          <Route path="kpi-assessments" element={<KPIAssessmentIndex />} />
          <Route
            path="kpi-assessments-create"
            element={<AssessmentFormPage />}
          />
          <Route
            path="kpi-assessments-update/:id"
            element={<AssessmentFormPage />}
          />
          <Route
            path="kpi-assessments-details/:id"
            element={<AssessmentDetailsPage />}
          />
          <Route path="asmnt-results" element={<AssessmentResultIndex />} />
          <Route path="asmnt-results-create" element={<TakeAssessment />} />
          <Route
            path="asmnt-results-details/:id"
            element={<AsmntResultDetails />}
          />
          <Route path="asmnt-results-update/:id" element={<AsmntResUpdate />} />
          <Route path="banklist" element={<BankListIndex />} />
          <Route path="banklist-create" element={<BankListForm />} />
          <Route path="banklist-edit/:id" element={<BankListForm />} />
          <Route path="banklist-details/:id" element={<BankListDetails />} />
          <Route path="payloan" element={<LoanPaymentIndex />} />
          <Route path="payloan-create" element={<PaymentFormPage />} />
          <Route path="payloan-update/:id" element={<PaymentFormPage />} />
          <Route path="payloan-details/:id" element={<PaymentDetailsPage />} />
          <Route path="generate-payroll" element={<GeneratePayroll />} />
          <Route path="old-generate-payroll" element={<OldGeneratePayroll />} />
          <Route path="payroll-summaries" element={<PayrollSummaries />} />
          <Route
            path="old-payroll-summaries"
            element={<OldPayrollSummaries />}
          />
          <Route
            path="bank-payroll-summaries"
            element={<BankPayrollSummaries />}
          />
          <Route
            path="old-bank-payroll-summaries"
            element={<OldBankPayrollSummaries />}
          />
          <Route path="payrolls-list" element={<ViewPayrollTable />} />
          <Route path="old-payrolls-list" element={<OldViewPayrollTable />} />
          <Route path="edit-payrolls" element={<UpdatePayrolls />} />
          <Route path="old-edit-payrolls" element={<OldUpdatePayrolls />} />
          <Route path="meal-cost-report" element={<BazarCostReport />} />
          <Route path="sector-meal-summary" element={<SectorMealSummary />} />
          <Route path="meal-cost-summary" element={<MealCostSummary />} />

          <Route path="employee-meal-track" element={<EmployeeMealTrack />} />
          <Route
            path="individual-meal-update"
            element={<IndividualMealUpdate />}
          />
          <Route path="contractual-workers" element={<ContractWorkerIndex />} />
          <Route
            path="contract-worker-create"
            element={<ContractWorkerForm />}
          />
          <Route
            path="contract-worker-edit/:id"
            element={<ContractWorkerForm />}
          />
          <Route
            path="contract-worker-details/:id"
            element={<ContractWorkerDetails />}
          />

          <Route
            path="worker-attendances"
            element={<WorkerAttendanceIndex />}
          />
          <Route
            path="worker-attendance-create"
            element={<CreateWorkerAttendance />}
          />
          <Route
            path="worker-attendance-details/:id"
            element={<WorkerAttendanceDetails />}
          />
          <Route
            path="worker-attendance-update/:id"
            element={<UpdateWorkerAttendance />}
          />

          <Route
            path="generate-worker-payment"
            element={<GenerateWorkerPayment />}
          />

          <Route
            path="contractual-payments"
            element={<ContractualPaymentsIndex />}
          />
          <Route
            path="contractual-payments-details/:id"
            element={<ContractualPaymentDetails />}
          />
          <Route path="punishments" element={<PunishmentIndex />} />
          <Route path="punishment-create" element={<PunishmentForm />} />
          <Route path="punishment-edit/:id" element={<PunishmentForm />} />
          <Route
            path="punishment-details/:id"
            element={<PunishmentDetails />}
          />
          <Route path="guest-meal-view" element={<GuestMealSummery />} />
          {/*  */}
          <Route
            path="total-attendance-summary"
            element={<AllAttendanceSummary />}
          />

          {/* new leave management */}
          <Route path="new-leave-policies" element={<NewLeavePolicyIndex />} />
          <Route path="new-lvp-create" element={<NewLeavePolicyFormPage />} />
          <Route
            path="new-lvp-details/:id"
            element={<NewLeavePolicyDetails />}
          />
          <Route path="new-leave-stock" element={<NewLeaveStockIndex />} />
          <Route path="new-leave-ledgers" element={<NewLeaveLedgerIndex />} />

          <Route
            path="new-leave-adjustments"
            element={<NewLeaveAdjustmentIndex />}
          />
          <Route
            path="new-leave-adjustment-create"
            element={<NewLeaveAdjustmentFormPage />}
          />
          <Route
            path="new-leave-adjustment-edit/:id"
            element={<NewLeaveAdjustmentFormPage />}
          />
          <Route
            path="new-leave-adjustment-details/:id"
            element={<NewLeaveAdjustmentDetails />}
          />

          {/* report  */}
          <Route path="kpi-wise-report" element={<KPIQuestionWiseReport />} />
          <Route
            path="performance-wise-report"
            element={<PerformanceQuestionWiseReport />}
          />

          <Route path="*" element={<Navigate to="/404" />} />
        </Route>
        <Route
          path="/404"
          element={
            <Suspense fallback={<Loading />}>
              <Error />
            </Suspense>
          }
        />
        <Route
          path="/coming-soon"
          element={
            <Suspense fallback={<Loading />}>
              <ComingSoonPage />
            </Suspense>
          }
        />
        <Route
          path="/under-construction"
          element={
            <Suspense fallback={<Loading />}>
              <UnderConstructionPage />
            </Suspense>
          }
        />
      </Routes>
    </main>
  );
}

const AppWithRouteLoading = () => (
  <Suspense fallback={<PageLoading fullscreen />}>
    <App />
  </Suspense>
);

export default AppWithRouteLoading;
