let storedUserJson;
let storedUser;
const permissionSets = new WeakMap();

function readStoredUser() {
  const json = localStorage.getItem("user");
  if (json !== storedUserJson) {
    storedUserJson = json;
    storedUser = JSON.parse(json);
  }
  return storedUser;
}

function normalizedPermissions(permissions) {
  let result = permissionSets.get(permissions);
  if (!result) {
    result = new Set(
      permissions.map((permission) => permission?.toLowerCase())
    );
    permissionSets.set(permissions, result);
  }
  return result;
}

class AuthorizationService {
  constructor(user = readStoredUser()) {
    this.user = user;
    this.isAdmin =
      Boolean(parseInt(user?.isSuperAdmin)) || Boolean(parseInt(user?.isAdmin));
  }

  canRender(permissions = [], global = []) {
    if (this.isAdmin) return true;
    const allowed = normalizedPermissions(global);
    return permissions.every((permission) =>
      allowed.has(permission?.toLowerCase())
    );
  }

  canShow(permission) {
    if (this.isAdmin) return true;
    if (this.user?.permissions?.includes(permission)) return true;
  }

  hide(hideFor) {
    return hideFor === "!admin" ? !this.isAdmin : false;
  }
}

export default AuthorizationService;
