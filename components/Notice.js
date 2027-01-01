export default function Notice({ title, children, tone = "plain", role }) {
  const tones = { plain: "border-cocoa bg-mist", problem: "border-alert bg-[#fcf1f0]", good: "border-open bg-open-pale" };
  return (
    <div role={role} className={`border-l-4 p-5 ${tones[tone]}`}>
      <h2 className="text-xl">{title}</h2>
      <div className="mt-1 space-y-3">{children}</div>
    </div>
  );
}

export function LoadError({ error, onRetry }) {
  return (
    <Notice role="alert" tone="problem" title="This didn't load">
      <p>{error.message}</p>
      <button type="button" className="btn btn-quiet" onClick={onRetry}>Try again</button>
    </Notice>
  );
}
