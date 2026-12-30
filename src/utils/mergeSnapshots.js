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
      progress: {
        ...(remoteSnap.syllabusLocalState?.progress || {}),
        ...(localSnap.syllabusLocalState?.progress || {})
      },
      bookmarks: [...new Set([
        ...(remoteSnap.syllabusLocalState?.bookmarks || []),
        ...(localSnap.syllabusLocalState?.bookmarks || [])
      ])],
      revision: [...new Set([
        ...(remoteSnap.syllabusLocalState?.revision || []),
        ...(localSnap.syllabusLocalState?.revision || [])
      ])],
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
      })()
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
            studyMonitor: {
              ...(remoteSnap.smartPlan?.studyMonitor || {}),
              ...(localSnap.smartPlan?.studyMonitor || {})
            }
          }
        : {}),
      ...(localSnap.smartPlan?.studyExtras || remoteSnap.smartPlan?.studyExtras
        ? {
            studyExtras: {
              ...(remoteSnap.smartPlan?.studyExtras || {}),
              ...(localSnap.smartPlan?.studyExtras || {})
            }
          }
        : {})
    }
  };

  return merged;
}
