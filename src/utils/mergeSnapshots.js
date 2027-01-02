/**
 * Deeply and non-destructively merges local and remote study snapshots across all devices.
 * Preserves unique activity from EVERY device: answers, notes, bookmarks, mock tests,
 * daily activity, notifications inbox/checks, wellbeing minutes/breaks/hourly rhythm,
 * unit sprints, traps, post-mortems, flashcards, 45-day plan, office attendance, and AU links.
 */

function toMs(val) {
  if (!val) return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val?.toDate === 'function') {
    try {
      const t = val.toDate().getTime();
      return Number.isFinite(t) ? t : 0;
    } catch {
      return 0;
    }
  }
  if (typeof val?.seconds === 'number') {
    return val.seconds * 1000;
  }
  const t = new Date(val).getTime();
  return Number.isFinite(t) ? t : 0;
}

function latestIso(a, b) {
  const ta = toMs(a);
  const tb = toMs(b);
  if (ta === 0 && tb === 0) return a || b || '';
  return ta >= tb ? (a || '') : (b || '');
}

function pruneDateMap(obj = {}, maxDays = 21) {
  const keys = Object.keys(obj || {}).sort();
  if (keys.length <= maxDays) return { ...(obj || {}) };
  const keep = {};
  keys.slice(-maxDays).forEach((k) => {
    keep[k] = obj[k];
  });
  return keep;
}

function mergeDateBooleanMaps(remoteMap = {}, localMap = {}, maxDays = 14) {
  const out = {};
  const allDays = new Set([
    ...Object.keys(remoteMap || {}),
    ...Object.keys(localMap || {})
  ]);
  for (const day of allDays) {
    const rDay = remoteMap?.[day] && typeof remoteMap[day] === 'object' ? remoteMap[day] : {};
    const lDay = localMap?.[day] && typeof localMap[day] === 'object' ? localMap[day] : {};
    const mergedDay = {};
    const allKeys = new Set([...Object.keys(rDay), ...Object.keys(lDay)]);
    for (const k of allKeys) {
      mergedDay[k] = Boolean(rDay[k] || lDay[k]);
    }
    out[day] = mergedDay;
  }
  return pruneDateMap(out, maxDays);
}

function mergeNotifications(remoteNotif, localNotif) {
  const r = remoteNotif && typeof remoteNotif === 'object' ? remoteNotif : {};
  const l = localNotif && typeof localNotif === 'object' ? localNotif : {};

  // Merge inbox items by id (preserve read status if read on either device)
  const inboxMap = new Map();
  for (const item of [...(Array.isArray(r.inbox) ? r.inbox : []), ...(Array.isArray(l.inbox) ? l.inbox : [])]) {
    if (!item || typeof item !== 'object') continue;
    const key = item.id || `${item.tag || ''}:${item.createdAt || ''}:${item.title || ''}`;
    const prev = inboxMap.get(key);
    if (!prev) {
      inboxMap.set(key, { ...item });
    } else {
      inboxMap.set(key, {
        ...prev,
        ...item,
        read: Boolean(prev.read || item.read)
      });
    }
  }
  const mergedInbox = [...inboxMap.values()]
    .sort((a, b) => toMs(b?.createdAt) - toMs(a?.createdAt))
    .slice(0, 120);

  const mergedSentCountByDate = {};
  const rSent = r.sentCountByDate && typeof r.sentCountByDate === 'object' ? r.sentCountByDate : {};
  const lSent = l.sentCountByDate && typeof l.sentCountByDate === 'object' ? l.sentCountByDate : {};
  for (const day of new Set([...Object.keys(rSent), ...Object.keys(lSent)])) {
    mergedSentCountByDate[day] = Math.max(Number(rSent[day] || 0), Number(lSent[day] || 0));
  }

  return {
    ...r,
    ...l,
    lastActivityAt: latestIso(r.lastActivityAt, l.lastActivityAt),
    lastAvoidanceAlertAt: latestIso(r.lastAvoidanceAlertAt, l.lastAvoidanceAlertAt),
    lastFiredAt: latestIso(r.lastFiredAt, l.lastFiredAt),
    sentCountByDate: pruneDateMap(mergedSentCountByDate, 14),
    pyqDoneByDate: mergeDateBooleanMaps(r.pyqDoneByDate, l.pyqDoneByDate, 14),
    firedKeysByDate: mergeDateBooleanMaps(r.firedKeysByDate, l.firedKeysByDate, 14),
    inbox: mergedInbox
  };
}

