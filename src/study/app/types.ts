export type StudentRow = {
  id: string;
  display_name: string;
  created_at: string;
};

export type SessionRow = {
  id: string;
  student_id: string;
  subject: string;
  topic: string;
  type: string;
  score: string | null;
  confidence: string | null;
  note: string | null;
  created_at: string;
};

export type SessionRecord = SessionRow & { signal: number };

export type StudentSummary = StudentRow & {
  sessionCount: number;
  testCount: number;
  averageSignal: number | null;
  lastStudied: string | null;
  hasCalendar: boolean;
  picture: string | null;
};

export type StudentCalendar = {
  url: string | null;
  ics: string | null;
};

export type SubjectStat = {
  subject: string;
  count: number;
  averageSignal: number | null;
  topics: TopicStat[];
  tracks: TopicStat[];
};

export type TestRow = {
  id: string;
  student_id: string;
  subject: string;
  track: string;
  title: string;
  type: string;
  score: string | null;
  confidence: string | null;
  note: string | null;
  created_at: string;
};

export type TestRecord = TestRow & { signal: number };

export type AccessKind = 'staff' | 'adult' | 'self';

export type UserRow = {
  id: string;
  email: string;
  display_name: string;
  google_sub: string;
  picture: string | null;
  created_at: string;
};

export type AccessRow = {
  id: string;
  user_id: string | null;
  email: string;
  student_id: string | null;
  kind: AccessKind;
  created_at: string;
};


// ======== 

export type CalendarEvent = {
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  location: string | null;
};

export type CalendarFeed = {
  connected: boolean;
  canEdit: boolean;
  source: 'url' | 'file' | null;
  feedUrl: string | null;
  events: CalendarEvent[];
  error: string | null;
};


export type TopicStat = {
  name: string;
  count: number;
  averageSignal: number | null;
  trend: 'up' | 'down' | 'flat';
  lastStudied: string;
};






export type ViewerInfo =
  | { role: 'staff'; userId: string }
  | { role: 'supervisor'; userId: string; studentId?: string; studentIds: string[]; writableIds: string[] }
  | { role: 'student'; userId: string; studentId: string }
  | { role: 'viewer'; userId: string; studentIds: string[] }
  | { role: 'pending'; userId: string };

export type RosterMember = {
  id: string;
  display_name: string;
  picture: string | null;
};

export type OwnedRoster = {
  id: string;
  name: string;
  join_code: string;
  owner_email: string;
  members: RosterMember[];
};

export type JoinedRoster = {
  id: string;
  name: string;
  owner_email: string;
  members: RosterMember[];
};

export type ShareRecord = {
  id: string;
  student_id: string;
  email: string;
};

