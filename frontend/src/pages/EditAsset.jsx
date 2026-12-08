import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getAsset, updateAsset, imageUrl, getErrorMessage } from "../api/client";
import AppShell from "../components/AppShell";
import PhotoPicker from "../components/PhotoPicker";
import { AlertIcon, ArrowLeftIcon } from "../components/icons";

export default function EditAsset() {
  const { assetId } = useParams();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [newAssetId, setNewAssetId] = useState("");
  const [category, setCategory] = useState("");
  const [photo, setPhoto] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAuthFailure = (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("username");
      navigate("/login");
      return true;
    }
    return false;
  };

  useEffect(() => {
    getAsset(assetId)
      .then((res) => {
        setAsset(res.data);
        setNewAssetId(res.data.asset_id);
        setCategory(res.data.category);
      })
      .catch((err) => {
        if (!handleAuthFailure(err)) setNotFound(true);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData();
    formData.append("asset_id", newAssetId);
    formData.append("category", category);
    if (photo) formData.append("photo", photo);
    else if (removePhoto) formData.append("remove_photo", "true");

    try {
      const res = await updateAsset(assetId, formData);
      // The Asset ID may have been renamed, so go to its new address.
      navigate(`/assets/${encodeURIComponent(res.data.asset_id)}`, {
        state: { notice: "Changes saved" },
      });
    } catch (err) {
      if (!handleAuthFailure(err)) setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (notFound) {
    return (
      <AppShell narrow>
        <div className="rounded-2xl border border-line bg-white p-8 text-center">
          <h1 className="text-xl font-semibold">Asset not found</h1>
          <p className="mt-1 text-[15px] text-muted">It may have been deleted or renamed.</p>
          <Link to="/" className="btn btn-primary mt-5">
            Back to assets
          </Link>
        </div>
      </AppShell>
    );
  }

  if (!asset) {
    return (
      <AppShell narrow>
        <div className="h-96 rounded-2xl border border-line bg-white motion-safe:animate-pulse" aria-label="Loading" />
      </AppShell>
    );
  }

  const detailPath = `/assets/${encodeURIComponent(asset.asset_id)}`;

  return (
    <AppShell narrow>
      <Link to={detailPath} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeftIcon size={16} />
        Back to asset
      </Link>

      <div className="rounded-2xl border border-line bg-white p-5 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Edit asset</h1>
        <p className="mb-6 mt-1 text-[15px] text-muted">
          Update the details for <span className="font-mono text-ink">{asset.asset_id}</span>.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#EBC3BC] bg-danger-tint px-3.5 py-3 text-sm text-danger"
          >
            <AlertIcon size={18} className="mt-px shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="asset_id" className="label">
              Asset ID / Identification number
            </label>
            <input
              id="asset_id"
              type="text"
              value={newAssetId}
              onChange={(e) => setNewAssetId(e.target.value)}
              required
              autoComplete="off"
              className="input font-mono"
            />
          </div>

          <div>
            <label htmlFor="category" className="label">
              Asset category
            </label>
            <input
              id="category"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              autoComplete="off"
              className="input"
            />
          </div>

          <div>
            <span className="label">Asset photograph</span>
            <PhotoPicker
              existingUrl={asset.photo_url ? imageUrl(asset.photo_url) : null}
              file={photo}
              onFileChange={setPhoto}
              removed={removePhoto}
              onRemovedChange={setRemovePhoto}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Link to={detailPath} className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={submitting} className="btn btn-primary sm:min-w-36">
              {submitting ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