function mergeWellbeingByDate(remoteWb = {}, localWb = {}) {
  const out = {};
  const allDays = new Set([
    ...Object.keys(remoteWb || {}),
    ...Object.keys(localWb || {})
  ]);
  for (const day of allDays) {
    const r = remoteWb?.[day] && typeof remoteWb[day] === 'object' ? remoteWb[day] : {};
    const l = localWb?.[day] && typeof localWb[day] === 'object' ? localWb[day] : {};

    const hourlyMinutes = {};
    const rH = r.hourlyMinutes && typeof r.hourlyMinutes === 'object' ? r.hourlyMinutes : {};
    const lH = l.hourlyMinutes && typeof l.hourlyMinutes === 'object' ? l.hourlyMinutes : {};
    for (const h of new Set([...Object.keys(rH), ...Object.keys(lH)])) {
      hourlyMinutes[h] = Math.max(Number(rH[h] || 0), Number(lH[h] || 0));
    }

    const rBreakMs = toMs(r.lastBreakAt);
    const lBreakMs = toMs(l.lastBreakAt);
    // If one device logged a newer break, trust its reset continuousFocusMin
    const continuousFocusMin =
      lBreakMs > rBreakMs
        ? Number(l.continuousFocusMin || 0)
        : rBreakMs > lBreakMs
          ? Number(r.continuousFocusMin || 0)
          : Math.max(Number(r.continuousFocusMin || 0), Number(l.continuousFocusMin || 0));

    out[day] = {
      ...r,
      ...l,
      activeMinutes: Math.max(Number(r.activeMinutes || 0), Number(l.activeMinutes || 0)),
      focusMinutes: Math.max(Number(r.focusMinutes || 0), Number(l.focusMinutes || 0)),
      breakCount: Math.max(Number(r.breakCount || 0), Number(l.breakCount || 0)),
      lateNightMinutes: Math.max(Number(r.lateNightMinutes || 0), Number(l.lateNightMinutes || 0)),
      sessionsCompleted: Math.max(Number(r.sessionsCompleted || 0), Number(l.sessionsCompleted || 0)),
      continuousFocusMin,
      hourlyMinutes,
      lastBreakAt: latestIso(r.lastBreakAt, l.lastBreakAt),
      lastEyeReminderAt: latestIso(r.lastEyeReminderAt, l.lastEyeReminderAt),
      lastLateReminderAt: latestIso(r.lastLateReminderAt, l.lastLateReminderAt),
      lastFatigueReminderAt: latestIso(r.lastFatigueReminderAt, l.lastFatigueReminderAt)
    };
  }
  return pruneDateMap(out, 21);
}

