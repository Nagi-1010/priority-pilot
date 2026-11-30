import type { MessageKey } from "@/i18n/translate";
import {
  BellRing,
  CalendarClock,
  Clock,
  GitPullRequestArrow,
  Hourglass,
  Link2Off,
  MessagesSquare,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import type { BadgeTone } from "@/components/ui/Badge";
import type { AlertSeverity, AlertType } from "@/lib/alerts/alerts";

export const ALERT_ICONS: Record<AlertType, LucideIcon> = {
  invite: UserPlus,
  reminder: BellRing,
  message: MessagesSquare,
  overdue: Clock,
  due_today: CalendarClock,
  due_soon: Hourglass,
  blocked_by_overdue: Link2Off,
  conflict: GitPullRequestArrow,
};

/** The link under an alert: open the task, the invite or the chat. */
export const ALERT_OPEN_LABEL: Record<AlertType, MessageKey> = {
  invite: "alerts.openInvite",
  reminder: "alerts.openTask",
  message: "alerts.openChat",
  overdue: "alerts.openTask",
  due_today: "alerts.openTask",
  due_soon: "alerts.openTask",
  blocked_by_overdue: "alerts.openTask",
  conflict: "alerts.openTask",
};

/** One look per severity, shared by the alerts page, the bell menu and the dashboard. */
export const SEVERITY_STYLE: Record<
  AlertSeverity,
  { tone: BadgeTone; icon: string; dot: string; heading: MessageKey }
> = {
  high: { tone: "danger", icon: "bg-danger-50 text-danger-700", dot: "bg-danger-500", heading: "alerts.headings.high" },
  medium: { tone: "warning", icon: "bg-warning-50 text-warning-700", dot: "bg-warning-500", heading: "alerts.headings.medium" },
  low: { tone: "info", icon: "bg-info-50 text-info-700", dot: "bg-info-500", heading: "alerts.headings.low" },
};
