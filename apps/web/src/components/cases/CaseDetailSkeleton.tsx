/** 사건 파일 로딩 자리표시. "use cache"가 없는 파일이라 클라이언트 컴포넌트에서도 가져올 수 있음 */
export function CaseDetailSkeleton() {
  return (
    <div role="status" aria-label="사건 정보를 불러오는 중" className="sk-stack" style={{ gap: "0.9rem" }}>
      <div className="sk-row"><span className="sk-line" style={{ width: "5rem" }} /><span className="sk-line" style={{ width: "4rem" }} /></div>
      <span className="sk-line sk-line--xl" style={{ width: "min(100%, 28rem)" }} />
      <span className="sk-line sk-line--lg" style={{ width: "min(70%, 18rem)" }} />
      <div className="sk-row" style={{ marginTop: "0.4rem" }}><span className="sk" style={{ width: "7rem", height: "2.6rem", borderRadius: "999px" }} /><span className="sk" style={{ width: "6rem", height: "2.6rem", borderRadius: "999px" }} /></div>
      <div className="sk-row" style={{ marginTop: "0.8rem" }}>{[0, 1, 2].map((i) => <span key={i} className="sk-line sk-line--lg" style={{ width: "4.6rem" }} />)}</div>
      <div className="sk-panel sk-stack" style={{ marginTop: "0.6rem" }}>
        <span className="sk-line" style={{ width: "96%" }} /><span className="sk-line" style={{ width: "88%" }} /><span className="sk-line" style={{ width: "92%" }} /><span className="sk-line" style={{ width: "60%" }} />
      </div>
    </div>
  );
}
