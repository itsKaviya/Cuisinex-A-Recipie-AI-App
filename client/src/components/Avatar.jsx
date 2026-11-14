import { useEffect, useState } from "react";
import api from "../api";

export default function Avatar({ user, size = "h-11 w-11" }) {
  const [imageUrl, setImageUrl] = useState("");
  const [loadError, setLoadError] = useState("");
  const initial = user.profile?.displayName?.trim()?.[0] || user.email?.[0] || "?";

  useEffect(() => {
    let active = true;
    let objectUrl = "";

    if (!user.profile?.hasAvatar) {
      setImageUrl("");
      setLoadError("");
      return () => {
        active = false;
      };
    }

    api.get("/auth/avatar", { responseType: "blob" })
      .then(({ data }) => {
        objectUrl = URL.createObjectURL(data);
        if (active) {
          setImageUrl(objectUrl);
          setLoadError("");
        }
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => {
        if (active) {
          setImageUrl("");
          setLoadError("Profile photo could not be loaded");
        }
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [user.profile?.hasAvatar, user.profile?.avatarUpdatedAt]);

  return imageUrl ? (
    <img src={imageUrl} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span
      aria-label={loadError || (user.profile?.hasAvatar ? "Loading profile photo" : "No profile photo")}
      title={loadError}
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-basil/10 font-semibold uppercase text-basil`}
    >
      {initial}
    </span>
  );
}
