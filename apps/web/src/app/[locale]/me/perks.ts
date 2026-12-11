/** 로그인하면 좋은 점 (수사 노트·형량 의견·바람개비는 로그인 없이도 남길 수 있음. 로그인하면 그 기록이 계정으로 합쳐짐) */
export function loginPerks(en: boolean): [string, string][] {
  return en
    ? [
        ["Keep your records safe", "Without signing in, what you leave lives only in this browser. Sign in and it's kept in your account."],
        ["Any device", "Pick up your notes and pinwheels on your phone or computer."],
        ["Everything in one place", "See your answers, questions, sentence views and pinwheels on your My page."],
        ["Your own name", "Use a nickname of your own instead of a random wind name."],
      ]
    : [
        ["기록 지키기", "로그인 없이 남긴 기록은 이 브라우저에만 있어요. 로그인하면 계정에 안전하게 보관돼요."],
        ["어느 기기에서든", "휴대폰에서 남긴 수사 노트와 바람개비를 컴퓨터에서도 이어 봐요."],
        ["한곳에 모아 보기", "내가 남긴 답변·질문·형량 의견·바람개비를 마이페이지에서 모아 봐요."],
        ["내 닉네임", "무작위 바람 이름 대신 내가 정한 닉네임으로 남겨요."],
      ];
}
