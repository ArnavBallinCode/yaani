import { useState } from "react";
import { initialFollowUp, loanReport, reportText, statuses, type FollowUp, type ReportData } from "@/lib/loan-report";

interface Props extends ReportData {
  tracker?: [FollowUp, (next: FollowUp) => void];
}

export function LoanReport({ tracker, ...data }: Props) {
  const local = useState(initialFollowUp);
  const [follow, setFollow] = tracker ?? local;
  const t = reportText[data.lang];

  function download() {
    const file = new Blob([loanReport(data, follow)], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = `yaani-loan-${data.lang}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <section className="message">
      <h2>{t.title}</h2>
      <p className="fine">{t.hint}</p>
      <div className="numbers">
        <div>
          <label htmlFor="loan-status">{t.status}</label>
          <select
            id="loan-status" autoComplete="off" value={follow.status}
            style={{ font: "inherit", color: "inherit", background: "var(--paper)", minHeight: 60, padding: 10, borderRadius: 12, minWidth: 0 }}
            onChange={(event) => setFollow({ ...follow, status: event.target.value as FollowUp["status"] })}
          >
            {statuses.map((status) => <option key={status} value={status}>{t.options[status]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="loan-date">{t.date}</label>
          <input
            id="loan-date" type="date" autoComplete="off" value={follow.date}
            onChange={(event) => setFollow({ ...follow, date: event.target.value })}
          />
        </div>
        <button type="button" className="button second go" onClick={download}>{t.download}</button>
      </div>
    </section>
  );
}
