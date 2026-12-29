import { AttendanceAPI, FeesAPI, GradesAPI, StudentsAPI } from "../api/services";
import { downloadCsvFile } from "../api/client";
import { useApp } from "../context/AppContext";

const REPORT_CARDS = [
  {
    title: "Students Directory CSV",
    description: "Exports roll numbers, contact details, courses, departments, semesters, sections, and statuses.",
    filename: "students-report.csv",
    url: StudentsAPI.exportUrl,
    tag: "Academic",
  },
  {
    title: "Attendance Log CSV",
    description: "Exports dated attendance records for every student and course along with remarks.",
    filename: "attendance-report.csv",
    url: AttendanceAPI.exportUrl,
    tag: "Attendance",
  },
  {
    title: "Grades & Transcripts CSV",
    description: "Exports assessment marks, maximum scores, calculated percentages, and letter grades.",
    filename: "grades-report.csv",
    url: GradesAPI.exportUrl,
    tag: "Exams",
  },
  {
    title: "Fee Invoices & Balance CSV",
    description: "Exports billed amounts, total collected, remaining balances, due dates, and statuses.",
    filename: "fees-report.csv",
    url: FeesAPI.exportUrl,
    tag: "Finance",
  },
];

export default function ReportsPage() {
  const { pushToast } = useApp();

  function handleDownload(report) {
    downloadCsvFile(report.url, report.filename);
    pushToast(`Downloading ${report.filename}...`, "info");
  }

  return (
    <div className="stack-md">
      <div className="card">
        <div className="toolbar">
          <div>
            <h3>Export Center</h3>
            <p className="muted-sm">Download RFC-4180 CSV reports generated live from MongoDB.</p>
          </div>
          <button type="button" className="btn secondary small" onClick={() => window.print()}>
            Print View
          </button>
        </div>

        <div className="entity-grid">
          {REPORT_CARDS.map((report) => (
            <article key={report.filename} className="entity-card">
              <div className="entity-card-top">
                <span className="tag">{report.tag}</span>
                <span className="mono muted-sm">{report.filename}</span>
              </div>
              <h3>{report.title}</h3>
              <p className="entity-desc">{report.description}</p>
              <div className="entity-actions">
                <button type="button" className="btn primary small" onClick={() => handleDownload(report)}>
                  Download CSV
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Lab &amp; Project Documentation Quick Reference</h3>
        <ul className="checklist-list">
          <li><strong>API Reference:</strong> All endpoints are documented in <code>docs/API.md</code></li>
          <li><strong>System Architecture:</strong> Data model relationships and flow are in <code>docs/ARCHITECTURE.md</code></li>
          <li><strong>Seed Demo Data:</strong> Run <code>npm --prefix backend run seed</code> to populate realistic records</li>
          <li><strong>Unit Tests:</strong> Run <code>npm --prefix backend test</code> to execute Node.js built-in tests</li>
        </ul>
      </div>
    </div>
  );
}
