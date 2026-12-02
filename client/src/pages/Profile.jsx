import { useEffect, useRef, useState } from "react";
import { useAuth } from "../AuthContext.jsx";
import api, { errorMessage } from "../api";
import Avatar from "../components/Avatar.jsx";

const profileFields = (profile = {}) => ({
  displayName: profile.displayName || "",
  about: profile.about || "",
  location: profile.location || "",
  favoriteCuisines: profile.favoriteCuisines || "",
  dietaryPreferences: profile.dietaryPreferences || "",
  healthConcerns: profile.healthConcerns || "",
});

async function prepareAvatar(file, cropPosition, zoom) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Choose a JPG, PNG, or WebP image.");
  if (file.size > 8 * 1024 * 1024)
    throw new Error("Choose an image smaller than 8 MB.");

  const image = await createImageBitmap(file);
  try {
    const baseSize = Math.min(image.width, image.height);
    const cropSize = baseSize / zoom;
    const baseX = (image.width - baseSize) * cropPosition.x / 100;
    const baseY = (image.height - baseSize) * cropPosition.y / 100;
    const cropX = Math.max(0, Math.min(image.width - cropSize, baseX + (baseSize - cropSize) / 2));
    const cropY = Math.max(0, Math.min(image.height - cropSize, baseY + (baseSize - cropSize) / 2));
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    canvas.getContext("2d").drawImage(image, cropX, cropY, cropSize, cropSize, 0, 0, canvas.width, canvas.height);
    const compressed = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!compressed) throw new Error("Could not prepare that photo. Try a different image.");
    if (compressed.size > 2 * 1024 * 1024)
      throw new Error("The photo is too large to upload. Try a smaller image.");
    return compressed;
  } finally {
    image.close();
  }
}

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState(() => profileFields(user.profile));
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [cropPosition, setCropPosition] = useState({ x: 50, y: 50 });
  const [cropZoom, setCropZoom] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const fileInput = useRef(null);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const updateField = (field) => (event) => {
    setProfile((current) => ({ ...current, [field]: event.target.value }));
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const { data } = await api.put("/auth/profile", profile);
      updateUser(data);
      setProfile(profileFields(data.profile));
      setMessage("Your profile has been updated.");
    } catch (e) {
      setError(errorMessage(e, "Could not save your profile"));
    } finally {
      setBusy(false);
    }
  };

  const selectPhoto = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setPhotoError("");
    setPhotoFile(null);
    setPreviewUrl("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setPhotoError("Choose an image smaller than 8 MB.");
      return;
    }
    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setCropPosition({ x: 50, y: 50 });
    setCropZoom(1);
  };

  const savePhoto = async () => {
    if (!photoFile) return;
    setPhotoBusy(true);
    setPhotoError("");
    setMessage("");
    try {
      const photo = await prepareAvatar(photoFile, cropPosition, cropZoom);
      const formData = new FormData();
      formData.append("avatar", photo, "profile.jpg");
      const { data } = await api.put("/auth/profile/avatar", formData);
      updateUser(data);
      setPhotoFile(null);
      setPreviewUrl("");
      setMessage("Your profile photo has been updated.");
    } catch (e) {
      setPhotoError(errorMessage(e, e.message || "Could not update your profile photo"));
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    setPhotoBusy(true);
    setPhotoError("");
    setMessage("");
    try {
      const { data } = await api.delete("/auth/profile/avatar");
      updateUser(data);
      setPhotoFile(null);
      setPreviewUrl("");
      setMessage("Your profile photo has been removed.");
    } catch (e) {
      setPhotoError(errorMessage(e, "Could not remove your profile photo"));
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato">Your account</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Your profile</h1>
      <p className="mt-2 text-sm leading-6 text-ink/65">
        Set up the details that make your CuisiNex account your own.
      </p>

      <section className="mt-7 rounded-2xl border border-ink/10 bg-white p-6 sm:p-8">
        <h2 className="text-lg font-bold">Profile photo</h2>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          {previewUrl
            ? (
              <div className="h-24 w-24 overflow-hidden rounded-full border-2 border-butter bg-chalk">
                <img
                  src={previewUrl} alt="Cropped profile photo preview"
                  className="h-full w-full object-cover"
                  style={{
                    objectPosition: `${cropPosition.x}% ${cropPosition.y}%`,
                    transform: `scale(${cropZoom})`,
                  }}
                />
              </div>
            )
            : <Avatar user={user} size="h-20 w-20 text-xl" />}
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp"
              onChange={selectPhoto} className="sr-only" aria-label="Choose a profile photo"
            />
            <button
              type="button" onClick={() => fileInput.current?.click()} disabled={photoBusy}
              className="rounded-full border border-ink/15 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-chalk disabled:opacity-60"
            >
              Choose photo
            </button>
            {photoFile && (
              <button
                type="button" onClick={savePhoto} disabled={photoBusy}
                className="rounded-full bg-basil px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-basil-dark disabled:opacity-60"
              >
                {photoBusy ? "Uploading…" : "Upload photo"}
              </button>
            )}
            {user.profile?.hasAvatar && !photoFile && (
              <button
                type="button" onClick={removePhoto} disabled={photoBusy}
                className="rounded-full px-4 py-2 text-sm font-semibold text-tomato transition-colors hover:bg-tomato/5 disabled:opacity-60"
              >
                Remove photo
              </button>
            )}
          </div>
        </div>
          {previewUrl && (
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <label className="text-xs font-semibold text-ink/70">
                Horizontal crop
                <input
                  type="range" min="0" max="100" value={cropPosition.x}
                  onChange={(event) => setCropPosition((current) => ({ ...current, x: Number(event.target.value) }))}
                  className="mt-2 block w-full accent-tomato"
                  aria-label="Adjust horizontal crop"
                />
              </label>
              <label className="text-xs font-semibold text-ink/70">
                Vertical crop
                <input
                  type="range" min="0" max="100" value={cropPosition.y}
                  onChange={(event) => setCropPosition((current) => ({ ...current, y: Number(event.target.value) }))}
                  className="mt-2 block w-full accent-tomato"
                  aria-label="Adjust vertical crop"
                />
              </label>
              <label className="text-xs font-semibold text-ink/70">
                Zoom
                <input
                  type="range" min="1" max="3" step="0.05" value={cropZoom}
                  onChange={(event) => setCropZoom(Number(event.target.value))}
                  className="mt-2 block w-full accent-tomato"
                  aria-label="Zoom profile photo crop"
                />
              </label>
            </div>
          )}
        <p className="mt-3 text-xs text-ink/55">JPG, PNG, or WebP. Images are resized before upload; maximum upload size is 2 MB.</p>
        {photoError && <p role="alert" className="mt-3 text-sm font-semibold text-tomato">{photoError}</p>}
        {message && <p role="status" className="mt-3 text-sm font-semibold text-basil">{message}</p>}
      </section>

      <form onSubmit={save} className="mt-4 space-y-5 rounded-2xl border border-ink/10 bg-white p-6 sm:p-8">
        <h2 className="text-lg font-bold">Personal details</h2>
        <label className="block text-sm font-semibold">
          Name
          <input
            value={profile.displayName} onChange={updateField("displayName")} maxLength={80}
            autoComplete="name"
            className="mt-1.5 w-full rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal"
          />
        </label>
        <label className="block text-sm font-semibold">
          Email
          <input
            value={user.email} readOnly type="email" autoComplete="email"
            className="mt-1.5 w-full cursor-not-allowed rounded-lg border border-ink/10 bg-chalk/40 px-3 py-2.5 font-normal text-ink/60"
          />
          <span className="mt-1 block text-xs font-normal text-ink/50">Email address cannot be changed here.</span>
        </label>
        <label className="block text-sm font-semibold">
          Location <span className="font-normal text-ink/50">(optional)</span>
          <input
            value={profile.location} onChange={updateField("location")} maxLength={100}
            autoComplete="address-level2" placeholder="City or region"
            className="mt-1.5 w-full rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal placeholder:text-ink/40"
          />
        </label>
        <label className="block text-sm font-semibold">
          About you <span className="font-normal text-ink/50">(optional)</span>
          <textarea
            value={profile.about} onChange={updateField("about")} maxLength={300} rows={3}
            placeholder="A little about you or your cooking style"
            className="mt-1.5 w-full resize-y rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal placeholder:text-ink/40"
          />
        </label>
        <label className="block text-sm font-semibold">
          Favorite cuisines <span className="font-normal text-ink/50">(optional)</span>
          <input
            value={profile.favoriteCuisines} onChange={updateField("favoriteCuisines")} maxLength={300}
            placeholder="e.g. Indian, Mexican, Mediterranean"
            className="mt-1.5 w-full rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal placeholder:text-ink/40"
          />
        </label>
        <label className="block text-sm font-semibold">
          Dietary preferences
          <textarea
            value={profile.dietaryPreferences} onChange={updateField("dietaryPreferences")} maxLength={300} rows={2}
            placeholder="e.g. vegetarian, dairy-free, lower sodium"
            className="mt-1.5 w-full resize-y rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal placeholder:text-ink/40"
          />
        </label>
        <label className="block text-sm font-semibold">
          Allergies or health concerns
          <textarea
            value={profile.healthConcerns} onChange={updateField("healthConcerns")} maxLength={500} rows={3}
            placeholder="e.g. peanut allergy"
            className="mt-1.5 w-full resize-y rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal placeholder:text-ink/40"
          />
        </label>
        <p className="text-xs leading-5 text-ink/55">
          Dietary and health details are sent to the AI recipe provider only when you request recipe ideas. Avoid adding information you do not want included in that request. Recipe suggestions are not medical advice.
        </p>
        {error && <p role="alert" className="text-sm font-semibold text-tomato">{error}</p>}
        {message && <p role="status" className="text-sm font-semibold text-basil">{message}</p>}
        <button
          type="submit" disabled={busy}
          className="rounded-full bg-basil px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-basil-dark disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save details"}
        </button>
      </form>
    </div>
  );
}
