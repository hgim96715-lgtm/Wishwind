/**
 * 클립보드 복사. 클립보드 권한이 막힌 곳(앱 안 브라우저, 데스크톱 앱 미리보기 등)은 예전 방식(execCommand)으로 한 번 더 시도함
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
