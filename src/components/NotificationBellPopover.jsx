import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  BellOff,
  BookOpen,
  CheckCheck,
  Clock,
  HeartPulse,
  Lightbulb,
  Target,
  Trash2,
  VolumeX,
  X,
  Zap
} from 'lucide-react';
import {
  clearNotificationSnooze,
  clearReadNotifications,
  deleteNotification,
  formatRelativeTime,
  getNotifControlStatus,
  getNotificationInbox,
  loadNotifState,
  markAllNotificationsRead,
  markNotificationRead,
  snoozeNotifications
} from '../utils/studyNotifications';

export function notifKindMeta(kind) {
  switch (kind) {
    case 'pyq': return { icon: Target, cls: 'k-pyq', label: 'PYQ Batch' };
    case 'quiz': return { icon: Zap, cls: 'k-quiz', label: 'Mini Quiz' };
    case 'tip': return { icon: Lightbulb, cls: 'k-tip', label: 'Exam Tip' };
    case 'note': return { icon: BookOpen, cls: 'k-note', label: 'Note' };
    case 'progress': return { icon: BarChart3, cls: 'k-prog', label: 'Progress' };
    case 'avoidance': return { icon: AlertTriangle, cls: 'k-warn', label: 'Reminder' };
    case 'sprint': return { icon: Clock, cls: 'k-warn', label: 'Unit Sprint' };
    case 'countdown': return { icon: Clock, cls: 'k-quiz', label: 'Timer' };
    case 'wellbeing': return { icon: HeartPulse, cls: 'k-well', label: 'Wellbeing' };
    default: return { icon: Bell, cls: 'k-prog', label: 'Alert' };
  }
}

export default function NotificationBellPopover() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all'); // all | unread | alerts
  const [inbox, setInbox] = useState(() => getNotificationInbox());
  const [notifState, setNotifState] = useState(() => loadNotifState());
  const wrapRef = useRef(null);

  useEffect(() => {
    const refresh = () => {
      setInbox(getNotificationInbox());
      setNotifState(loadNotifState());
    };
    window.addEventListener('ae-eee-notif-updated', refresh);
    window.addEventListener('ae-eee-account-switched', refresh);
    return () => {
      window.removeEventListener('ae-eee-notif-updated', refresh);
      window.removeEventListener('ae-eee-account-switched', refresh);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const control = getNotifControlStatus(notifState);
  const unreadCount = inbox.reduce((acc, item) => acc + (item && !item.read ? 1 : 0), 0);
  const filtered = inbox.filter((item) => {
    if (filter === 'unread') return !item.read;
    if (filter === 'alerts') return ['avoidance', 'sprint', 'countdown', 'wellbeing'].includes(item.kind);
    return true;
  });

  const handleOpenItem = (item) => {
    markNotificationRead(item.id, true);
    setOpen(false);
    navigate(item.route || '/');
  };

  return (
    <div className="nbell-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`nbell-btn ${unreadCount > 0 ? 'has-unread' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unreadCount} unread)`}
        title={control.snoozed ? 'Notifications Snoozed' : notifState.enabled === false ? 'Notifications Paused' : 'Notifications Inbox'}
      >
        {control.snoozed || notifState.enabled === false ? <BellOff size={18} /> : <Bell size={18} />}
        {unreadCount > 0 && (
          <span className="nbell-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="nbell-popover" role="dialog" aria-label="Notification Center">
          <div className="nbell-head">
            <div>
              <strong>Notifications</strong>
              <span className="nbell-sub">
                {control.snoozed
                  ? 'Muted'
                  : notifState.enabled === false
                    ? 'Paused'
                    : `${control.sentToday}/${control.maxPerDay} today`}
                {unreadCount > 0 ? ` · ${unreadCount} unread` : ' · All read'}
              </span>
            </div>
            <div className="nbell-head-actions">
              <button
                type="button"
                className="nbell-text-btn"
                onClick={() => (control.snoozed ? clearNotificationSnooze() : snoozeNotifications(120))}
                title={control.snoozed ? 'Resume notifications' : 'Mute notifications for 2 hours'}
              >
                <VolumeX size={13} /> {control.snoozed ? 'Unmute' : 'Mute 2h'}
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="nbell-text-btn"
                  onClick={() => markAllNotificationsRead()}
                  title="Mark all as read"
                >
                  <CheckCheck size={14} /> Read all
                </button>
              )}
              <button
                type="button"
                className="nbell-icon-btn"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="nbell-filters">
            {[
              { id: 'all', label: `All (${inbox.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'alerts', label: 'Alerts' }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`nbell-filter-btn ${filter === f.id ? 'active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
            {inbox.some((i) => i.read) && (
              <button
                type="button"
                className="nbell-clear-btn"
                onClick={() => clearReadNotifications()}
              >
                Clear read
              </button>
            )}
          </div>

          <div className="nbell-list">
            {filtered.length === 0 ? (
              <div className="nbell-empty">
                <Bell size={24} />
                <p>
                  {filter === 'unread'
                    ? 'No unread notifications right now.'
                    : 'Your study notifications, quizzes, PYQ batches & sprint alerts will appear here.'}
                </p>
              </div>
            ) : (
              filtered.slice(0, 30).map((item) => {
                const meta = notifKindMeta(item.kind);
                const Icon = meta.icon;
                return (
                  <div
                    key={item.id}
                    className={`nbell-item ${!item.read ? 'is-unread' : ''}`}
                  >
                    <div className={`nbell-item-icon ${meta.cls}`}>
                      <Icon size={15} />
                    </div>
                    <button
                      type="button"
                      className="nbell-item-body"
                      onClick={() => handleOpenItem(item)}
                    >
                      <div className="nbell-item-top">
                        <strong>{item.title}</strong>
                        {!item.read && <span className="nbell-dot" aria-hidden="true" />}
                      </div>
                      <p>{item.body}</p>
                      <div className="nbell-item-meta">
                        <span>{formatRelativeTime(item.createdAt) || item.timeLabel}</span>
                        <span className="nbell-item-cta">
                          {item.actionLabel || 'Open'} <ArrowRight size={11} />
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      className="nbell-del-btn"
                      aria-label="Delete notification"
                      onClick={() => deleteNotification(item.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="nbell-foot">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setOpen(false);
                navigate('/monitor?tab=notifications');
              }}
            >
              Open Full Inbox &amp; Settings <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
