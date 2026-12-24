export const TOKEN_COOKIE = 'atyant_token'
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://opsapi.atyant.in/api'

export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  MANAGER: 'MANAGER',
  INTERN: 'INTERN',
} as const

export const SQUADS = {
  TECH: 'TECH',
  OUTREACH: 'OUTREACH',
  CONTENT: 'CONTENT',
  PRODUCT: 'PRODUCT',
  HR_DESIGN: 'HR_DESIGN',
  CBM: 'CBM',
} as const

export const USER_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  PROBATION: 'PROBATION',
  ALUMNI: 'ALUMNI',
} as const

export const MENTOR_STAGES = [
  { key: 'identified', label: 'Identified', color: '#6366F1', bgColor: '#EEF2FF', textColor: '#4338CA' },
  { key: 'outreach_sent', label: 'Outreach Sent', color: '#8B5CF6', bgColor: '#F5F3FF', textColor: '#7C3AED' },
  { key: 'call_scheduled', label: 'Call Scheduled', color: '#EC4899', bgColor: '#FDF2F8', textColor: '#BE185D' },
  { key: 'call_done', label: 'Call Done', color: '#F97316', bgColor: '#FFF7ED', textColor: '#C2410C' },
  { key: 'profile_setup', label: 'Profile Setup', color: '#EAB308', bgColor: '#FEFCE8', textColor: '#A16207' },
  { key: 'live', label: 'Live ✓', color: '#16A34A', bgColor: '#F0FDF4', textColor: '#15803D' },
  { key: 'inactive', label: 'Inactive', color: '#6B7280', bgColor: '#F9FAFB', textColor: '#4B5563' },
] as const

export const STUDENT_STAGES = [
  { key: 'lead', label: 'Lead', color: '#6366F1', bgColor: '#EEF2FF', textColor: '#4338CA' },
  { key: 'demo_scheduled', label: 'Demo Scheduled', color: '#8B5CF6', bgColor: '#F5F3FF', textColor: '#7C3AED' },
  { key: 'demo_done', label: 'Demo Done', color: '#F97316', bgColor: '#FFF7ED', textColor: '#C2410C' },
  { key: 'proposal_sent', label: 'Proposal Sent', color: '#EAB308', bgColor: '#FEFCE8', textColor: '#A16207' },
  { key: 'negotiating', label: 'Negotiating', color: '#D946EF', bgColor: '#FDF4FF', textColor: '#A21CAF' },
  { key: 'enrolled', label: 'Enrolled', color: '#06B6D4', bgColor: '#ECFEFF', textColor: '#0E7490' },
  { key: 'active', label: 'Active ✓', color: '#16A34A', bgColor: '#F0FDF4', textColor: '#15803D' },
  { key: 'completed', label: 'Completed', color: '#2563EB', bgColor: '#EFF6FF', textColor: '#1D4ED8' },
  { key: 'dropped', label: 'Dropped', color: '#DC2626', bgColor: '#FEF2F2', textColor: '#B91C1C' },
  { key: 'lost', label: 'Lost', color: '#6B7280', bgColor: '#F9FAFB', textColor: '#4B5563' },
] as const

export const TASK_PRIORITIES = [
  { key: 'URGENT', label: 'Urgent', color: '#DC2626', bgColor: '#FEF2F2', dotColor: '#EF4444' },
  { key: 'HIGH', label: 'High', color: '#A16207', bgColor: '#FEFCE8', dotColor: '#EAB308' },
  { key: 'MEDIUM', label: 'Medium', color: '#1D4ED8', bgColor: '#EFF6FF', dotColor: '#3B82F6' },
  { key: 'LOW', label: 'Low', color: '#4B5563', bgColor: '#F9FAFB', dotColor: '#9CA3AF' },
] as const

export const TASK_STATUSES = [
  { key: 'TODO', label: 'To Do', color: '#6B7280' },
  { key: 'IN_PROGRESS', label: 'In Progress', color: '#3B82F6' },
  { key: 'REVIEW', label: 'Submitted for Review', color: '#8B5CF6' },
  { key: 'DONE', label: 'Done', color: '#10B981' },
  { key: 'BLOCKED', label: 'Blocked', color: '#EF4444' },
] as const

