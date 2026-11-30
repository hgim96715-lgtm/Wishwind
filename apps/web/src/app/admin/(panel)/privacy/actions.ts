"use server";

import { revalidatePath, refresh } from "next/cache";
import { AdminApiError, adminSend } from "@/lib/admin/session";
import type { ActionState } from "@/lib/admin/types";

export async function savePrivacyPolicy(_: ActionState, form: FormData): Promise<ActionState> {
  const content = String(form.get("content") ?? "").trim();
  if (!content) return { error: "내용을 입력해 주세요." };
  if (content.length > 30000) return { error: "내용은 30,000자 이하여야 합니다." };
  try { await adminSend("/privacy-policy", "PUT", { content }); }
  catch (error) { if (error instanceof AdminApiError) return { error: error.message }; throw error; }
  revalidatePath("/privacy");
  refresh();
  return { ok: "저장했습니다. 공개 개인정보 처리방침에 반영됩니다." };
}
