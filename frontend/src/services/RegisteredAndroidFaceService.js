import ServiceBase from "./ServiceBase";
export default class RegisteredAndroidFaceService extends ServiceBase {
  async list(config = {}) {
    const response = await this.axios.get(
      `${this.baseURL}/api/v1/attendance-devices/registered-faces`,
      { ...config, params: { limit: 200 } }
    );
    const rows = response?.data?.data;
    if (!Array.isArray(rows))
      throw new Error("Invalid Android face registry response.");
    return rows;
  }

  // Per-employee mobile biometric credentials (face + fingerprint) with the
  // methods each employee can currently sign in with.
  async getRegisteredBiometrics(config = {}) {
    const response = await this.axios.get(
      `${this.baseURL}/api/v1/attendance-devices/registered-biometrics`,
      config
    );
    const payload = response?.data;
    const records =
      payload?.records ?? payload?.data?.records ?? payload?.data ?? payload;
    if (!Array.isArray(records))
      throw new Error("Invalid registered biometrics response.");
    return records;
  }

  // Revokes a single mobile biometric credential; the reason is kept for audit.
  async revokeBiometric(credentialId, reason = "", config = {}) {
    const response = await this.axios.post(
      `${this.baseURL}/api/v1/attendance-devices/registered-biometrics/${credentialId}/revoke`,
      { reason },
      config
    );
    return response?.data ?? {};
  }
}