function mergeUnitSprints(remoteSprints = {}, localSprints = {}) {
  const out = {};
  const allUnits = new Set([
    ...Object.keys(remoteSprints || {}),
    ...Object.keys(localSprints || {})
  ]);
  for (const uKey of allUnits) {
    const r = remoteSprints?.[uKey];
    const l = localSprints?.[uKey];
    if (!r && l) {
      out[uKey] = l;
      continue;
    }
    if (r && !l) {
      out[uKey] = r;
      continue;
    }
    const rSub = r.subTabs && typeof r.subTabs === 'object' ? r.subTabs : {};
    const lSub = l.subTabs && typeof l.subTabs === 'object' ? l.subTabs : {};
    const subTabs = {};
    for (const sId of new Set([...Object.keys(rSub), ...Object.keys(lSub)])) {
      const rs = rSub[sId] || {};
      const ls = lSub[sId] || {};
      subTabs[sId] = {
        ...rs,
        ...ls,
        done: Boolean(rs.done || ls.done),
        minutesSpent: Math.max(Number(rs.minutesSpent || 0), Number(ls.minutesSpent || 0)),
        completedAt: latestIso(rs.completedAt, ls.completedAt)
      };
    }

    const rTop = r.topics && typeof r.topics === 'object' ? r.topics : {};
    const lTop = l.topics && typeof l.topics === 'object' ? l.topics : {};
    const topics = { ...rTop, ...lTop };
    for (const tKey of new Set([...Object.keys(rTop), ...Object.keys(lTop)])) {
      const rt = rTop[tKey];
      const lt = lTop[tKey];
      if (rt && typeof rt === 'object' && lt && typeof lt === 'object') {
        topics[tKey] = {
          ...rt,
          ...lt,
          done: Boolean(rt.done || lt.done),
          minutesSpent: Math.max(Number(rt.minutesSpent || 0), Number(lt.minutesSpent || 0))
        };
      }
    }

    const rAct = toMs(r.lastActionAt || r.pausedAt || r.activeStartedAt || r.startedAt);
    const lAct = toMs(l.lastActionAt || l.pausedAt || l.activeStartedAt || l.startedAt);
    const stateWinner = lAct >= rAct ? l : r;
    const earliestStartedAt = (() => {
      const rs = toMs(r.startedAt);
      const ls = toMs(l.startedAt);
      if (rs && ls) return rs <= ls ? r.startedAt : l.startedAt;
      return r.startedAt || l.startedAt || '';
    })();

    out[uKey] = {
      ...r,
      ...l,
      status: stateWinner.status || (stateWinner.pausedAt ? 'paused' : 'running'),
      startedAt: earliestStartedAt,
      activeStartedAt: stateWinner.activeStartedAt || '',
      elapsedActiveMs:
        stateWinner.elapsedActiveMs !== undefined
          ? Number(stateWinner.elapsedActiveMs || 0)
          : Math.max(Number(r.elapsedActiveMs || 0), Number(l.elapsedActiveMs || 0)),
      pausedAt: stateWinner.pausedAt || '',
      stoppedDateKey: stateWinner.stoppedDateKey || '',
      lastActionAt: stateWinner.lastActionAt || latestIso(r.lastActionAt, l.lastActionAt),
      totalDays: Math.max(Number(r.totalDays || 0), Number(l.totalDays || 0)),
      extendedDays: Math.max(Number(r.extendedDays || 0), Number(l.extendedDays || 0)),
      deadlineAt: stateWinner.deadlineAt || latestIso(r.deadlineAt, l.deadlineAt),
      lastReminderAt: latestIso(r.lastReminderAt, l.lastReminderAt),
      subTabs,
      topics
    };
  }
  return out;
}

function mergeStudyMonitor(remoteMon, localMon) {
  const r = remoteMon && typeof remoteMon === 'object' ? remoteMon : {};
  const l = localMon && typeof localMon === 'object' ? localMon : {};

  // Pick whichever non-null activeSession has the latest tick/start timestamp
  const rSes = r.activeSession && typeof r.activeSession === 'object' ? r.activeSession : null;
  const lSes = l.activeSession && typeof l.activeSession === 'object' ? l.activeSession : null;
  let activeSession = null;
  if (rSes && lSes) {
    const rTs = toMs(rSes.lastTickAt || rSes.startedAt);
    const lTs = toMs(lSes.lastTickAt || lSes.startedAt);
    activeSession = lTs >= rTs ? lSes : rSes;
  } else {
    activeSession = lSes || rSes;
  }

  const sessionMap = new Map();
  for (const s of [...(Array.isArray(r.completedSessions) ? r.completedSessions : []), ...(Array.isArray(l.completedSessions) ? l.completedSessions : [])]) {
    if (!s || typeof s !== 'object') continue;
    const key = s.id || `${s.startedAt || ''}:${s.endedAt || ''}`;
    if (key) sessionMap.set(key, s);
  }
  const completedSessions = [...sessionMap.values()]
    .sort((a, b) => toMs(b?.endedAt || b?.completedAt || b?.startedAt) - toMs(a?.endedAt || a?.completedAt || a?.startedAt))
    .slice(0, 40);

  return {
    ...r,
    ...l,
    activeSession,
    completedSessions,
    unitSprints: mergeUnitSprints(r.unitSprints, l.unitSprints),
    wellbeingByDate: mergeWellbeingByDate(r.wellbeingByDate, l.wellbeingByDate),
    dailyGoalMinutes: Number(l.dailyGoalMinutes || r.dailyGoalMinutes || 180),
    targetScore200: Number(l.targetScore200 || r.targetScore200 || 155)
  };
}

