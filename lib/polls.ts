export type PollChoice = 'agree' | 'disagree';
export type PollMember = { id: string; name: string; avatar?: string | null };
export type PollPosition = { x: number; y: number };
export type PollVote = { member: PollMember; choice: PollChoice; position?: PollPosition };
export type LivePoll = {
  id: string;
  title: string;
  description?: string;
  author: PollMember;
  createdAt: string;
  votes: PollVote[];
  status: 'open' | 'closing' | 'closed';
  closesAt: string | null;
  result: { agree: number; disagree: number } | null;
};
export type PollPageData = {
  polls: LivePoll[];
  canCreate: boolean;
  isAdmin: boolean;
  delegates: string[];
  members: PollMember[];
  me: PollMember | null;
};
