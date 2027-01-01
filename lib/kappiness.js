// Facts about Kappiness, with where each came from. Check before changing.
export const CONTACT = {
  phone: "+919656191761", // kappiness.in
  phoneLabel: "+91 96561 91761",
  whatsapp: "919656191761", // assumed to be the same number; confirm with the team
  email: "infokappiness@gmail.com", // kappiness.in
  instagram: "https://www.instagram.com/kappi_ness/",
  // NADI Foundation contact details
  address: ["TC 16/233 EVRA 325 A, Eswaravilasam Road", "Near Carmel Higher Secondary School", "Vazhuthacaud, Thiruvananthapuram, Kerala"],
  map: "https://www.google.com/maps/search/?api=1&query=Kappiness+Mental+Health+Cafe+Vazhuthacaud+Thiruvananthapuram",
};
export const WHATSAPP_URL = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent("Hello Kappiness, I'd like to know more about online sessions.")}`;

// kappiness.in/services
export const SERVICES = [
  { title: "Individual therapy", text: "Time that is only about you: anxiety, low mood, grief, anger, or something you can't name yet.", href: "/psychologists", action: "Find a psychologist" },
  { title: "Couple therapy", text: "For when you keep having the same fight, or have stopped talking. Come together or alone.", href: "/psychologists?type=couples", action: "See couples therapists" },
  { title: "Child counselling", text: "Help for a child who is struggling, and for the parents who want to understand." },
  { title: "Sexual wellness", text: "A private place for the questions that are hard to ask anyone else." },
  { title: "CBT and DBT", text: "Practical therapies that teach you skills for difficult thoughts and strong feelings." },
  { title: "Psychiatry", text: "A medical assessment, for when medicine may be part of getting better." },
  { title: "ADHD support", text: "Understand how your attention works, and build days that fit it." },
  { title: "LGBTQ+ friendly therapy", text: "Be yourself from the first minute, with nothing to explain or defend." },
];
