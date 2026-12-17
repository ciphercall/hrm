import ServiceBase from "./ServiceBase";

class PermissionService extends ServiceBase {
  async getAll() {
    try {
      const url = `${this.baseURL}/api/v1/get_permissions`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      throw new Error("Not implemented!");
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/store/permission`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/update_permission/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/delete_permission/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      throw new Error("Not implemented!");
    } catch (err) {
      throw err;
    }
  }

  groupByKey(permissions = []) {
    try {
      const splitPermissions = permissions.map((perm) => {
        const id = perm?.permissionId;
        const temp = perm?.permissionName?.split(".");
        const group = temp[0];
        const action = temp[1];

        return {
          id,
          group,
          action,
        };
      });

      const permissionsMap = {};

      splitPermissions.forEach((perm) => {
        if (!permissionsMap[perm.group]) {
          permissionsMap[perm.group] = [];
          permissionsMap[perm.group].push({
            label: perm.action,
            value: perm.id,
          });
        } else {
          permissionsMap[perm.group].push({
            label: perm.action,
            value: perm.id,
          });
        }
      });

      return permissionsMap;
    } catch (err) {
      throw err;
    }
  }

  mapToArray(map) {
    try {
      // const map = await this.groupByKey();

      let result = [];

      Object.keys(map).forEach((key) => {
        const temp = {
          header: key,
          actions: [...map[key]],
        };

        result.push(temp);
      });

      return result;
    } catch (err) {
      console.log(err);
      return [];
    }
  }

  async options() {
    try {
      const list = await this.getAll();
      const optList = list?.map((item) => ({
        value: item?.permissionId,
        label: item?.permissionName,
      }));
      return optList;
    } catch (err) {
      throw err;
    }
  }
}

export default PermissionService;
