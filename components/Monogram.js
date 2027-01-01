// Shows the psychologist's photo, or their initials until one is supplied.
export default function Monogram({ person, className = "" }) {
  const box = `aspect-[4/5] shrink-0 overflow-hidden rounded-xl bg-cocoa-pale ${className}`;
  // Photo hosts aren't decided yet, so next/image can't be configured for them.
  // eslint-disable-next-line @next/next/no-img-element
  if (person.photoUrl) return <img src={person.photoUrl} alt="" className={`${box} object-cover`} />;
  const initials = person.name.split(" ").map((part) => part[0]).slice(0, 2).join("");
  return (
    <svg viewBox="0 0 80 100" className={box} aria-hidden="true">
      <text x="40" y="60" textAnchor="middle" fontSize="29" fontWeight="350" letterSpacing="-0.5" fill="#59300b">{initials}</text>
    </svg>
  );
}
