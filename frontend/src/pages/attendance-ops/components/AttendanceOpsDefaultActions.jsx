import Icon from "@/components/ui/Icon";

// custom action renderer না থাকলে আগের default Edit ও View button দেখায়।
export default function AttendanceOpsDefaultActions() {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100 dark:border-amber-500/30 dark:text-amber-300 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 transition-colors"
      >
        <Icon
          icon="heroicons-outline:pencil-square"
          className="shrink-0 text-sm"
        />
        <span>Edit</span>
      </button>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 dark:border-blue-500/30 dark:text-blue-300 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 transition-colors"
      >
        <Icon icon="heroicons-outline:eye" className="shrink-0 text-sm" />
        <span>View</span>
      </button>
    </div>
  );
}
