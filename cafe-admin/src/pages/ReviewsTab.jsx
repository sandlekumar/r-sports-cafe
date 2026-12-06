import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { API_BASE_URL, SERVER_BASE_URL } from '../config.js';

export default function ReviewsTab({ getHeaders, getAuthHeaders }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL'); // 'ALL', 'PENDING', 'APPROVED'
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [error, setError] = useState('');
  
  const [form, setForm] = useState({
    name: '',
    rating: 5,
    tag: 'Cafe Dining',
    text: '',
    order: 0,
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      // Fetch all reviews for admin (includes pending, approved)
      const res = await fetch(`${API_BASE_URL}/reviews/admin/all`, { headers: getHeaders() });
      if (res.ok) {
        const d = await res.json();
        setReviews(d.data || []);
      } else {
        // Fallback to public endpoint if admin/all unavailable
        const resPublic = await fetch(`${API_BASE_URL}/reviews`);
        const dataPublic = await resPublic.json();
        setReviews(dataPublic.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id, newStatus) => {
    setActionId(id);
    try {
      const res = await fetch(`${API_BASE_URL}/reviews/${id}/status`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setReviews(prev => prev.map(r => r._id === id ? { ...r, status: newStatus } : r));
      }
    } catch (err) {
      console.error('Failed to update review status:', err);
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/reviews/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      if (res.ok) {
        setDeleteConfirm(null);
        setReviews(prev => prev.filter(r => r._id !== id));
      }
    } catch (err) {
      console.error('Failed to delete review', err);
    }
  };

  const handleSave = async () => {
    if (!form.name || !form.text) {
      setError('Name and review text are required.');
      return;
    }
    
    setSaving(true);
    setError('');
    
    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('rating', form.rating);
    formData.append('tag', form.tag);
    formData.append('text', form.text);
    formData.append('order', form.order);
    if (selectedFile) formData.append('image', selectedFile);

    try {
      const res = await fetch(`${API_BASE_URL}/reviews`, {
        method: 'POST',
        headers: { 'Authorization': getAuthHeaders()['Authorization'] },
        body: formData,
      });
      
      if (res.ok) {
        setShowModal(false);
        fetchReviews();
      } else {
        const data = await res.json();
        setError(data.error?.message || 'Failed to save review');
      }
    } catch (err) {
      setError('Network error saving review');
    } finally {
      setSaving(false);
    }
  };

  const pendingCount = reviews.filter(r => r.status === 'PENDING').length;
  const filteredReviews = reviews.filter(r => {
    if (filter === 'PENDING') return r.status === 'PENDING';
    if (filter === 'APPROVED') return r.status === 'APPROVED' || !r.status;
    return true;
  });

  if (loading) {
    return <div className="p-8 text-center text-[#6b7280]">Loading reviews...</div>;
  }

  return (
    <motion.div key="reviews" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      
      {/* Top Header & Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {[
            { id: 'ALL', label: 'All Reviews', count: reviews.length },
            { id: 'PENDING', label: 'Pending Approval', count: pendingCount, highlight: pendingCount > 0 },
            { id: 'APPROVED', label: 'Live on Website', count: reviews.filter(r => r.status === 'APPROVED' || !r.status).length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className="px-3.5 py-1.5 rounded-xl text-[12px] font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
              style={{
                background: filter === tab.id ? '#1a1a2e' : 'rgba(255,255,255,0.7)',
                color: filter === tab.id ? '#ffffff' : '#6b7280',
                border: filter === tab.id ? '1px solid #1a1a2e' : '1px solid rgba(0,0,0,0.08)',
              }}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${tab.highlight ? 'bg-amber-500 text-white font-bold animate-pulse' : 'bg-black/10 text-current'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <button 
          onClick={() => {
            setForm({ name: '', rating: 5, tag: 'Cafe Dining', text: '', order: 0 });
            setSelectedFile(null);
            setError('');
            setShowModal(true);
          }} 
          className="glass-btn-primary flex items-center gap-1.5"
        >
          <span className="text-[16px] leading-none">+</span> Add Review Manually
        </button>
      </div>

      {/* Reviews Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredReviews.map(review => {
          const isPending = review.status === 'PENDING';
          const isRejected = review.status === 'REJECTED';

          return (
            <div 
              key={review._id} 
              className="glass-card flex flex-col justify-between overflow-hidden relative group p-5 transition-all"
              style={{
                border: isPending ? '2px solid #f59e0b' : '1px solid rgba(0,0,0,0.06)',
                background: isPending ? 'rgba(254, 243, 199, 0.25)' : 'white',
              }}
            >
              {/* Card Header: Reviewer info + Status badge */}
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-sans font-bold text-[15px] text-[#1a1a2e]">{review.name}</h3>
                      {review.isVerified && (
                        <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          ✓ Verified
                        </span>
                      )}
                    </div>
                    <span className="inline-block text-[10px] font-bold tracking-wider uppercase text-[#AA771C] bg-[#D4AF37]/10 px-2 py-0.5 rounded mt-1">
                      {review.tag || 'Cafe Dining'}
                    </span>
                  </div>

                  {/* Status Badge */}
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    isPending ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                    isRejected ? 'bg-red-100 text-red-700' :
                    'bg-emerald-100 text-emerald-800'
                  }`}>
                    {review.status || 'APPROVED'}
                  </span>
                </div>

                {/* Star Rating */}
                <div className="flex gap-0.5 text-amber-400 mb-2.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className="text-[15px]">
                      {i < (review.rating || 5) ? '★' : '☆'}
                    </span>
                  ))}
                  <span className="text-[11px] font-bold text-gray-500 ml-1">({review.rating || 5}.0)</span>
                </div>

                {/* Review Text */}
                <p className="text-[13px] text-[#4b5563] leading-relaxed mb-4 italic">
                  "{review.text || 'No comment provided.'}"
                </p>

                {/* Review Image (if customer uploaded a photo) */}
                {review.imageUrl && (
                  <div className="h-36 rounded-xl overflow-hidden bg-gray-50 mb-4 border border-gray-100">
                    <img 
                      src={review.imageUrl.startsWith('http') ? review.imageUrl : `${SERVER_BASE_URL}${review.imageUrl}`} 
                      alt={review.name} 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                )}
              </div>

              {/* Card Footer: Moderation Actions */}
              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-[#9ca3af]">
                <span>{new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>

                <div className="flex items-center gap-2">
                  {isPending && (
                    <button
                      onClick={() => handleStatusUpdate(review._id, 'APPROVED')}
                      disabled={actionId === review._id}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] flex items-center gap-1 shadow-sm transition-all"
                    >
                      ✓ Approve
                    </button>
                  )}

                  {review.status === 'APPROVED' && (
                    <button
                      onClick={() => handleStatusUpdate(review._id, 'REJECTED')}
                      disabled={actionId === review._id}
                      className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-[11px] transition-all"
                    >
                      Hide
                    </button>
                  )}

                  <button 
                    onClick={() => setDeleteConfirm(review)} 
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete review permanently"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><line x1="10" y1="11" x2="10" y2="17" /><line x1="14" y1="11" x2="14" y2="17" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredReviews.length === 0 && (
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 bg-[#f8f9fa] border border-[rgba(0,0,0,0.05)]">
            <span className="text-[24px]">💬</span>
          </div>
          <h3 className="font-sans font-bold text-[16px] text-[#1a1a2e] mb-1">No Reviews in this view</h3>
          <p className="text-[13px] text-[#6b7280] max-w-sm mx-auto">
            {filter === 'PENDING' ? 'All customer reviews have been reviewed!' : 'Customer reviews submitted on the website will appear here.'}
          </p>
        </div>
      )}

      {/* CREATE MODAL */}
      <AnimatePresence>
        {showModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="glass-modal-backdrop" onClick={() => setShowModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.96, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 16 }} className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="glass-modal w-full max-w-md p-7 md:p-8 max-h-[90vh] overflow-y-auto">
                <div className="flex items-start justify-between mb-5">
                  <div>
                    <h2 className="font-sans font-bold text-[20px] text-[#1a1a2e] tracking-tight">Add Customer Review</h2>
                    <p className="text-[12px] text-[#9ca3af] mt-0.5">Post an approved review directly to the website.</p>
                  </div>
                  <button onClick={() => setShowModal(false)} className="glass-btn-icon flex-shrink-0">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold tracking-[0.16em] uppercase text-[#9ca3af] mb-1.5">Reviewer Name *</label>
                    <input type="text" placeholder="e.g. Arun Kumar" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className="glass-input" />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold tracking-[0.16em] uppercase text-[#9ca3af] mb-1.5">Star Rating</label>
                      <select 
                        value={form.rating} 
                        onChange={(e) => setForm({...form, rating: parseInt(e.target.value) || 5})}
                        className="glass-input cursor-pointer"
                      >
                        <option value="5">⭐⭐⭐⭐⭐ 5 Stars</option>
                        <option value="4">⭐⭐⭐⭐ 4 Stars</option>
                        <option value="3">⭐⭐⭐ 3 Stars</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold tracking-[0.16em] uppercase text-[#9ca3af] mb-1.5">Experience Category</label>
                      <select 
                        value={form.tag} 
                        onChange={(e) => setForm({...form, tag: e.target.value})}
                        className="glass-input cursor-pointer"
                      >
                        <option value="Cafe Dining">Cafe Dining</option>
                        <option value="Turf Match">Turf Match</option>
                        <option value="Birthday Party">Birthday Party</option>
                        <option value="Food & Desserts">Food & Desserts</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold tracking-[0.16em] uppercase text-[#9ca3af] mb-1.5">Review Story *</label>
                    <textarea 
                      placeholder="e.g. Best burgers and hot coffee in Thoothukudi! The atmosphere is unbeatable." 
                      value={form.text} 
                      onChange={(e) => setForm({...form, text: e.target.value})} 
                      className="glass-input resize-none h-24" 
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold tracking-[0.16em] uppercase text-[#9ca3af] mb-1.5">Customer Photo (Optional)</label>
                    <input type="file" ref={fileInputRef} onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} accept="image/*" className="w-full text-[13px] file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-[12px] file:font-semibold file:bg-[#f8f9fa] file:text-[#1a1a2e] hover:file:bg-[#e2e8f0]" />
                  </div>

                  {error && <div className="px-4 py-2.5 rounded-xl text-[12px] bg-red-50 border border-red-200 text-red-700">{error}</div>}

                  <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[rgba(0,0,0,0.07)]">
                    <button onClick={() => setShowModal(false)} className="glass-btn-secondary">Cancel</button>
                    <button onClick={handleSave} disabled={saving} className="glass-btn-primary">
                      {saving ? 'Publishing...' : 'Publish Review'}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteConfirm && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="glass-modal-backdrop" onClick={() => setDeleteConfirm(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="glass-modal w-full max-w-sm p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4 text-xl">
                  🗑️
                </div>
                <h3 className="font-bold text-[16px] text-gray-900 mb-2">Delete this review?</h3>
                <p className="text-[13px] text-gray-600 mb-6">Are you sure you want to delete the review from "{deleteConfirm.name}"? This cannot be undone.</p>
                <div className="flex items-center justify-center gap-3">
                  <button onClick={() => setDeleteConfirm(null)} className="glass-btn-secondary px-4 py-2">Cancel</button>
                  <button onClick={() => handleDelete(deleteConfirm._id)} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-[13px] transition-all">
                    Yes, Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
