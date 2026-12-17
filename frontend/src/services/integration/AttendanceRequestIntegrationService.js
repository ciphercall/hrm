import {
  integrationAuthHeaders,
  integrationGet,
  integrationPost,
} from "./IntegrationApiClient";

class AttendanceRequestIntegrationService {
  authOptions() {
    return { headers: integrationAuthHeaders() };
  }

  async getRequests(params = {}, config = {}) {
    return integrationGet("v1/attendance-requests", params, {
      ...this.authOptions(),
      signal: config.signal,
    });
  }

  async supervisorDecision(id, payload) {
    return integrationPost(
      `v1/attendance-requests/${id}/supervisor-decision`,
      payload,
      this.authOptions()
    );
  }

  async hrDecision(id, payload) {
    return integrationPost(
      `v1/attendance-requests/${id}/hr-decision`,
      payload,
      this.authOptions()
    );
  }
}

export default AttendanceRequestIntegrationService;
