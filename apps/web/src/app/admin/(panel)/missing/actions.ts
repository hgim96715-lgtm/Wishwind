"use server";
import { updateTag, revalidatePath } from "next/cache";
import { adminSend, AdminApiError } from "@/lib/admin/session";
import type { ActionState } from "@/lib/admin/types";

export async function saveMissingVisibility(_: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get("id") ?? "");
  try { await adminSend(`/missing/${encodeURIComponent(id)}/briefing`, "PUT", { excluded: form.get("excluded") === "on" }); }
  catch (error) { if (error instanceof AdminApiError) return { error: error.message }; throw error; }
  updateTag("briefing");
  revalidatePath("/admin/missing");
  return { ok: "바람 브리핑 노출 설정을 저장했습니다." };
}
