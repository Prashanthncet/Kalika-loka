import AutoStoriesOutlined from "@mui/icons-material/AutoStoriesOutlined";
import ChatOutlined from "@mui/icons-material/ChatOutlined";
import DashboardOutlined from "@mui/icons-material/DashboardOutlined";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import GraphicEqOutlined from "@mui/icons-material/GraphicEqOutlined";
import InsightsOutlined from "@mui/icons-material/InsightsOutlined";
import MicNoneOutlined from "@mui/icons-material/MicNoneOutlined";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import TranslateOutlined from "@mui/icons-material/TranslateOutlined";
import type { SvgIconComponent } from "@mui/icons-material";

export type NavItem = { label: string; href: string; icon: SvgIconComponent; mobile?: boolean };

/** Web: full list. Mobile bottom bar: items flagged `mobile` (Home, Learn, Speak, Progress, Profile). */
export const nav: NavItem[] = [
  { label: "Home", href: "/dashboard", icon: DashboardOutlined, mobile: true },
  { label: "Learn", href: "/learn", icon: SchoolOutlined, mobile: true },
  { label: "AI Tutor", href: "/tutor", icon: ChatOutlined },
  { label: "Speak", href: "/speak", icon: MicNoneOutlined, mobile: true },
  { label: "Translate", href: "/translate", icon: TranslateOutlined },
  { label: "Pronounce", href: "/pronounce", icon: GraphicEqOutlined },
  { label: "Write", href: "/write", icon: EditNoteOutlined },
  { label: "Vocabulary", href: "/vocabulary", icon: AutoStoriesOutlined },
  { label: "Progress", href: "/progress", icon: InsightsOutlined, mobile: true },
  { label: "Profile", href: "/profile", icon: PersonOutlined, mobile: true },
];
