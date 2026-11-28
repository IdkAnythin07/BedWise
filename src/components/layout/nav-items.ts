import {
  BedDouble,
  GitCompareArrows,
  LayoutDashboard,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const APP_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/beds", label: "Beds", icon: BedDouble },
  { href: "/patients", label: "Patients", icon: Users },
  { href: "/allocate", label: "Allocate", icon: GitCompareArrows },
];
