import { Suspense } from "react";
import Directory from "@/components/Directory";
import { CardSkeletons } from "@/components/PsychologistCard";

export const metadata = { title: "Find a psychologist" };

export default function DirectoryPage() {
  return (
    <div className="wrap pt-12">
      <h1 className="title">Find a psychologist</h1>
      <Suspense fallback={<ul className="mt-52 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"><CardSkeletons /></ul>}>
        <Directory />
      </Suspense>
    </div>
  );
}
