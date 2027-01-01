import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap pt-16">
      <h1 className="title">This page isn&rsquo;t here</h1>
      <p className="mb-6 mt-3">The link may be old or mistyped.</p>
      <Link className="btn btn-primary" href="/psychologists">Find a psychologist</Link>
    </div>
  );
}