function mergeOfficeAttendance(remoteAtt, localAtt) {
  const r = remoteAtt && typeof remoteAtt === 'object' ? remoteAtt : {};
  const l = localAtt && typeof localAtt === 'object' ? localAtt : {};

  const queueMap = new Map();
  for (const q of [...(Array.isArray(r.rescheduledQueue) ? r.rescheduledQueue : []), ...(Array.isArray(l.rescheduledQueue) ? l.rescheduledQueue : [])]) {
    if (!q || typeof q !== 'object') continue;
    const key = q.id || `${q.fromDate || ''}:${q.slotId || ''}:${q.title || ''}`;
    const prev = queueMap.get(key);
    queueMap.set(key, prev ? { ...prev, ...q, done: Boolean(prev.done || q.done) } : q);
  }

  const filesMap = new Map();
  for (const f of [...(Array.isArray(r.availableFiles) ? r.availableFiles : []), ...(Array.isArray(l.availableFiles) ? l.availableFiles : [])]) {
    if (f?.id) filesMap.set(f.id, f);
  }

  return {
    ...r,
    ...l,
    days: { ...(r.days || {}), ...(l.days || {}) },
    overrides: { ...(r.overrides || {}), ...(l.overrides || {}) },
    slotProgressByDate: mergeDateBooleanMaps(r.slotProgressByDate, l.slotProgressByDate, 60),
    rescheduledQueue: [...queueMap.values()].slice(0, 120),
    availableFiles: [...filesMap.values()],
    lastAutoCarryDate: String((l.lastAutoCarryDate || '') >= (r.lastAutoCarryDate || '') ? (l.lastAutoCarryDate || '') : (r.lastAutoCarryDate || '')),
    settings: { ...(r.settings || {}), ...(l.settings || {}) }
  };
}

function mergeStudyExtras(remoteExt, localExt) {
  const r = remoteExt && typeof remoteExt === 'object' ? remoteExt : {};
  const l = localExt && typeof localExt === 'object' ? localExt : {};

  const trapMap = new Map();
  for (const t of [...(Array.isArray(r.traps) ? r.traps : []), ...(Array.isArray(l.traps) ? l.traps : [])]) {
    if (!t || typeof t !== 'object') continue;
    const key = t.id || `${t.tag || ''}:${t.note || ''}`;
    if (key) trapMap.set(key, t);
  }

  const pyqMap = new Map();
  for (const p of [...(Array.isArray(r.importedPyqs) ? r.importedPyqs : []), ...(Array.isArray(l.importedPyqs) ? l.importedPyqs : [])]) {
    if (!p || typeof p !== 'object') continue;
    const key = p.id || `${p.questionText || ''}`;
    if (key) pyqMap.set(key, p);
  }

  const rPlan45 = r.plan45 && typeof r.plan45 === 'object' ? r.plan45 : {};
  const lPlan45 = l.plan45 && typeof l.plan45 === 'object' ? l.plan45 : {};
  const mergedPlan45 = {
    ...rPlan45,
    ...lPlan45,
    ...(rPlan45.completedDays || lPlan45.completedDays
      ? { completedDays: { ...(rPlan45.completedDays || {}), ...(lPlan45.completedDays || {}) } }
      : {}),
    ...(rPlan45.completedItems || lPlan45.completedItems
      ? { completedItems: { ...(rPlan45.completedItems || {}), ...(lPlan45.completedItems || {}) } }
      : {}),
    ...(rPlan45.doneByDay || lPlan45.doneByDay
      ? { doneByDay: mergeDateBooleanMaps(rPlan45.doneByDay, lPlan45.doneByDay, 60) }
      : {})
  };

  return {
    ...r,
    ...l,
    traps: [...trapMap.values()]
      .sort((a, b) => toMs(b?.createdAt) - toMs(a?.createdAt))
      .slice(0, 300),
    mockPostMortems: { ...(r.mockPostMortems || {}), ...(l.mockPostMortems || {}) },
    flashcards: { ...(r.flashcards || {}), ...(l.flashcards || {}) },
    plan45: mergedPlan45,
    importedPyqs: [...pyqMap.values()].slice(0, 600),
    officialSyncMeta: { ...(r.officialSyncMeta || {}), ...(l.officialSyncMeta || {}) }
  };
}

