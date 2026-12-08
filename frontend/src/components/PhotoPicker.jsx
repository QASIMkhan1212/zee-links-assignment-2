import { useEffect, useRef, useState } from "react";
import { CameraIcon, TrashIcon } from "./icons";

// Photo field used by both the New and Edit forms.
//  existingUrl / removed / onRemovedChange are only used when editing.
export default function PhotoPicker({
  existingUrl = null,
  file,
  onFileChange,
  removed = false,
  onRemovedChange,
}) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = previewUrl || (existingUrl && !removed ? existingUrl : null);

  const choose = () => inputRef.current?.click();

  const handleChange = (e) => {
    const f = e.target.files?.[0] || null;
    if (f) {
      onFileChange(f);
      onRemovedChange?.(false);
    }
    e.target.value = "";
  };

  const handleRemove = () => {
    if (file) onFileChange(null);
    else onRemovedChange?.(true);
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleChange}
        className="hidden"
        tabIndex={-1}
      />

      {shown ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <img src={shown} alt="Asset preview" className="h-64 w-full bg-concrete object-contain sm:h-80" />
          <div className="flex gap-2 border-t border-line p-2.5">
            <button type="button" onClick={choose} className="btn btn-secondary btn-sm flex-1">
              <CameraIcon size={16} />
              Replace photo
            </button>
            <button type="button" onClick={handleRemove} className="btn btn-danger-outline btn-sm">
              <TrashIcon size={16} />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={choose}
            className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#B9C3C9] bg-white px-4 py-10 text-center transition-colors hover:border-primary hover:bg-primary-tint/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-tint text-primary">
              <CameraIcon size={24} />
            </span>
            <span className="font-medium">Take or choose a photo</span>
            <span className="text-sm text-faint">PNG, JPG, GIF or WEBP, up to 10 MB</span>
          </button>
          {removed && existingUrl && (
            <p className="mt-2 flex items-center justify-between rounded-lg bg-hazard-tint px-3 py-2 text-sm">
              <span>The current photo will be removed when you save.</span>
              <button
                type="button"
                onClick={() => onRemovedChange?.(false)}
                className="font-medium text-primary underline underline-offset-2"
              >
                Undo
              </button>
            </p>
          )}
        </>
      )}
    </div>
  );
}
