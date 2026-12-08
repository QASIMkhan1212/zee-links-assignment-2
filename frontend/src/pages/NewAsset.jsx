import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createAsset, getErrorMessage } from "../api/client";
import AppShell from "../components/AppShell";
import PhotoPicker from "../components/PhotoPicker";
import { AlertIcon, ArrowLeftIcon } from "../components/icons";

export default function NewAsset() {
  const navigate = useNavigate();
  const [assetId, setAssetId] = useState("");
  const [category, setCategory] = useState("");
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData();
    formData.append("asset_id", assetId);
    formData.append("category", category);
    if (photo) formData.append("photo", photo);

    try {
      const res = await createAsset(formData);
      const savedId = res.data?.asset_id || assetId.trim();
      navigate("/", { state: { notice: `${savedId} was added` } });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        navigate("/login");
        return;
      }
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell narrow>
      <Link to="/" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeftIcon size={16} />
        Assets
      </Link>

      <div className="rounded-2xl border border-line bg-white p-5 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">New asset</h1>
        <p className="mb-6 mt-1 text-[15px] text-muted">
          Record an asset with its ID, category and a photo.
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
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              required
              autoComplete="off"
              placeholder="e.g. WH-00123"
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
              placeholder="e.g. Forklift, Pallet, Electronics"
              className="input"
            />
          </div>

          <div>
            <span className="label">Asset photograph</span>
            <PhotoPicker file={photo} onFileChange={setPhoto} />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Link to="/" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={submitting} className="btn btn-primary sm:min-w-36">
              {submitting ? "Saving..." : "Save asset"}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
