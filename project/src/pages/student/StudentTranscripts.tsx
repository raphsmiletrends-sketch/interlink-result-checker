import React, { useEffect, useState } from 'react';
import { ScrollText, Plus, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useStudentAuth } from '../../contexts/StudentAuthContext';
import { supabase } from '../../lib/supabase';
import Modal from '../../components/ui/Modal';

const statusIcons: Record<string, React.ReactNode> = {
  pending: <Clock size={14} className="text-amber-500" />,
  processing: <AlertCircle size={14} className="text-blue-500" />,
  completed: <CheckCircle size={14} className="text-emerald-500" />,
  rejected: <XCircle size={14} className="text-red-500" />,
};

const statusColors: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  processing: 'bg-blue-50 text-blue-700 border-blue-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
};

export default function StudentTranscripts() {
  const { session } = useStudentAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => { loadRequests(); }, []);

  const loadRequests = async () => {
    const { data } = await supabase
      .from('transcript_requests')
      .select('*')
      .eq('student_id', session!.studentId)
      .order('created_at', { ascending: false });
    setRequests(data || []);
    setLoading(false);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    await supabase.from('transcript_requests').insert({
      student_id: session!.studentId,
      purpose: purpose || null,
      delivery_address: deliveryAddress || null,
    });
    setSubmitting(false);
    setShowModal(false);
    setSuccess(true);
    setPurpose(''); setDeliveryAddress('');
    loadRequests();
    setTimeout(() => setSuccess(false), 4000);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transcript Requests</h1>
          <p className="text-gray-500 text-sm mt-0.5">Request official academic transcripts</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2 text-sm py-2">
          <Plus size={15} /> New Request
        </button>
      </div>

      {success && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 mb-4 text-sm text-emerald-700">
          <CheckCircle size={15} /> Your transcript request has been submitted successfully.
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : requests.length === 0 ? (
        <div className="card p-12 text-center">
          <ScrollText size={40} className="text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-500 mb-2">No Transcript Requests</h3>
          <p className="text-gray-400 text-sm">You haven't made any transcript requests yet. Click "New Request" to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    {statusIcons[r.status]}
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusColors[r.status]}`}>
                      {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-1"><span className="text-gray-500">Purpose:</span> {r.purpose || '—'}</p>
                  {r.delivery_address && <p className="text-sm text-gray-600 mb-1"><span className="text-gray-500">Address:</span> {r.delivery_address}</p>}
                  {r.admin_note && (
                    <div className="mt-2 bg-blue-50 border border-blue-100 rounded-lg p-2.5 text-xs text-blue-700">
                      <span className="font-medium">Admin Note:</span> {r.admin_note}
                    </div>
                  )}
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-gray-400">{new Date(r.created_at).toLocaleDateString()}</p>
                  {r.resolved_at && <p className="text-xs text-gray-400 mt-0.5">Resolved: {new Date(r.resolved_at).toLocaleDateString()}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="New Transcript Request">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Purpose of Request</label>
            <input value={purpose} onChange={(e) => setPurpose(e.target.value)} className="input-field" placeholder="e.g., Post-graduate application, Employment, Further studies..." />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Delivery Address (Optional)</label>
            <textarea value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} className="input-field h-24 resize-none" placeholder="Address where the transcript should be sent..." />
          </div>
          <p className="text-xs text-gray-400 bg-gray-50 p-3 rounded-xl">
            Your request will be reviewed by the academic registry. You will be notified once it is ready for collection or dispatch. Processing typically takes 3–5 working days.
          </p>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSubmit} disabled={submitting} className="btn-primary flex items-center gap-2">
            {submitting ? <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Plus size={14} />}
            Submit Request
          </button>
        </div>
      </Modal>
    </div>
  );
}
