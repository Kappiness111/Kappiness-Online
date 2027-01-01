import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "About",
  description: "Kappiness connects you with psychologists for private one-to-one sessions online.",
};

export default function AboutPage() {
  return (
    <div className="wrap pt-12">
      <div className="grid gap-10 lg:grid-cols-[1fr_0.85fr] lg:gap-16">
      <div>
      <h1 className="title">About Kappiness</h1>
      <div className="mt-6 space-y-5 text-lg">
        <p className="text-2xl font-medium leading-snug tracking-[-0.01em]">Some of the most honest conversations happen over coffee. We named Kappiness after that: <em>kappi</em> is Malayalam for coffee.</p>
        <p>Prabin PB, Sneha Padayan and Jickson Punnoose, three friends from social work, started it because they had seen how hard it is to walk into a clinic and ask for help. Kappiness is an initiative of NADI Foundation, a non-profit in Kerala.</p>
        <p>Online, you can take that first step from your own room. You see each psychologist&rsquo;s training, languages and fee, and you hear their voice, before you decide who to talk to.</p>
        <p>If you would rather talk in person, we also have a café in Thiruvananthapuram. <Link className="link" href="/contact">See where it is</Link></p>
      </div>
      <Link href="/psychologists" className="btn btn-primary mt-8">Find a psychologist</Link>
      </div>
      <div className="grid content-start gap-4">
        <Image src="/photos/kappiness-garden-entrance.webp" alt="The garden path into Kappiness, with wooden signs for the café, sharing space, mud house and garden" width={1120} height={747} preload sizes="(min-width: 64rem) 34rem, 100vw" className="w-full rounded-2xl" />
        <div className="grid grid-cols-[1.45fr_1fr] gap-4">
          <div className="relative h-56 sm:h-64"><Image src="/photos/kappiness-therapy-room.webp" alt="A counselling room with an armchair and a sofa" fill sizes="(min-width: 64rem) 20rem, 60vw" className="rounded-2xl object-cover" /></div>
          <div className="relative h-56 sm:h-64"><Image src="/photos/kappiness-cottage.webp" alt="The mud house under the trees" fill sizes="(min-width: 64rem) 14rem, 40vw" className="rounded-2xl object-cover object-bottom" /></div>
        </div>
      </div>
      </div>
    </div>
  );
}
