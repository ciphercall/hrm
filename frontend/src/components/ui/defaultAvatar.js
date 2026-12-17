import maleAvatar from "@/assets/images/users/default-male-avatar.png";
import femaleAvatar from "@/assets/images/users/default-female-avatar.png";

export default function defaultAvatar(gender) {
  const normalized = String(gender || "")
    .trim()
    .toLowerCase();
  if (normalized === "female" || normalized === "f") return femaleAvatar;
  if (normalized === "male" || normalized === "m") return maleAvatar;
  return maleAvatar;
}
