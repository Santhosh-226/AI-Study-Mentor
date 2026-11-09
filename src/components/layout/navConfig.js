import {
  LayoutDashboard,
  MessageSquare,
  FileText,
  CalendarDays,
  ClipboardList,
  BarChart3,
  Settings,
} from 'lucide-react';

export const navItems = [
  { label: 'Dashboard', to: '/app', icon: LayoutDashboard },
  { label: 'AI Tutor', to: '/app/tutor', icon: MessageSquare },
  { label: 'Library', to: '/app/library', icon: FileText },
  { label: 'Planner', to: '/app/planner', icon: CalendarDays },
  { label: 'Practice', to: '/app/practice', icon: ClipboardList },
  { label: 'Progress', to: '/app/progress', icon: BarChart3 },
  { label: 'Settings', to: '/app/settings', icon: Settings },
];
