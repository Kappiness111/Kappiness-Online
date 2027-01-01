import { Suspense } from "react";
import Profile from "@/components/Profile";

export const metadata = { title: "Psychologist profile" };

async function Content({ params }) {
  const { slug } = await params;
  return <Profile key={slug} slug={slug} />;
}

export default function ProfilePage({ params }) {
  return (
    <div className="wrap pt-8">
      <Suspense fallback={<div className="skeleton h-96" />}><Content params={params} /></Suspense>
    </div>
  );
}