export function mergeStudySnapshots(localSnap, remoteSnap) {
  if (!localSnap) return remoteSnap || {};
  if (!remoteSnap) return localSnap || {};

  // Merge readingProgress per file keeping latest lastReadAt and max timeSeconds
  const rRead = remoteSnap.workspaceStore?.readingProgress || {};
  const lRead = localSnap.workspaceStore?.readingProgress || {};
  const mergedReadingProgress = {};
  for (const fileId of new Set([...Object.keys(rRead), ...Object.keys(lRead)])) {
    const rf = rRead[fileId];
    const lf = lRead[fileId];
    if (!rf) {
      mergedReadingProgress[fileId] = lf;
    } else if (!lf) {
      mergedReadingProgress[fileId] = rf;
    } else {
      const winner = toMs(lf.lastReadAt) >= toMs(rf.lastReadAt) ? lf : rf;
      mergedReadingProgress[fileId] = {
        ...rf,
        ...lf,
        ...winner,
        timeSeconds: Math.max(Number(rf.timeSeconds || 0), Number(lf.timeSeconds || 0)),
        percent: Math.max(Number(rf.percent || 0), Number(lf.percent || 0)),
        status: rf.status === 'completed' || lf.status === 'completed' ? 'completed' : winner.status
      };
    }
  }

  // Merge goals.log per date with Math.max
  const rGoalLog = remoteSnap.goals?.log || {};
  const lGoalLog = localSnap.goals?.log || {};
  const mergedGoalLog = {};
  for (const day of new Set([...Object.keys(rGoalLog), ...Object.keys(lGoalLog)])) {
    const rg = rGoalLog[day] || {};
    const lg = lGoalLog[day] || {};
    mergedGoalLog[day] = {
      answered: Math.max(Number(rg.answered || 0), Number(lg.answered || 0)),
      correct: Math.max(Number(rg.correct || 0), Number(lg.correct || 0))
    };
  }

  // Merge mistake deletion tombstones (removedKeys) keeping latest deletedAt timestamp per key
  const rRemoved = remoteSnap.mistakes?.removedKeys || {};
  const lRemoved = localSnap.mistakes?.removedKeys || {};
  const mergedRemovedKeys = {};
  for (const id of new Set([...Object.keys(rRemoved), ...Object.keys(lRemoved)])) {
    const ts = latestIso(rRemoved[id], lRemoved[id]);
    if (ts) mergedRemovedKeys[id] = ts;
  }

  // Merge mistakes keeping newest updatedAt / lastReviewedAt and honoring deletion tombstones
  const rMistakes = remoteSnap.mistakes?.items || {};
  const lMistakes = localSnap.mistakes?.items || {};
  const mergedMistakes = {};
  for (const id of new Set([...Object.keys(rMistakes), ...Object.keys(lMistakes)])) {
    const rm = rMistakes[id];
    const lm = lMistakes[id];
    let winner = null;
    if (!rm) winner = lm;
    else if (!lm) winner = rm;
    else {
      const rTs = toMs(rm.updatedAt || rm.lastReviewedAt || rm.lastAttemptedAt || rm.createdAt);
      const lTs = toMs(lm.updatedAt || lm.lastReviewedAt || lm.lastAttemptedAt || lm.createdAt);
      if (lTs !== rTs) {
        winner = lTs > rTs ? lm : rm;
      } else {
        const lStage = Math.max(Number(lm.stage || 0), Number(lm.box || 0), Number(lm.correctStreak || 0));
        const rStage = Math.max(Number(rm.stage || 0), Number(rm.box || 0), Number(rm.correctStreak || 0));
        if (lStage !== rStage) {
          winner = lStage > rStage ? lm : rm;
        } else {
          winner = toMs(lm.nextReviewAt) >= toMs(rm.nextReviewAt) ? lm : rm;
        }
      }
    }
    if (!winner) continue;
    const itemMs = toMs(winner.updatedAt || winner.lastReviewedAt || winner.lastAttemptedAt || winner.createdAt);
    const delMs = toMs(mergedRemovedKeys[id]);
    if (delMs > 0 && delMs >= itemMs) {
      // Deletion happened at or after the last update to this mistake — keep removed across all devices
      continue;
    }
    if (delMs > 0 && itemMs > delMs) {
      // Re-recorded wrong strictly after deletion — clear stale tombstone
      delete mergedRemovedKeys[id];
    }
    mergedMistakes[id] = winner;
  }

  // Keep only the newest 500 tombstones so Firestore doc size stays bounded
  const trimmedRemovedEntries = Object.entries(mergedRemovedKeys)
    .sort((a, b) => toMs(b[1]) - toMs(a[1]))
    .slice(0, 500);
  const prunedRemovedKeys = Object.fromEntries(trimmedRemovedEntries);

  return {
    version: Math.max(Number(localSnap.version || 3), Number(remoteSnap.version || 3)),
    updatedAt: new Date().toISOString(),
    theme: localSnap.theme || remoteSnap.theme || 'light',

    workspaceStore: {
      folderId: localSnap.workspaceStore?.folderId || remoteSnap.workspaceStore?.folderId || '',
      catalog: localSnap.workspaceStore?.catalog || remoteSnap.workspaceStore?.catalog || null,
      readingProgress: mergedReadingProgress,
      notes: (() => {
        const map = new Map();
        for (const n of remoteSnap.workspaceStore?.notes || []) {
          if (n?.id) map.set(n.id, n);
        }
        for (const n of localSnap.workspaceStore?.notes || []) {
          if (n?.id) {
            const existing = map.get(n.id);
            if (!existing || toMs(n.updatedAt) >= toMs(existing.updatedAt)) {
              map.set(n.id, n);
            }
          }
        }
        return [...map.values()].sort((a, b) => toMs(b.updatedAt) - toMs(a.updatedAt));
      })(),
      driveBookmarks: (() => {
        const map = new Map();
        for (const b of remoteSnap.workspaceStore?.driveBookmarks || []) {
          if (b?.itemId) map.set(b.itemId, b);
        }
        for (const b of localSnap.workspaceStore?.driveBookmarks || []) {
          if (b?.itemId) map.set(b.itemId, b);
        }
        return [...map.values()];
      })(),
      driveRevision: [...new Set([
        ...(remoteSnap.workspaceStore?.driveRevision || []),
        ...(localSnap.workspaceStore?.driveRevision || [])
      ])]
    },

    syllabusLocalState: {
      progress: (() => {
        const out = { ...(remoteSnap.syllabusLocalState?.progress || {}) };
        for (const [k, v] of Object.entries(localSnap.syllabusLocalState?.progress || {})) {
          const prev = out[k];
          if (!prev || toMs(v?.last_studied_at) >= toMs(prev?.last_studied_at)) {
            out[k] = {
              ...(prev || {}),
              ...(v || {}),
              completed: Boolean(prev?.completed || v?.completed),
              study_seconds: Math.max(Number(prev?.study_seconds || 0), Number(v?.study_seconds || 0))
            };
          } else {
            out[k] = {
              ...prev,
              completed: Boolean(prev?.completed || v?.completed),
              study_seconds: Math.max(Number(prev?.study_seconds || 0), Number(v?.study_seconds || 0))
            };
          }
        }
        return out;
      })(),
      bookmarks: (() => {
        const map = new Map();
        for (const b of [
          ...(remoteSnap.syllabusLocalState?.bookmarks || []),
          ...(localSnap.syllabusLocalState?.bookmarks || [])
        ]) {
          const key = typeof b === 'object' && b ? `${b.item_type || ''}:${b.item_id ?? ''}` : String(b);
          map.set(key, b);
        }
        return [...map.values()];
      })(),
      revision: [...new Set([
        ...(remoteSnap.syllabusLocalState?.revision || []),
        ...(localSnap.syllabusLocalState?.revision || [])
      ])],
      revisionItems: (() => {
        const map = new Map();
        for (const r of [
          ...(remoteSnap.syllabusLocalState?.revisionItems || []),
          ...(localSnap.syllabusLocalState?.revisionItems || [])
        ]) {
          if (!r || typeof r !== 'object') continue;
          const key = `${r.item_type || ''}:${r.item_id ?? ''}`;
          const prev = map.get(key);
          if (!prev || toMs(r.last_reviewed_at || r.created_at) >= toMs(prev.last_reviewed_at || prev.created_at)) {
            map.set(key, {
              ...(prev || {}),
              ...r,
              review_count: Math.max(Number(prev?.review_count || 0), Number(r.review_count || 0))
            });
          }
        }
        return [...map.values()];
      })(),
      dailyActivity: (() => {
        const out = { ...(remoteSnap.syllabusLocalState?.dailyActivity || {}) };
        for (const [day, v] of Object.entries(localSnap.syllabusLocalState?.dailyActivity || {})) {
          const prev = out[day];
          out[day] = {
            study_date: day,
            topics_studied: Math.max(Number(prev?.topics_studied || 0), Number(v?.topics_studied || 0)),
            questions_answered: Math.max(Number(prev?.questions_answered || 0), Number(v?.questions_answered || 0)),
            correct_answers: Math.max(Number(prev?.correct_answers || 0), Number(v?.correct_answers || 0)),
            study_seconds: Math.max(Number(prev?.study_seconds || 0), Number(v?.study_seconds || 0))
          };
        }
        return out;
      })(),
      mockTests: (() => {
        const map = new Map();
        for (const mt of [
          ...(remoteSnap.syllabusLocalState?.mockTests || []),
          ...(localSnap.syllabusLocalState?.mockTests || [])
        ]) {
          if (!mt || typeof mt !== 'object') continue;
          const key = `${mt.id ?? ''}:${mt.created_at || mt.title || ''}`;
          map.set(key, mt);
        }
        return [...map.values()].slice(-40);
      })(),
      mockAttempts: (() => {
        const map = new Map();
        for (const ma of [
          ...(remoteSnap.syllabusLocalState?.mockAttempts || []),
          ...(localSnap.syllabusLocalState?.mockAttempts || [])
        ]) {
          if (!ma || typeof ma !== 'object') continue;
          const key = `${ma.id ?? ''}:${ma.mock_test_id ?? ''}:${ma.started_at || ''}`;
          const prev = map.get(key);
          if (!prev || (ma.status === 'submitted' && prev.status !== 'submitted') || toMs(ma.submitted_at || ma.started_at) >= toMs(prev.submitted_at || prev.started_at)) {
            map.set(key, ma);
          }
        }
        return [...map.values()].slice(-40);
      })(),
      attempts: (() => {
        const map = new Map();
        for (const a of remoteSnap.syllabusLocalState?.attempts || []) {
          const key = `${a.question_kind || 'pyq'}:${a.question_id}:${a.attempted_at || ''}`;
          map.set(key, a);
        }
        for (const a of localSnap.syllabusLocalState?.attempts || []) {
          const key = `${a.question_kind || 'pyq'}:${a.question_id}:${a.attempted_at || ''}`;
          map.set(key, a);
        }
        return [...map.values()].sort((a, b) => toMs(a.attempted_at) - toMs(b.attempted_at));
      })(),
      nextIds: {
        attempt: Math.max(
          Number(localSnap.syllabusLocalState?.nextIds?.attempt || 1),
          Number(remoteSnap.syllabusLocalState?.nextIds?.attempt || 1)
        ),
        mockTest: Math.max(
          Number(localSnap.syllabusLocalState?.nextIds?.mockTest || 1),
          Number(remoteSnap.syllabusLocalState?.nextIds?.mockTest || 1)
        ),
        mockAttempt: Math.max(
          Number(localSnap.syllabusLocalState?.nextIds?.mockAttempt || 1),
          Number(remoteSnap.syllabusLocalState?.nextIds?.mockAttempt || 1)
        )
      }
    },

    extraPyqProgress: {
      attempts: (() => {
        const out = { ...(remoteSnap.extraPyqProgress?.attempts || {}) };
        for (const [k, v] of Object.entries(localSnap.extraPyqProgress?.attempts || {})) {
          const prev = out[k];
          if (!prev || toMs(v?.attemptedAt) >= toMs(prev?.attemptedAt)) {
            out[k] = v;
          }
        }
        return out;
      })(),
      bookmarks: {
        ...(remoteSnap.extraPyqProgress?.bookmarks || {}),
        ...(localSnap.extraPyqProgress?.bookmarks || {})
      },
      revision: {
        ...(remoteSnap.extraPyqProgress?.revision || {}),
        ...(localSnap.extraPyqProgress?.revision || {})
      }
    },

    yctProgress: {
      answers: (() => {
        const out = { ...(remoteSnap.yctProgress?.answers || {}) };
        for (const [k, v] of Object.entries(localSnap.yctProgress?.answers || {})) {
          const prev = out[k];
          if (!prev || toMs(v?.attemptedAt || v?.updatedAt) >= toMs(prev?.attemptedAt || prev?.updatedAt)) {
            out[k] = v;
          }
        }
        return out;
      })(),
      bookmarks: {
        ...(remoteSnap.yctProgress?.bookmarks || {}),
        ...(localSnap.yctProgress?.bookmarks || {})
      }
    },

    yctNotesProgress: {
      readPages: {
        ...(remoteSnap.yctNotesProgress?.readPages || {}),
        ...(localSnap.yctNotesProgress?.readPages || {})
      },
      bookmarks: {
        ...(remoteSnap.yctNotesProgress?.bookmarks || {}),
        ...(localSnap.yctNotesProgress?.bookmarks || {})
      },
      cheatMastery: {
        ...(remoteSnap.yctNotesProgress?.cheatMastery || {}),
        ...(localSnap.yctNotesProgress?.cheatMastery || {})
      }
    },

    videoProgress: {
      watchedScenes: {
        ...(remoteSnap.videoProgress?.watchedScenes || {}),
        ...(localSnap.videoProgress?.watchedScenes || {})
      },
      completedLessons: {
        ...(remoteSnap.videoProgress?.completedLessons || {}),
        ...(localSnap.videoProgress?.completedLessons || {})
      },
      lastLessonSlug: localSnap.videoProgress?.lastLessonSlug || remoteSnap.videoProgress?.lastLessonSlug || '',
      lastSceneIdx: Math.max(
        Number(localSnap.videoProgress?.lastSceneIdx || 0),
        Number(remoteSnap.videoProgress?.lastSceneIdx || 0)
      )
    },

    extraVideoProgress: {
      watchedScenes: {
        ...(remoteSnap.extraVideoProgress?.watchedScenes || {}),
        ...(localSnap.extraVideoProgress?.watchedScenes || {})
      },
      completedLessons: {
        ...(remoteSnap.extraVideoProgress?.completedLessons || {}),
        ...(localSnap.extraVideoProgress?.completedLessons || {})
      }
    },

    mistakes: {
      items: mergedMistakes,
      removedKeys: prunedRemovedKeys
    },

    goals: {
      dailyTarget: Number(localSnap.goals?.dailyTarget || remoteSnap.goals?.dailyTarget || 25),
      examDate: localSnap.goals?.examDate || remoteSnap.goals?.examDate || '',
      log: mergedGoalLog
    },

    smartPlan: {
      durationMin: Number(localSnap.smartPlan?.durationMin || remoteSnap.smartPlan?.durationMin || 20),
      completedByDate: mergeDateBooleanMaps(
        remoteSnap.smartPlan?.completedByDate,
        localSnap.smartPlan?.completedByDate,
        14
      ),
      ...(localSnap.smartPlan?.officeAttendance || remoteSnap.smartPlan?.officeAttendance
        ? {
            officeAttendance: mergeOfficeAttendance(
              remoteSnap.smartPlan?.officeAttendance,
              localSnap.smartPlan?.officeAttendance
            )
          }
        : {}),
      ...(localSnap.smartPlan?.notifications || remoteSnap.smartPlan?.notifications
        ? {
            notifications: mergeNotifications(
              remoteSnap.smartPlan?.notifications,
              localSnap.smartPlan?.notifications
            )
          }
        : {}),
      ...(localSnap.smartPlan?.studyMonitor || remoteSnap.smartPlan?.studyMonitor
        ? {
            studyMonitor: mergeStudyMonitor(
              remoteSnap.smartPlan?.studyMonitor,
              localSnap.smartPlan?.studyMonitor
            )
          }
        : {}),
      ...(localSnap.smartPlan?.studyExtras || remoteSnap.smartPlan?.studyExtras
        ? {
            studyExtras: mergeStudyExtras(
              remoteSnap.smartPlan?.studyExtras,
              localSnap.smartPlan?.studyExtras
            )
          }
        : {}),
      ...(localSnap.smartPlan?.auLinkBookmarks || remoteSnap.smartPlan?.auLinkBookmarks
        ? {
            auLinkBookmarks: {
              ...(remoteSnap.smartPlan?.auLinkBookmarks || {}),
              ...(localSnap.smartPlan?.auLinkBookmarks || {})
            }
          }
        : {}),
      ...(localSnap.smartPlan?.lastResumePosition || remoteSnap.smartPlan?.lastResumePosition
        ? {
            lastResumePosition: (() => {
              const lp = localSnap.smartPlan?.lastResumePosition;
              const rp = remoteSnap.smartPlan?.lastResumePosition;
              if (!lp) return rp;
              if (!rp) return lp;
              return toMs(lp.updatedAt) >= toMs(rp.updatedAt) ? lp : rp;
            })()
          }
        : {})
    }
  };
}
