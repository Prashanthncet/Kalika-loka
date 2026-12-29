import ChatOutlined from "@mui/icons-material/ChatOutlined";
import CottageOutlined from "@mui/icons-material/CottageOutlined";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import ExtensionOutlined from "@mui/icons-material/ExtensionOutlined";
import GraphicEqOutlined from "@mui/icons-material/GraphicEqOutlined";
import InsightsOutlined from "@mui/icons-material/InsightsOutlined";
import LocalLibraryOutlined from "@mui/icons-material/LocalLibraryOutlined";
import MicNoneOutlined from "@mui/icons-material/MicNoneOutlined";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import RecordVoiceOverOutlined from "@mui/icons-material/RecordVoiceOverOutlined";
import RouteOutlined from "@mui/icons-material/RouteOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import StyleOutlined from "@mui/icons-material/StyleOutlined";
import TranslateOutlined from "@mui/icons-material/TranslateOutlined";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import Groups2Outlined from "@mui/icons-material/Groups2Outlined";
import Cottage from "@mui/icons-material/Cottage";
import Route from "@mui/icons-material/Route";
import RecordVoiceOver from "@mui/icons-material/RecordVoiceOver";
import School from "@mui/icons-material/School";
import TaskAlt from "@mui/icons-material/TaskAlt";
import TaskAltOutlined from "@mui/icons-material/TaskAltOutlined";
import type { SvgIconComponent } from "@mui/icons-material";

/** `iconActive`: the filled icon the phone navigation bar shows for the current section (Material 3). */
export type NavItem = { label: string; href: string; icon: SvgIconComponent; iconActive?: SvgIconComponent; mobile?: boolean; hint?: string };
export type NavGroup = { title: string; items: NavItem[] };

/**
 * Web: grouped side rail. Mobile bottom bar: items flagged `mobile` (Home, Path, Talk, Learn, Me);
 * everything else is one tap away in the mobile "More" sheet.
 */
export const navGroups: NavGroup[] = [
  {
    title: "Today",
    items: [
      { label: "Home", href: "/dashboard", icon: CottageOutlined, iconActive: Cottage, mobile: true, hint: "Your plan for today" },
      { label: "Daily mission", href: "/mission", icon: TaskAltOutlined, iconActive: TaskAlt, hint: "Easy to advanced practice, one step at a time" },
      { label: "My path", href: "/path", icon: RouteOutlined, iconActive: Route, mobile: true, hint: "Your next step and your trophies" },
    ],
  },
  {
    title: "Practise",
    items: [
      { label: "Talk", href: "/talk", icon: RecordVoiceOverOutlined, iconActive: RecordVoiceOver, mobile: true, hint: "Voice conversation with gentle corrections" },
      { label: "Role-play", href: "/speak", icon: MicNoneOutlined, hint: "Interview, viva, bank, railway and more" },
      { label: "Pronounce", href: "/pronounce", icon: GraphicEqOutlined, hint: "Shadowing, minimal pairs, dictation" },
      { label: "Write", href: "/write", icon: EditNoteOutlined, hint: "Feedback or a step-by-step writing coach" },
      { label: "Games", href: "/games", icon: ExtensionOutlined, hint: "7 games: detective, order, pairs, gap, spell, sprint, polite" },
      { label: "Mistake book", href: "/mistakes", icon: FactCheckOutlined, hint: "Your errors, reviewed on a schedule" },
    ],
  },
  {
    title: "Learn",
    items: [
      { label: "Lessons", href: "/learn", icon: SchoolOutlined, iconActive: School, mobile: true, hint: "Grammar lab, level by level" },
      { label: "Classroom", href: "/classroom", icon: Groups2Outlined, hint: "AI teacher and classmates on any topic" },
      { label: "Library", href: "/library", icon: LocalLibraryOutlined, hint: "Your notes and PDFs, as a living book" },
      { label: "Flashcards", href: "/vocabulary", icon: StyleOutlined, hint: "Words and phrases on spaced repetition" },
    ],
  },
  {
    title: "Tools",
    items: [
      { label: "AI tutor", href: "/tutor", icon: ChatOutlined, hint: "Ask, explain, correct" },
      { label: "Translate", href: "/translate", icon: TranslateOutlined, hint: "Kannada to English, with teaching" },
    ],
  },
  {
    title: "You",
    items: [
      { label: "Progress", href: "/progress", icon: InsightsOutlined, hint: "Skills, streaks and reports" },
      { label: "Profile", href: "/profile", icon: PersonOutlined, hint: "Your learner card, recap and settings" },
    ],
  },
];

export const nav: NavItem[] = navGroups.flatMap((g) => g.items);

/** Bottom bar on phones. */
export const mobileNav: NavItem[] = [
  nav.find((n) => n.href === "/dashboard")!,
  nav.find((n) => n.href === "/path")!,
  nav.find((n) => n.href === "/talk")!,
  nav.find((n) => n.href === "/learn")!,
];


/** Section that owns a path (longest matching href), e.g. /games/spell → Games. */
export function sectionFor(path: string): NavItem | undefined {
  return nav.filter((n) => path === n.href || path.startsWith(n.href + "/")).sort((a, b) => b.href.length - a.href.length)[0];
}

/** Logical parent for the phone top bar's back arrow: /games/spell → /games, /talk → /dashboard. */
export function parentOf(path: string): string {
  const parts = path.split("/").filter(Boolean);
  if (parts.length > 1) return "/" + parts[0];
  return "/dashboard";
}
