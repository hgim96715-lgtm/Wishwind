import { createContext } from "react";

/** CaseFileLink가 서류철을 여는 동안 true. SheetPending이 링크 상태 대신 이 값을 읽어 임시 시트를 띄움 */
export const CaseFileLinkPending = createContext(false);
