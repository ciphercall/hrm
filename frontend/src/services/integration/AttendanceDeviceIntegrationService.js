import {
  integrationDelete,
  integrationGet,
  integrationPost,
} from "./IntegrationApiClient";

class AttendanceDeviceIntegrationService {
  async list(params = {}, config = {}) {
    return integrationGet("v1/attendance-devices", params, config);
  }

  async approve(id, { sectorId }) {
    return integrationPost(`v1/attendance-devices/${id}/approve`, { sectorId });
  }

  async reject(id) {
    return integrationPost(`v1/attendance-devices/${id}/reject`);
  }

  async remove(id) {
    return integrationDelete(`v1/attendance-devices/${id}`);
  }
}

export default AttendanceDeviceIntegrationService;
