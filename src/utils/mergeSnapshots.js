/**
 * Intelligently merges local and remote study snapshots without erasing or overwriting unique activity.
 * Combines answers, notes, bookmarks, progress maps, and attempt logs from both devices.
 */
export function mergeStudySnapshots(localSnap, remoteSnap) {
  if (!localSnap) return remoteSnap || {};
  if (!remoteSnap) return localSnap || {};

  const merged = {
    version: Math.max(Number(localSnap.version || 3), Number(remoteSnap.version || 3)),
    updatedAt: new Date().toISOString(),
    theme: localSnap.theme || remoteSnap.theme || 'light',
    
    workspaceStore: {
      folderId: localSnap.workspaceStore?.folderId || remoteSnap.workspaceStore?.folderId || '',
      catalog: localSnap.workspaceStore?.catalog || remoteSnap.workspaceStore?.catalog || null,
      readingProgress: {
        ...(remoteSnap.workspaceStore?.readingProgress || {}),
        ...(localSnap.workspaceStore?.readingProgress || {})
      },
      notes: (() => {
        const map = new Map();
        for (const n of remoteSnap.workspaceStore?.notes || []) {
          if (n?.id) map.set(n.id, n);
        }
        for (const n of localSnap.workspaceStore?.notes || []) {
          if (n?.id) {
            const existing = map.get(n.id);
            if (!existing || new Date(n.updatedAt || 0) >= new Date(existing.updatedAt || 0)) {
              map.set(n.id, n);
            }
          }
        }
        return [...map.values()].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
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
          if (!prev || new Date(v?.last_studied_at || 0) >= new Date(prev?.last_studied_at || 0)) {
            out[k] = {
              ...(prev || {}),
              ...(v || {}),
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
          if (!prev || new Date(r.last_reviewed_at || r.created_at || 0) >= new Date(prev.last_reviewed_at || prev.created_at || 0)) {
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
          if (!prev || (ma.status === 'submitted' && prev.status !== 'submitted') || new Date(ma.submitted_at || ma.started_at || 0) >= new Date(prev.submitted_at || prev.started_at || 0)) {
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
        return [...map.values()].sort((a, b) => new Date(a.attempted_at || 0) - new Date(b.attempted_at || 0));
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
          if (!prev || new Date(v?.attemptedAt || 0) >= new Date(prev?.attemptedAt || 0)) {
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
      answers: {
        ...(remoteSnap.yctProgress?.answers || {}),
        ...(localSnap.yctProgress?.answers || {})
      },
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
      items: {
        ...(remoteSnap.mistakes?.items || {}),
        ...(localSnap.mistakes?.items || {})
      }
    },

    goals: {
      dailyTarget: Math.max(
        Number(localSnap.goals?.dailyTarget || 25),
        Number(remoteSnap.goals?.dailyTarget || 25)
      ),
      examDate: localSnap.goals?.examDate || remoteSnap.goals?.examDate || '',
      log: {
        ...(remoteSnap.goals?.log || {}),
        ...(localSnap.goals?.log || {})
      }
    },

    smartPlan: {
      durationMin: Math.max(
        Number(localSnap.smartPlan?.durationMin || 20),
        Number(remoteSnap.smartPlan?.durationMin || 20)
      ),
      completedByDate: {
        ...(remoteSnap.smartPlan?.completedByDate || {}),
        ...(localSnap.smartPlan?.completedByDate || {})
      },
      ...(localSnap.smartPlan?.officeAttendance || remoteSnap.smartPlan?.officeAttendance
        ? {
            officeAttendance: {
              ...(remoteSnap.smartPlan?.officeAttendance || {}),
              ...(localSnap.smartPlan?.officeAttendance || {})
            }
          }
        : {}),
      ...(localSnap.smartPlan?.notifications || remoteSnap.smartPlan?.notifications
        ? {
            notifications: {
              ...(remoteSnap.smartPlan?.notifications || {}),
              ...(localSnap.smartPlan?.notifications || {})
            }
          }
        : {}),
      ...(localSnap.smartPlan?.studyMonitor || remoteSnap.smartPlan?.studyMonitor
        ? {
            studyMonitor: (() => {
              const r = remoteSnap.smartPlan?.studyMonitor || {};
              const l = localSnap.smartPlan?.studyMonitor || {};
              const sessionMap = new Map();
              for (const s of [...(r.completedSessions || []), ...(l.completedSessions || [])]) {
                const key = s?.id || `${s?.startedAt || ''}:${s?.endedAt || ''}`;
                if (key) sessionMap.set(key, s);
              }
              return {
                ...r,
                ...l,
                completedSessions: [...sessionMap.values()].slice(0, 40),
                unitSprints: { ...(r.unitSprints || {}), ...(l.unitSprints || {}) },
                wellbeingByDate: { ...(r.wellbeingByDate || {}), ...(l.wellbeingByDate || {}) }
              };
            })()
          }
        : {}),
      ...(localSnap.smartPlan?.studyExtras || remoteSnap.smartPlan?.studyExtras
        ? {
            studyExtras: (() => {
              const r = remoteSnap.smartPlan?.studyExtras || {};
              const l = localSnap.smartPlan?.studyExtras || {};
              const trapMap = new Map();
              for (const t of [...(r.traps || []), ...(l.traps || [])]) {
                const key = t?.id || `${t?.tag || ''}:${t?.note || ''}`;
                if (key) trapMap.set(key, t);
              }
              const pyqMap = new Map();
              for (const p of [...(r.importedPyqs || []), ...(l.importedPyqs || [])]) {
                const key = p?.id || `${p?.questionText || ''}`;
                if (key) pyqMap.set(key, p);
              }
              return {
                ...r,
                ...l,
                traps: [...trapMap.values()].slice(0, 300),
                mockPostMortems: { ...(r.mockPostMortems || {}), ...(l.mockPostMortems || {}) },
                flashcards: { ...(r.flashcards || {}), ...(l.flashcards || {}) },
                plan45: { ...(r.plan45 || {}), ...(l.plan45 || {}) },
                importedPyqs: [...pyqMap.values()].slice(0, 600),
                officialSyncMeta: { ...(r.officialSyncMeta || {}), ...(l.officialSyncMeta || {}) }
              };
            })()
          }
        : {}),
      ...(localSnap.smartPlan?.auLinkBookmarks || remoteSnap.smartPlan?.auLinkBookmarks
        ? {
            auLinkBookmarks: {
              ...(remoteSnap.smartPlan?.auLinkBookmarks || {}),
              ...(localSnap.smartPlan?.auLinkBookmarks || {})
            }
          }
        : {})
    }
  };

  return merged;
}
