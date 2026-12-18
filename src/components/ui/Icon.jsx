import {
  AlertTriangle, ArrowLeft, ArrowRight, BarChart3, BookOpen, Brain, Building2,
  Check, ChevronDown, ClipboardList, Clock, Filter, FlaskConical, GraduationCap,
  LayoutDashboard, Lock, LogOut, Map, Menu, Phone, Plus, RotateCw, Settings,
  FileText, ShieldCheck, Sparkles, Target, TrendingUp, User, X,
} from 'lucide-react';

const MAP = {
  logo:      ShieldCheck,
  dashboard: LayoutDashboard,
  user:      User,
  clipboard: ClipboardList,
  brain:     Brain,
  gap:       BarChart3,
  target:    Target,
  building:  Building2,
  map:       Map,
  trend:     TrendingUp,
  lock:      Lock,
  check:     Check,
  x:         X,
  alert:     AlertTriangle,
  clock:     Clock,
  arrow:     ArrowRight,
  back:      ArrowLeft,
  spark:     Sparkles,
  book:      BookOpen,
  cap:       GraduationCap,
  logout:    LogOut,
  refresh:   RotateCw,
  menu:      Menu,
  filter:    Filter,
  plus:      Plus,
  chevdown:  ChevronDown,
  shield:    ShieldCheck,
  flask:     FlaskConical,
  settings:  Settings,
  phone:     Phone,
  resume:    FileText,
};

export default function Icon({ name, size = 18, className = '' }) {
  const Cmp = MAP[name] || Sparkles;
  return <Cmp size={size} strokeWidth={1.8} className={className} aria-hidden="true" />;
}
