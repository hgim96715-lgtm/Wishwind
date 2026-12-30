"use server";
import { adminGet, adminSend, AdminApiError } from "@/lib/admin/session";
export type Workspace = { instagramGoal: string; siteGoal: string; experiment: string; observation: string; mondayPlan?: string; wednesdayPlan?: string; dailyPlan?: string; publishingPlans?: { schedule: string; content: string }[]; calendarEvents?: { id: string; date: string; title: string }[]; instagramMetric?: "reelViews" | "followers"; siteMetric?: "visitors7" | "views7"; instagramTarget?: string; siteTarget?: string; instagramStartedOn?: string; siteStartedOn?: string };
export type WorkspaceRecord = { data: Workspace | null; revision: number; updatedAt: string | null };
export async function loadWorkspace(): Promise<{ record?: WorkspaceRecord; error?: string }> {
  try { return { record: await adminGet<WorkspaceRecord>("/growth-workspace") }; }
  catch (error) { if (error instanceof AdminApiError) return { error: error.message }; throw error; }
}
export async function saveWorkspace(data: Workspace, revision: number): Promise<{ record?: WorkspaceRecord; error?: string }> {
  try { return { record: await adminSend<WorkspaceRecord>("/growth-workspace", "PUT", { data, revision }) }; }
  catch (error) { if (error instanceof AdminApiError) return { error: error.message }; throw error; }
}
