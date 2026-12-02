import type { UserRole } from "@/lib/roles";

export type User = {
  id: string;
  /** Only included for the signed-in user viewing their own account. */
  email?: string;
  name: string;
  major: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  githubUsername: string;
  skills: string[];
  role: UserRole;
  createdAt: string;
};

export function toPublicUser(user: User): User {
  return {
    id: user.id,
    name: user.name,
    major: user.major,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    coverUrl: user.coverUrl,
    githubUsername: user.githubUsername,
    skills: user.skills,
    // Never advertise privileged roles in public/directory payloads.
    role: "user",
    createdAt: user.createdAt,
  };
}

export type Project = {
  id: string;
  title: string;
  description: string;
  category: string;
  imageUrl: string;
  techStack: string[];
  authorId: string;
  authorName?: string;
  featured: boolean;
  likes: number;
  comments: number;
  bookmarked?: boolean;
  liked?: boolean;
  createdAt: string;
};

export type Idea = {
  id: string;
  title: string;
  description: string;
  category: string;
  imageUrl: string;
  authorId: string;
  authorName?: string;
  likes: number;
  comments: number;
  bookmarked?: boolean;
  liked?: boolean;
  createdAt: string;
};

export type Comment = {
  id: string;
  content: string;
  userId: string;
  userName: string;
  projectId: string | null;
  ideaId: string | null;
  createdAt: string;
};

export type EventStatus = "pending" | "approved" | "rejected";

export type HackathonEvent = {
  id: string;
  title: string;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  url: string;
  status: EventStatus;
  submittedBy?: string | null;
  submitterName?: string | null;
  normalizedUrl?: string;
  rejectionReason?: string;
};

export const PROJECT_CATEGORIES = ["All", "Mobile", "Web", "AI"] as const;
export const SKILL_FILTERS = ["All", "Python", "Java", "UI/UX", "React"] as const;
