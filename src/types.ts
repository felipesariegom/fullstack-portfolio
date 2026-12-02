export type User = {
  id: number;
  name: string;
  username: string;
  is_staff: boolean;
};
export type Project = {
  id: number;
  name: string;
  location: string;
  description: string;
  owner: number;
};
export type Evidence = {
  id: number;
  filename: string;
  download_url: string;
  created_at: string;
};
export type History = {
  id: number;
  actor_name: string;
  message: string;
  created_at: string;
};
export type Commitment = {
  id: number;
  project: number;
  project_name: string;
  title: string;
  description: string;
  assignee: number;
  assignee_name: string;
  due_date: string;
  status: "pending" | "in_progress" | "completed";
  priority: "high" | "medium" | "low";
  evidence: Evidence[];
  history: History[];
};
export type Endpoint = { id: string; name: string; secret?: string };
export type Attempt = {
  number: number;
  status_code: number;
  message: string;
  created_at: string;
};
export type Event = {
  id: number;
  endpoint: string;
  endpoint_name: string;
  external_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  status: "pending" | "retrying" | "delivered" | "failed";
  attempt_count: number;
  next_attempt_at: string;
  received_at: string;
  attempts: Attempt[];
};
