import { useCallback, useEffect, useState } from "react";
import { AnnouncementsAPI } from "../api/services";
import { useApp } from "../context/AppContext";
import { useDebounce } from "../hooks/useDebounce";
import { useModal } from "../hooks/useModal";
import { AnnouncementFormModal } from "../components/EntityModals";
import { Badge, ConfirmDialog, EmptyState, LoadingSpinner } from "../components/UI";
import {
  ANNOUNCEMENT_CATEGORIES,
  PRIORITY_OPTIONS,
  formatDateTime,
  getStatusTone,
} from "../utils/formatters";

export default function AnnouncementsPage() {
  const { pushToast, refreshKey } = useApp();
  const [announcements, setAnnouncements] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [priority, setPriority] = useState("All");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const debouncedSearch = useDebounce(search, 250);
  const formModal = useModal();
  const deleteDialog = useModal();

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await AnnouncementsAPI.list({
        search: debouncedSearch,
        category,
        priority,
      });
      setAnnouncements(res.announcements || []);
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, priority, pushToast]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements, refreshKey]);

  async function handleSave(payload) {
    setBusy(true);
    try {
      if (formModal.data?._id) {
        await AnnouncementsAPI.update(formModal.data._id, payload);
        pushToast("Announcement updated.");
      } else {
        await AnnouncementsAPI.create(payload);
        pushToast("Announcement published.");
      }
      formModal.close();
      await loadAnnouncements();
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePin(item) {
    try {
      await AnnouncementsAPI.togglePin(item._id);
      pushToast(item.pinned ? "Unpinned from Dashboard." : "Pinned to Dashboard.");
      await loadAnnouncements();
    } catch (err) {
      pushToast(err.message, "error");
    }
  }

  async function handleDelete() {
    if (!deleteDialog.data) return;
    setBusy(true);
    try {
      await AnnouncementsAPI.remove(deleteDialog.data._id);
      pushToast("Announcement deleted.");
      deleteDialog.close();
      await loadAnnouncements();
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-md">
      <div className="card">
        <div className="toolbar">
          <div className="filter-group">
            <input
              type="search"
              placeholder="Search announcements..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="All">All Categories</option>
              {ANNOUNCEMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="All">All Priorities</option>
              {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <button type="button" className="btn primary small" onClick={() => formModal.open(null)}>
            + New Announcement
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading announcements..." />
        ) : announcements.length === 0 ? (
          <EmptyState
            title="No announcements yet"
            description="Publish notices, exam dates, or campus events."
            actionLabel="+ New Announcement"
            onAction={() => formModal.open(null)}
          />
        ) : (
          <div className="notice-board">
            {announcements.map((item) => (
              <article key={item._id} className={`notice-card ${item.pinned ? "pinned" : ""}`}>
                <div className="notice-top">
                  <div className="badge-row">
                    {item.pinned && <Badge tone="primary">Pinned</Badge>}
                    <Badge tone={getStatusTone(item.priority)}>{item.priority}</Badge>
                    <Badge tone="neutral">{item.category}</Badge>
                    <span className="muted-sm">Audience: {item.audience}</span>
                  </div>
                  <span className="muted-sm">{formatDateTime(item.publishedAt)}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.content}</p>
                <div className="notice-footer">
                  <span className="muted-sm">By {item.author}</span>
                  <div className="row-actions">
                    <button type="button" className="btn small ghost" onClick={() => handleTogglePin(item)}>
                      {item.pinned ? "Unpin" : "Pin"}
                    </button>
                    <button type="button" className="btn small edit" onClick={() => formModal.open(item)}>
                      Edit
                    </button>
                    <button type="button" className="btn small danger-soft" onClick={() => deleteDialog.open(item)}>
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <AnnouncementFormModal
        isOpen={formModal.isOpen}
        announcement={formModal.data}
        busy={busy}
        onClose={formModal.close}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Delete Announcement"
        message={deleteDialog.data ? `Delete "${deleteDialog.data.title}"?` : ""}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={deleteDialog.close}
      />
    </div>
  );
}
