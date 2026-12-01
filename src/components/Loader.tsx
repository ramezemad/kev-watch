export default function Loader({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="loader" role="status" aria-live="polite">
      <div className="loader-spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}