export const LINKEDIN_POST_STATUSES = [
  { key: 'idea', label: 'Idea', color: '#6366F1', bgColor: '#EEF2FF', textColor: '#4338CA' },
  { key: 'draft', label: 'Draft', color: '#8B5CF6', bgColor: '#F5F3FF', textColor: '#7C3AED' },
  { key: 'scheduled', label: 'Scheduled', color: '#F97316', bgColor: '#FFF7ED', textColor: '#C2410C' },
  { key: 'published', label: 'Published ✓', color: '#16A34A', bgColor: '#F0FDF4', textColor: '#15803D' },
  { key: 'archived', label: 'Archived', color: '#6B7280', bgColor: '#F9FAFB', textColor: '#4B5563' },
] as const

export const LINKEDIN_POST_FORMATS = [
  'text', 'image', 'carousel', 'video', 'poll', 'document', 'repost',
] as const

export const LINKEDIN_LEAD_STAGES = [
  { key: 'new', label: 'New', color: '#6366F1', bgColor: '#EEF2FF', textColor: '#4338CA' },
  { key: 'engaged', label: 'Engaged', color: '#8B5CF6', bgColor: '#F5F3FF', textColor: '#7C3AED' },
  { key: 'in_conversation', label: 'In Conversation', color: '#0EA5E9', bgColor: '#F0F9FF', textColor: '#0369A1' },
  { key: 'qualified', label: 'Qualified', color: '#F97316', bgColor: '#FFF7ED', textColor: '#C2410C' },
  { key: 'converted', label: 'Converted ✓', color: '#16A34A', bgColor: '#F0FDF4', textColor: '#15803D' },
  { key: 'lost', label: 'Lost', color: '#DC2626', bgColor: '#FEF2F2', textColor: '#B91C1C' },
] as const

export const LINKEDIN_LEAD_TYPES = [
  'student', 'mentor', 'college_tpo', 'partner', 'investor', 'other',
] as const

export const LINKEDIN_ENGAGEMENT_TYPES = [
  'comment', 'reaction', 'dm', 'connection_request', 'profile_view', 'inbound',
] as const

export interface NavItem {
  href: string
  label: string
  icon: string
  roles: string[]
  count?: 'invites' | 'hireLeads' | 'sessionRequests' // sidebar badge, from GET /atyant/queues/counts
}

export const NAV_ITEMS: { section: string; items: NavItem[] }[] = [
  {
    section: 'Overview', items: [
      { href: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.INTERN] },
    ]
  },
  {
    section: 'Pipeline', items: [
      { href: '/mentor-dashboard', label: 'Mentor Dashboard', icon: 'Gauge', roles: [ROLES.SUPER_ADMIN] },
      { href: '/students', label: 'Students', icon: 'GraduationCap', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER] },
      { href: '/sessions', label: 'Sessions', icon: 'Video', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER] },
      { href: '/journeys', label: 'Student Journeys', icon: 'Route', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER] },
      { href: '/mentor-invites', label: 'Mentor Invites', icon: 'UserPlus', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.INTERN], count: 'invites' },
      { href: '/partners', label: 'Partners', icon: 'Building2', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.INTERN] },
      { href: '/session-requests', label: 'Session Requests', icon: 'Hourglass', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER], count: 'sessionRequests' },
    ]
  },
  {
    section: 'Growth', items: [
      { href: '/linkedin', label: 'LinkedIn', icon: 'Linkedin', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.INTERN] },
      { href: '/instagram', label: 'Instagram', icon: 'Instagram', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.INTERN] },
      { href: '/hire-leads', label: 'Hire Leads', icon: 'Briefcase', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER], count: 'hireLeads' },
    ]
  },
  {
    section: 'Internal Ops', items: [
      { href: '/tasks', label: 'Tasks', icon: 'CheckSquare', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.INTERN] },
      { href: '/daily-update', label: 'Daily Update', icon: 'TrendingUp', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.INTERN] },
      { href: '/outreach', label: 'Outreach', icon: 'Target', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER] },
      { href: '/content', label: 'Content', icon: 'PenTool', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER] },
    ]
  },
  {
    section: 'Team', items: [
      { href: '/command-centre', label: 'Command Centre', icon: 'LayoutGrid', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER] },
      { href: '/settings', label: 'Settings', icon: 'Settings', roles: [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.INTERN] },
    ]
  },
]