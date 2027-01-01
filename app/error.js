"use client";
export default function ErrorPage({ retry }) {
  return (
    <div className="wrap pt-16" role="alert">
      <h1 className="title">This page stopped working</h1>
      <p className="mb-6 mt-3">Try loading it again. If you were paying, check your booking page before paying twice.</p>
      <button type="button" className="btn btn-primary" onClick={() => retry()}>Try again</button>
    </div>
  );
}
