// The asset ID shown as a physical tag: dark plate, amber eyelet, mono ID.
export default function AssetTag({ id, size = "sm", className = "" }) {
  const big = size === "lg";
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-md bg-ink text-white ${
        big ? "gap-3 rounded-lg py-3 pl-4 pr-6" : "gap-2 py-1 pl-2 pr-2.5"
      } ${className}`}
      title={id}
    >
      <span
        className={`shrink-0 rounded-full border-hazard ${
          big ? "h-4 w-4 border-[3px]" : "h-2.5 w-2.5 border-2"
        }`}
      />
      <span
        className={`truncate font-mono font-medium ${
          big ? "text-2xl tracking-tight sm:text-3xl" : "text-[13px]"
        }`}
      >
        {id}
      </span>
    </span>
  );
}
