import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Shuffle, AlertCircle, Bookmark, Filter, ChevronLeft, ChevronRight, FolderOpen, Layers, Eye } from 'lucide-react';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';
import PyqCard from '../components/PyqCard';
import ExtraDrivePyqsSection from '../components/ExtraDrivePyqsSection';

export default function PyqBankPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') === 'drive' ? 'drive' : 'core');
  const [year, setYear] = useState(searchParams.get('year') || 'all');
  const [unit, setUnit] = useState(searchParams.get('unit') || 'all');
  const [topicId, setTopicId] = useState(searchParams.get('topicId') || 'all');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [verification, setVerification] = useState('all');
  const [q, setQ] = useState('');
  const [showAllCrops, setShowAllCrops] = useState(false);
  const [page, setPage] = useState(1);

  const [topicsIndex, setTopicsIndex] = useState([]);
  const [units, setUnits] = useState([]);
  const [result, setResult] = useState({ total: 0, page: 1, totalPages: 1, items: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') === 'drive' ? 'drive' : 'core');
    const yParam = searchParams.get('year');
    const uParam = searchParams.get('unit');
    const tParam = searchParams.get('topicId');
    const sParam = searchParams.get('status');
    const vParam = searchParams.get('verification');
    if (yParam) setYear(yParam);
    else setYear('all');
    if (uParam) setUnit(uParam);
    else setUnit('all');
    if (tParam) setTopicId(tParam);
    else setTopicId('all');
    if (sParam) setStatus(sParam);
    else setStatus('all');
    if (vParam) setVerification(vParam);
    else setVerification('all');
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    api.getUnits().then(d => setUnits(d.units || [])).catch(() => {});
    api.getTopicsIndex().then(d => setTopicsIndex(d.topics || [])).catch(() => {});
  }, []);

  const fetchPyqs = (pg = page) => {
    setLoading(true);
    api.getPyqs({ year, unit, topicId, status, verification, q, page: pg, limit: 15 })
      .then(setResult)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPyqs(page);
  }, [year, unit, topicId, status, verification, page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchPyqs(1);
  };

  const launchMode = async (mode, extra = {}) => {
    try {
      const res = await api.createPracticeExam({ mode, ...extra });
      navigate(`/exam/${res.attemptId}`);
    } catch (e) {
      showToast(e.message || 'Could not launch practice test.', 'error');
    }
  };

  const filteredTopics = unit === 'all'
    ? topicsIndex
    : topicsIndex.filter(t => String(t.unit_number) === String(unit));

  return (
    <div className="pyq-bank-page">
      <div className="page-header-row">
        <div>
          <h1>Previous-Year Question Bank (2024 • 2025 • 2026)</h1>
          <p className="muted-text">
            Every question retains its original TNPSC Code 400 year, question number, PDF page reference, and independent technical verification.
          </p>
        </div>
        <div className="quick-mode-btns">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => launchMode('mixed', { count: 25, sourceMix: 'pyq_only', unitNumbers: [1,2,3,4,5,6,7,8,9,10] })}
          >
            <Shuffle size={15} /> Random 25 PYQs
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => launchMode('incorrect', { count: 30 })}
          >
            <AlertCircle size={15} /> Incorrect Revision
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => launchMode('bookmarked', { count: 30 })}
          >
            <Bookmark size={15} /> Bookmarked Practice
          </button>
        </div>
      </div>

      <div className="pyq-bank-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'core'}
          className={`pyq-bank-tab ${activeTab === 'core' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('core');
            setSearchParams(unit === 'all' ? {} : { unit });
          }}
        >
          <Layers size={15} /> Core 2024–2026 Bank (600 Qs)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'drive'}
          className={`pyq-bank-tab ${activeTab === 'drive' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('drive');
            setSearchParams({ tab: 'drive' });
          }}
        >
          <FolderOpen size={15} /> 7 Drive PYQs (7 × 200 = 1,400 Qs · Matched &amp; Unmatched)
        </button>
      </div>

      {activeTab === 'drive' ? (
        <ExtraDrivePyqsSection units={units} />
      ) : (
      <>
      {/* Filters Bar */}
      <div className="filter-panel">
        <form onSubmit={handleSearchSubmit} className="search-row">
          <div className="search-input-wrap flex-1">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search by keyword, formula, or exact question number (e.g., 194, Sumpner, 8255)..."
              value={q}
              onChange={e => setQ(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">Search</button>
          <button
            type="button"
            className={`btn btn-sm ${showAllCrops ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowAllCrops((s) => !s)}
          >
            <Eye size={14} /> {showAllCrops ? 'Auto-Crop: All Open' : 'Show All Original Crops'}
          </button>
        </form>

        <div className="filters-grid">
          <label>
            <span><Filter size={12} /> Exam Year</span>
            <select value={year} onChange={e => { setYear(e.target.value); setPage(1); }}>
              <option value="all">All Years (2024–2026)</option>
              <option value="2024">2024 Paper</option>
              <option value="2025">2025 Paper</option>
              <option value="2026">2026 Paper</option>
            </select>
          </label>

          <label>
            <span>Unit (I – X)</span>
            <select
              value={unit}
              onChange={e => {
                setUnit(e.target.value);
                setTopicId('all');
                setPage(1);
                setSearchParams(e.target.value === 'all' ? {} : { unit: e.target.value });
              }}
            >
              <option value="all">All 10 Units</option>
              {units.map(u => (
                <option key={u.unitNumber} value={u.unitNumber}>
                  Unit {u.romanNumeral} – {u.title}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Syllabus Topic</span>
            <select value={topicId} onChange={e => { setTopicId(e.target.value); setPage(1); }}>
              <option value="all">All Topics</option>
              {filteredTopics.map(t => (
                <option key={t.id} value={t.id}>
                  U{t.roman_numeral}: {t.title}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Practice Status</span>
            <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
              <option value="all">All Questions</option>
              <option value="unattempted">Unattempted</option>
              <option value="attempted">Attempted</option>
              <option value="correct">Correctly Solved</option>
              <option value="incorrect">Incorrect (Needs Review)</option>
              <option value="bookmarked">Bookmarked</option>
            </select>
          </label>

          <label>
            <span>Verification Status</span>
            <select value={verification} onChange={e => { setVerification(e.target.value); setPage(1); }}>
              <option value="all">All Statuses</option>
              <option value="verified">Verified Key</option>
              <option value="disputed">Disputed / Errata</option>
              <option value="unverified">Unverified</option>
            </select>
          </label>
        </div>
      </div>

      {/* Results Header */}
      <div className="results-bar">
        <span>
          Showing <strong>{result.items.length}</strong> of <strong>{result.total}</strong> matching questions
          (Page {result.page} of {result.totalPages})
        </span>
      </div>

      {loading ? (
        <div className="loading-state">Loading PYQs...</div>
      ) : result.items.length === 0 ? (
        <div className="empty-state">No PYQs matched your current filters. Try resetting a filter or clearing the search box.</div>
      ) : (
        <div className="pyq-list">
          {result.items.map((item, idx) => (
            <PyqCard
              key={item.id}
              pyq={item}
              indexLabel={`#${(result.page - 1) * 15 + idx + 1}`}
              defaultShowCrop={showAllCrops}
              onStatusChange={() => fetchPyqs(page)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {result.totalPages > 1 && (
        <div className="pagination-bar">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page <= 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
          >
            <ChevronLeft size={15} /> Previous
          </button>
          <span>Page {result.page} of {result.totalPages}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page >= result.totalPages}
            onClick={() => setPage(p => Math.min(result.totalPages, p + 1))}
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      )}
      </>
      )}
    </div>
  );
}
