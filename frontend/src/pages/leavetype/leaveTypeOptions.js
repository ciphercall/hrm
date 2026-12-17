import CompanyService from "@/services/CompanyService";
export async function loadTypeOptions() {
  try {
    const rows = await new CompanyService().getAll();
    return {
      options: {
        companies: rows.map((row) => ({
          value: String(row.id),
          label: row.nameEn || row.name,
        })),
      },
      error: "",
    };
  } catch {
    return { options: {}, error: "Unable to load companies." };
  }
}
