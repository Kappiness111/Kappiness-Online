import Image from "next/image";
import { serif } from "@/lib/fonts";
import styles from "./Hero.module.css";

/** The top of the client, staff and psychologist pages: what matters now, beside a photo of Kappiness. */
export default function DeskBand({ photo, position = "50% 50%", title, children }) {
  return (
    <section className="relative isolate overflow-hidden rounded-2xl bg-[#3a1c07] px-6 py-8 text-white sm:px-10 sm:py-10">
      <div className={`absolute inset-y-0 right-0 -z-10 w-1/2 max-md:hidden ${styles.room}`}>
        <Image src={photo} alt="" fill preload sizes="40rem" className="object-cover brightness-90" style={{ objectPosition: position }} />
      </div>
      <div className="md:max-w-[52%]">
        <h1 className={`${serif.className} !font-normal text-[clamp(1.75rem,2.7vw,2.375rem)] !leading-[1.15]`}>{title}</h1>
        <div className="mt-3 text-lg text-[#ead8c5]">{children}</div>
      </div>
    </section>
  );
}
