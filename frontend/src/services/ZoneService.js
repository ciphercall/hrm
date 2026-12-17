import axios from "axios";

class ZoneService {
  async getAll() {
    try {
      const url = "https://sales.ciphercall.dev/api/get-zone";
      const res = await axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async options() {
    try {
      const list = await this.getAll();

      return (list || []).map((item) => ({
        value: item?.id,
        label: item?.zoneName || `Zone ${item?.id}`,
        zoneName: item?.zoneName,
        zonalInCharge: item?.zonalInCharge,
        districts: item?.districts || [],
      }));
    } catch (err) {
      throw err;
    }
  }
} 

export default ZoneService;
