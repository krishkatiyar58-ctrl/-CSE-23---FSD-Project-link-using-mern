import { useCallback, useEffect, useState } from "react";
import { AuditAPI } from "../api/services";
import { useApp } from "../context/AppContext";
import { useDebounce } from "../hooks/useDebounce";
import { Badge, EmptyState, LoadingSpinner, Pagination } from "../components/UI";
import { formatDateTime } from "../utils/formatters";

const ACTION_OPTIONS = ["All", "CREATE", "UPDATE", "DELETE", "PAYMENT", "BULK_MARK", "IMPORT", "EXPORT", "LOGIN"];

export default function AuditLogsPage() {
  const { pushToast, refreshKey } = useApp();
  const [logs, setLogs] = useState([]);
  const [entities, setEntities] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [entity, setEntity] = useState("All");
  const [action, setAction] = useState("All");
  const [loading, setLoading] = useState(true);

  const debouncedSearch = useDebounce(search, 250);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await AuditAPI.list({
        page,
        limit: 20,
        search: debouncedSearch,
        entity,
        action,
      });
      setLogs(res.logs || []);
      setEntities(res.entities || []);
      setPagination(res.pagination || null);
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, entity, action, pushToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs, refreshKey]);

  return (
    <div className="card">
      <div className="toolbar">
        <div className="filter-group">
          <input
            type="search"
            placeholder="Search summary or actor..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }}>
            <option value="All">All Entities</option>
            {entities.map((ent) => <option key={ent} value={ent}>{ent}</option>)}
          </select>
          <select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>
            {ACTION_OPTIONS.map((act) => (
              <option key={act} value={act}>{act === "All" ? "All Actions" : act}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading audit history..." />
      ) : logs.length === 0 ? (
        <EmptyState
          title="No audit events"
          description="Operational actions will be recorded here automatically."
        />
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Timestamp</th><th>Action</th><th>Entity</th><th>Actor</th><th>Summary</th></tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td className="muted-sm">{formatDateTime(log.createdAt)}</td>
                    <td><Badge tone={log.action === "DELETE" ? "danger" : log.action === "PAYMENT" ? "success" : "info"}>{log.action}</Badge></td>
                    <td>{log.entity}</td>
                    <td>
                      <div>{log.actor}</div>
                      <div className="muted-sm">{log.actorRole}</div>
                    </td>
                    <td>{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
