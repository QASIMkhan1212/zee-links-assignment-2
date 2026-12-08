import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getAssets, searchAssets, imageUrl, getErrorMessage } from "../api/client";
import AppShell from "../components/AppShell";
import AssetTag from "../components/AssetTag";
import Notice, { useFlashNotice } from "../components/Notice";
import { AlertIcon, BoxIcon, CloseIcon, ImageIcon, PlusIcon, SearchIcon } from "../components/icons";
import { isWithinDays, relativeDay, formatDateTime } from "../lib/format";

const categoryKey = (c) => (c || "").trim().toLowerCase();

function AssetCard({ asset }) {
  return (
    <Link
      to={`/assets/${encodeURIComponent(asset.asset_id)}`}
      className="group block overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-concrete"
    >
      <div className="relative aspect-[4/3] bg-concrete">
        {asset.photo_url ? (
          <img
            src={imageUrl(asset.photo_url)}
            alt={`Photo of ${asset.asset_id}`}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-faint">
            <ImageIcon size={26} />
            <span className="text-[13px]">No photo</span>
          </div>
        )}
      </div>
      <div className="p-3 sm:p-3.5">
        <AssetTag id={asset.asset_id} />
        <p className="mt-2.5 truncate font-medium">{asset.category}</p>
        <p className="mt-0.5 text-[13px] text-faint" title={formatDateTime(asset.created_at)}>
          {relativeDay(asset.created_at)}
        </p>
      </div>
    </Link>
  );
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white" aria-hidden="true">
      <div className="aspect-[4/3] bg-concrete motion-safe:animate-pulse" />
      <div className="space-y-2.5 p-3.5">
        <div className="h-6 w-24 rounded-md bg-concrete motion-safe:animate-pulse" />
        <div className="h-4 w-32 rounded bg-concrete motion-safe:animate-pulse" />
        <div className="h-3.5 w-16 rounded bg-concrete motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [notice, dismissNotice] = useFlashNotice(location);

  const [allAssets, setAllAssets] = useState([]);
  const [results, setResults] = useState(null); // null = not searching
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleAuthFailure = (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("username");
      navigate("/login");
      return true;
    }
    return false;
  };

  const loadAssets = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAssets();
      setAllAssets(res.data);
    } catch (err) {
      if (!handleAuthFailure(err)) setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced server-side search by Asset ID.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(null);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await searchAssets(q);
        if (!cancelled) {
          setResults(res.data);
          setError("");
        }
      } catch (err) {
        if (!cancelled && !handleAuthFailure(err)) setError(getErrorMessage(err));
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const categories = useMemo(() => {
    const map = new Map();
    allAssets.forEach((a) => {
      const key = categoryKey(a.category);
      if (!key) return;
      const entry = map.get(key) || { key, label: a.category.trim(), count: 0 };
      entry.count += 1;
      map.set(key, entry);
    });
    return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [allAssets]);

  const stats = useMemo(
    () => ({
      total: allAssets.length,
      categories: categories.length,
      week: allAssets.filter((a) => isWithinDays(a.created_at, 7)).length,
      missing: allAssets.filter((a) => !a.photo_url).length,
    }),
    [allAssets, categories]
  );

  const base = results ?? allAssets;
  const visible = category === "all" ? base : base.filter((a) => categoryKey(a.category) === category);
  const filtering = query.trim() !== "" || category !== "all";

  const clearFilters = () => {
    setQuery("");
    setCategory("all");
  };

  const statItems = [
    ["Total assets", stats.total],
    ["Categories", stats.categories],
    ["Added this week", stats.week],
    ["Missing a photo", stats.missing],
  ];

  return (
    <AppShell>
      <Notice message={notice} onDismiss={dismissNotice} />

      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Assets</h1>
          <p className="mt-1 text-[15px] text-muted">Everything recorded in the warehouse.</p>
        </div>
        <Link to="/new" className="btn btn-primary hidden md:inline-flex">
          <PlusIcon size={18} />
          New asset
        </Link>
      </div>

      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
        {statItems.map(([label, value]) => (
          <div key={label} className="bg-white px-4 py-3.5 sm:px-5 sm:py-4">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-0.5 font-display text-3xl font-semibold tabular-nums">
              {loading ? <span className="text-faint">-</span> : value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mb-5 space-y-3">
        <div className="relative">
          <SearchIcon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Asset ID"
            aria-label="Search by Asset ID"
            className="input pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-faint hover:bg-concrete hover:text-ink"
            >
              <CloseIcon size={16} />
            </button>
          )}
        </div>

        {categories.length > 1 && (
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by category">
            {[{ key: "all", label: "All", count: allAssets.length }, ...categories].map((c) => {
              const active = category === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategory(c.key)}
                  aria-pressed={active}
                  className={`flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? "border-ink bg-ink text-white"
                      : "border-line bg-white text-ink hover:border-[#B9C3C9]"
                  }`}
                >
                  {c.label}
                  <span className={`text-[13px] tabular-nums ${active ? "text-white/70" : "text-faint"}`}>
                    {c.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center gap-3 rounded-xl border border-[#EBC3BC] bg-danger-tint px-4 py-3 text-sm text-danger"
        >
          <AlertIcon size={18} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={loadAssets} className="font-medium underline underline-offset-2">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#B9C3C9] bg-white px-6 py-14 text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-concrete text-muted">
            <BoxIcon size={26} />
          </span>
          {filtering ? (
            <>
              <h2 className="text-xl font-semibold">No assets match</h2>
              <p className="mt-1 max-w-xs text-[15px] text-muted">
                Try a different Asset ID or category.
              </p>
              <button type="button" onClick={clearFilters} className="btn btn-secondary mt-5">
                Clear filters
              </button>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold">No assets yet</h2>
              <p className="mt-1 max-w-xs text-[15px] text-muted">
                Record the first asset with its ID, category and a photo.
              </p>
              <Link to="/new" className="btn btn-primary mt-5">
                <PlusIcon size={18} />
                Add the first asset
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          {filtering && (
            <p className="mb-3 text-sm text-muted" aria-live="polite">
              Showing {visible.length} of {allAssets.length} assets
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {visible.map((asset) => (
              <AssetCard key={asset.id} asset={asset} />
            ))}
          </div>
        </>
      )}

      <Link
        to="/new"
        className="btn btn-primary fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-20 h-14 rounded-full px-5 text-base shadow-lg md:hidden"
      >
        <PlusIcon size={20} />
        New asset
      </Link>
    </AppShell>
  );
}
