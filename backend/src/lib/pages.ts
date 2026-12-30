/**
 * The student sections an admin can turn on or off (mirrors the app navigation in
 * frontend/src/components/nav.ts). Home (/dashboard) is always available, so it is not listed.
 * Toggles are stored in the Setting collection as `page:<href>` = false when a page is disabled.
 */
export type PageDef = { href: string; label: string; group: string };

export const PAGES: PageDef[] = [
  { href: "/mission", label: "Daily mission", group: "Today" },
  { href: "/path", label: "My path", group: "Today" },
  { href: "/talk", label: "Talk", group: "Practise" },
  { href: "/speak", label: "Role-play", group: "Practise" },
  { href: "/pronounce", label: "Pronounce", group: "Practise" },
  { href: "/write", label: "Write", group: "Practise" },
  { href: "/games", label: "Games", group: "Practise" },
  { href: "/mistakes", label: "Mistake book", group: "Practise" },
  { href: "/learn", label: "Lessons", group: "Learn" },
  { href: "/classroom", label: "Classroom", group: "Learn" },
  { href: "/library", label: "Library", group: "Learn" },
  { href: "/vocabulary", label: "Flashcards", group: "Learn" },
  { href: "/tutor", label: "AI tutor", group: "Tools" },
  { href: "/translate", label: "Translate", group: "Tools" },
  { href: "/progress", label: "Progress", group: "You" },
  { href: "/profile", label: "Profile", group: "You" },
];

export const PAGE_HREFS = PAGES.map((p) => p.href);
export const pageKey = (href: string) => `page:${href}`;
