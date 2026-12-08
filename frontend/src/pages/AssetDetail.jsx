import { useEffect, useState } from "react";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";
import { getAsset, deleteAsset, imageUrl, getErrorMessage } from "../api/client";
import AppShell from "../components/AppShell";
import AssetTag from "../components/AssetTag";
import ConfirmDialog from "../components/ConfirmDialog";
import Notice, { useFlashNotice } from "../components/Notice";
import { AlertIcon, ArrowLeftIcon, ImageIcon, PencilIcon, TrashIcon } from "../components/icons";
import { formatDateTime, relativeDay } from "../lib/format";

export default function AssetDetail() {
  const { assetId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [notice, dismissNotice] = useFlashNotice(location);

  const [asset, setAsset] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getAsset(assetId)
      .then((res) => setAsset(res.data))
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("username");
          navigate("/login");
          return;
        }
        setNotFound(true);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetId]);

  const handleDelete = async () => {
    setError("");
    setDeleting(true);
    try {
      await deleteAsset(asset.asset_id);
      navigate("/", { state: { notice: `${asset.asset_id} was deleted` } });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        navigate("/login");
        return;
      }
      setConfirmingDelete(false);
      setError(getErrorMessage(err));
      setDeleting(false);
    }
  };

  const back = (
    <Link to="/" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
      <ArrowLeftIcon size={16} />
      Assets
    </Link>
  );

  if (notFound) {
    return (
      <AppShell narrow>
        {back}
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
      <AppShell>
        {back}
        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]" aria-label="Loading">
          <div className="aspect-[4/3] rounded-2xl bg-white motion-safe:animate-pulse" />
          <div className="h-72 rounded-2xl bg-white motion-safe:animate-pulse" />
        </div>
      </AppShell>
    );
  }

  const editPath = `/assets/${encodeURIComponent(asset.asset_id)}/edit`;

  return (
    <AppShell>
      {back}
      <Notice message={notice} onDismiss={dismissNotice} />

      <div className="grid items-start gap-5 lg:grid-cols-[1.25fr_1fr] lg:gap-8">
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          {asset.photo_url ? (
            <img
              src={imageUrl(asset.photo_url)}
              alt={`Photo of ${asset.asset_id}`}
              className="aspect-[4/3] w-full bg-concrete object-contain"
            />
          ) : (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-concrete text-faint">
              <ImageIcon size={36} />
              <p className="text-[15px]">No photo for this asset</p>
              <Link to={editPath} className="text-sm font-medium text-primary underline underline-offset-2">
                Add a photo
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-white p-5 sm:p-7">
          <p className="mb-3 text-sm text-muted">Asset ID</p>
          <AssetTag id={asset.asset_id} size="lg" />

          <dl className="mt-6 divide-y divide-line border-y border-line">
            <div className="flex items-baseline justify-between gap-4 py-3.5">
              <dt className="text-[15px] text-muted">Category</dt>
              <dd className="text-right font-medium">{asset.category}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3.5">
              <dt className="text-[15px] text-muted">Recorded</dt>
              <dd className="text-right">
                <span className="font-medium">{formatDateTime(asset.created_at)}</span>
                <span className="mt-0.5 block text-[13px] text-faint">{relativeDay(asset.created_at)}</span>
              </dd>
            </div>
          </dl>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#EBC3BC] bg-danger-tint px-3.5 py-3 text-sm text-danger"
            >
              <AlertIcon size={18} className="mt-px shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link to={editPath} className="btn btn-primary flex-1">
              <PencilIcon size={18} />
              Edit asset
            </Link>
            <button type="button" onClick={() => setConfirmingDelete(true)} className="btn btn-danger-outline">
              <TrashIcon size={18} />
              Delete
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this asset?"
        message={`${asset.asset_id} and its photo will be permanently removed. This can't be undone.`}
        confirmLabel="Delete asset"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      />
    </AppShell>
  );
}
