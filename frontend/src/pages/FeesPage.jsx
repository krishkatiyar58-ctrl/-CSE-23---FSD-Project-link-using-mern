import { useCallback, useEffect, useState } from "react";
import { FeesAPI, StudentsAPI } from "../api/services";
import { downloadCsvFile } from "../api/client";
import { useApp } from "../context/AppContext";
import { useModal } from "../hooks/useModal";
import { FeeFormModal, PaymentModal } from "../components/EntityModals";
import { Badge, ConfirmDialog, EmptyState, LoadingSpinner, StatCard } from "../components/UI";
import { FEE_CATEGORIES, formatCurrency, formatDate, getStatusTone } from "../utils/formatters";

export default function FeesPage() {
  const { pushToast, refreshKey } = useApp();
  const [fees, setFees] = useState([]);
  const [summary, setSummary] = useState({
    totalBilled: 0,
    totalCollected: 0,
    totalPending: 0,
    overdueCount: 0,
  });
  const [students, setStudents] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const feeModal = useModal();
  const payModal = useModal();
  const deleteDialog = useModal();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [feeRes, stuRes] = await Promise.all([
        FeesAPI.list({ status: statusFilter, category: categoryFilter, limit: 80 }),
        StudentsAPI.list({ limit: 100 }),
      ]);
      setFees(feeRes.fees || []);
      setSummary(feeRes.summary || summary);
      setStudents(stuRes.students || []);
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, pushToast]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  async function handleCreateFee(payload) {
    setBusy(true);
    try {
      await FeesAPI.create(payload);
      pushToast("Fee invoice created.");
      feeModal.close();
      await loadData();
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handlePayment(payload) {
    if (!payModal.data) return;
    setBusy(true);
    try {
      await FeesAPI.recordPayment(payModal.data._id, payload);
      pushToast("Payment recorded successfully.");
      payModal.close();
      await loadData();
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!deleteDialog.data) return;
    setBusy(true);
    try {
      await FeesAPI.remove(deleteDialog.data._id);
      pushToast("Invoice deleted.");
      deleteDialog.close();
      await loadData();
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-md">
      <section className="stats-grid cols-4">
        <StatCard label="Total Billed" value={formatCurrency(summary.totalBilled)} tone="primary" />
        <StatCard label="Collected" value={formatCurrency(summary.totalCollected)} tone="success" />
        <StatCard label="Pending Balance" value={formatCurrency(summary.totalPending)} tone="warning" />
        <StatCard label="Overdue Invoices" value={summary.overdueCount} tone="danger" />
      </section>

      <div className="card">
        <div className="toolbar">
          <div className="filter-group">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Partial">Partial</option>
              <option value="Paid">Paid</option>
              <option value="Overdue">Overdue</option>
            </select>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="All">All Categories</option>
              {FEE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="action-group">
            <button
              type="button"
              className="btn secondary small"
              onClick={() => downloadCsvFile(FeesAPI.exportUrl, "fees-report.csv")}
            >
              Export CSV
            </button>
            <button type="button" className="btn primary small" onClick={() => feeModal.open()}>
              + Create Invoice
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading invoices..." />
        ) : fees.length === 0 ? (
          <EmptyState
            title="No fee invoices"
            description="Create a student invoice to track tuition, exam, or hostel payments."
            actionLabel="+ Create Invoice"
            onAction={() => feeModal.open()}
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Student</th>
                  <th>Title</th>
                  <th>Amount</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {fees.map((inv) => {
                  const balance = Math.max(0, inv.amount - inv.paidAmount);
                  return (
                    <tr key={inv._id}>
                      <td className="mono">{inv.invoiceNumber}</td>
                      <td>
                        <strong>{inv.student?.name || "—"}</strong>
                        <div className="muted-sm">{inv.student?.rollNumber}</div>
                      </td>
                      <td>
                        {inv.title}
                        <div className="muted-sm">{inv.category}</div>
                      </td>
                      <td>{formatCurrency(inv.amount)}</td>
                      <td>{formatCurrency(inv.paidAmount)}</td>
                      <td><strong>{formatCurrency(balance)}</strong></td>
                      <td>{formatDate(inv.dueDate)}</td>
                      <td><Badge tone={getStatusTone(inv.status)}>{inv.status}</Badge></td>
                      <td>
                        <div className="row-actions">
                          {balance > 0 && (
                            <button type="button" className="btn small edit" onClick={() => payModal.open(inv)}>
                              Pay
                            </button>
                          )}
                          <button type="button" className="btn small danger-soft" onClick={() => deleteDialog.open(inv)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <FeeFormModal
        isOpen={feeModal.isOpen}
        students={students}
        busy={busy}
        onClose={feeModal.close}
        onSubmit={handleCreateFee}
      />

      <PaymentModal
        isOpen={payModal.isOpen}
        invoice={payModal.data}
        busy={busy}
        onClose={payModal.close}
        onSubmit={handlePayment}
      />

      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Delete Invoice"
        message={deleteDialog.data ? `Delete invoice ${deleteDialog.data.invoiceNumber}?` : ""}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={deleteDialog.close}
      />
    </div>
  );
}
