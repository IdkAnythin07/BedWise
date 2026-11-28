import type { HTMLAttributes } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BedDouble,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  Sparkles,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type StatusBadgeVariant =
  | "available"
  | "occupied"
  | "cleaning"
  | "reserved"
  | "warning"
  | "critical"
  | "success"
  | "info";

export type PriorityBadgeVariant = "low" | "medium" | "high" | "urgent";

export type BadgeVariant = StatusBadgeVariant | PriorityBadgeVariant;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant: BadgeVariant;
  icon?: LucideIcon;
}

const badgeStyles: Record<
  BadgeVariant,
  { container: string; iconColor: string; Icon: LucideIcon; defaultLabel: string }
> = {
  available: {
    container: "bg-available-bg border-available-border text-available-ink",
    iconColor: "text-available-icon",
    Icon: CheckCircle2,
    defaultLabel: "Available",
  },
  occupied: {
    container: "bg-occupied-bg border-occupied-border text-occupied-ink",
    iconColor: "text-occupied-icon",
    Icon: UserCheck,
    defaultLabel: "Occupied",
  },
  cleaning: {
    container: "bg-cleaning-bg border-cleaning-border text-cleaning-ink",
    iconColor: "text-cleaning-icon",
    Icon: Sparkles,
    defaultLabel: "Cleaning",
  },
  reserved: {
    container: "bg-reserved-bg border-reserved-border text-reserved-ink",
    iconColor: "text-reserved-icon",
    Icon: Clock,
    defaultLabel: "Reserved",
  },
  warning: {
    container: "bg-warning-bg border-warning-border text-warning-ink",
    iconColor: "text-warning-icon",
    Icon: AlertTriangle,
    defaultLabel: "Warning",
  },
  critical: {
    container: "bg-critical-bg border-critical-border text-critical-ink",
    iconColor: "text-critical-icon",
    Icon: AlertCircle,
    defaultLabel: "Critical",
  },
  success: {
    container: "bg-success-bg border-success-border text-success-ink",
    iconColor: "text-success-icon",
    Icon: CheckCircle2,
    defaultLabel: "Success",
  },
  info: {
    container: "bg-info-bg border-info-border text-info-ink",
    iconColor: "text-info-icon",
    Icon: Info,
    defaultLabel: "Info",
  },
  low: {
    container: "bg-surface-subtle border-border-default text-ink-secondary",
    iconColor: "text-ink-muted",
    Icon: ArrowDownRight,
    defaultLabel: "Low priority",
  },
  medium: {
    container: "bg-info-bg border-info-border text-info-ink",
    iconColor: "text-info-icon",
    Icon: BedDouble,
    defaultLabel: "Standard priority",
  },
  high: {
    container: "bg-warning-bg border-warning-border text-warning-ink",
    iconColor: "text-warning-icon",
    Icon: ArrowUpRight,
    defaultLabel: "High priority",
  },
  urgent: {
    container: "bg-critical-bg border-critical-border text-critical-ink",
    iconColor: "text-critical-icon",
    Icon: ShieldAlert,
    defaultLabel: "Urgent",
  },
};

/**
 * Status & priority badge. Always pairs a semantic icon with text so status
 * is never communicated by colour alone.
 */
export function Badge({
  variant,
  icon,
  children,
  className,
  ...props
}: BadgeProps) {
  const style = badgeStyles[variant];
  const Icon = icon ?? style.Icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium leading-none whitespace-nowrap",
        style.container,
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className={cn("h-3.5 w-3.5 shrink-0", style.iconColor)} />
      <span>{children ?? style.defaultLabel}</span>
    </span>
  );
}
