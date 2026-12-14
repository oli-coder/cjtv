import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  db,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from '../../lib/firebase';
import { useApp } from '../../context/AppContext';
import { CoordinatorMessage, CoordinatorMessageThread, FieldWorkerAssignment } from '../../types';
import { MessageCircle, Send } from 'lucide-react';

interface CoordinatorContact {
  uid: string;
  name?: string;
  email?: string;
}

const threadIdFor = (workerUid: string, regionId: string, coordinatorUid: string) =>
  `${workerUid}__${regionId}__${coordinatorUid}`;

const formatMessageDate = (value: CoordinatorMessage['createdAt'] | undefined) => {
  if (!value) return '';
  const date = typeof value === 'string' ? new Date(value) : value.toDate();
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
};

const messageTime = (value: CoordinatorMessageThread['lastMessageAt']) =>
  typeof value === 'string' ? new Date(value).getTime() : value.toDate().getTime();

export const CoordinatorMessages: React.FC = () => {
  const { activeClaimRole, activeCoordinatorTerritories, firebaseUser } = useApp();
  const [workerProfile, setWorkerProfile] = useState<FieldWorkerAssignment | null>(null);
  const [coordinators, setCoordinators] = useState<CoordinatorContact[]>([]);
  const [selectedCoordinatorUid, setSelectedCoordinatorUid] = useState('');
  const [threads, setThreads] = useState<CoordinatorMessageThread[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState('');
  const [messages, setMessages] = useState<CoordinatorMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isConversationLoading, setIsConversationLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const isFieldWorker = activeClaimRole === 'FIELD_WORKER';
  const isCoordinator = activeClaimRole === 'COORDINATOR';
  const workerUid = firebaseUser?.uid;
  const regions = useMemo(() => (workerProfile?.regionIds || []).map((id, index) => ({
    id,
    name: workerProfile?.regionNames[index] || id,
  })), [workerProfile]);
  const selectedRegion = regions.find(({ id }) => id === selectedRegionId);
  const coordinator = coordinators.find(({ uid }) => uid === selectedCoordinatorUid) || null;
  const selectedThread = threads.find(({ id }) => id === selectedThreadId) || null;

  useEffect(() => {
    if (!workerUid || !isFieldWorker) {
      setWorkerProfile(null);
      setCoordinators([]);
      setSelectedCoordinatorUid('');
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);
    setErrorMessage('');
    getDoc(doc(db, 'field_workers', workerUid))
      .then(async (workerSnapshot) => {
        if (!workerSnapshot.exists()) throw new Error('Your missionary assignment could not be found.');
        const profile = workerSnapshot.data() as FieldWorkerAssignment;
        if (!active) return;
        setWorkerProfile(profile);
        setSelectedRegionId((current) =>
          profile.regionIds.includes(current) ? current : profile.regionIds[0] || ''
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error('Unable to load the assigned coordinator:', error);
        setErrorMessage(error instanceof Error ? error.message : 'Unable to load your coordinator assignment.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isFieldWorker, workerUid]);

  useEffect(() => {
    if (!isFieldWorker || !selectedRegion) {
      setCoordinators([]);
      setSelectedCoordinatorUid('');
      return;
    }

    const unsubscribe = onSnapshot(
      query(
        collection(db, 'coordinator_region_contacts', selectedRegion.id, 'coordinators'),
      ),
      (snapshot) => {
        const nextCoordinators = snapshot.docs.map((coordinatorDocument) => ({
          ...coordinatorDocument.data(),
          uid: coordinatorDocument.id,
        } as CoordinatorContact));
        setCoordinators(nextCoordinators);
        setSelectedCoordinatorUid((current) => {
          if (nextCoordinators.some(({ uid }) => uid === current)) return current;
          if (workerProfile?.coordinatorUid &&
            nextCoordinators.some(({ uid }) => uid === workerProfile.coordinatorUid)) {
            return workerProfile.coordinatorUid;
          }
          return nextCoordinators[0]?.uid || '';
        });
      },
      (error) => {
        console.error('Unable to load coordinators for the assigned region:', error);
        setErrorMessage('Coordinators for this region could not be loaded.');
      },
    );
    return unsubscribe;
  }, [isFieldWorker, selectedRegion, workerProfile?.coordinatorUid]);

  useEffect(() => {
    if (!workerUid || (!isFieldWorker && !isCoordinator)) {
      setThreads([]);
      setSelectedThreadId('');
      setIsConversationLoading(false);
      return;
    }
    if (!isFieldWorker) return;
    if (!selectedRegion || !selectedCoordinatorUid) {
      setThreads([]);
      setSelectedThreadId('');
      setIsConversationLoading(false);
      return;
    }

    setIsConversationLoading(true);
    const unsubscribe = onSnapshot(
      query(
        collection(db, 'coordinator_message_threads'),
        where('workerUid', '==', workerUid),
        where('coordinatorUid', '==', selectedCoordinatorUid),
        where('regionId', '==', selectedRegion.id),
      ),
      (snapshot) => {
        const regionThread = snapshot.docs
          .map((thread) => ({ ...thread.data(), id: thread.id } as CoordinatorMessageThread))
          [0];
        setThreads(regionThread ? [regionThread] : []);
        setSelectedThreadId(regionThread?.id || '');
        setIsConversationLoading(false);
      },
      (error) => {
        console.error('Unable to load coordinator messages:', error);
        setErrorMessage('Messages for this region could not be loaded.');
        setIsConversationLoading(false);
      },
    );
    return unsubscribe;
  }, [isCoordinator, isFieldWorker, selectedCoordinatorUid, selectedRegion, workerUid]);

  useEffect(() => {
    if (!workerUid || (!isFieldWorker && !isCoordinator)) {
      setThreads([]);
      setSelectedThreadId('');
      setIsConversationLoading(false);
      return;
    }
    if (!isCoordinator) return;

    if (activeCoordinatorTerritories.length === 0) {
      setThreads([]);
      setSelectedThreadId('');
      setIsConversationLoading(false);
      return;
    }

    setIsConversationLoading(true);
    const inboxThreads = new Map<string, CoordinatorMessageThread>();
    const loadedRegions = new Set<string>();
    const unsubscribers = activeCoordinatorTerritories.map(({ id: regionId }) =>
      onSnapshot(
        query(
          collection(db, 'coordinator_message_threads'),
          where('coordinatorUid', '==', workerUid),
          where('regionId', '==', regionId),
        ),
        (snapshot) => {
          snapshot.docs.forEach((thread) => inboxThreads.set(
            thread.id,
            { ...thread.data(), id: thread.id } as CoordinatorMessageThread
          ));
          loadedRegions.add(regionId);
          const nextThreads = [...inboxThreads.values()]
            .sort((a, b) => messageTime(b.lastMessageAt) - messageTime(a.lastMessageAt));
          setThreads(nextThreads);
          setSelectedThreadId((current) =>
            nextThreads.some(({ id }) => id === current) ? current : nextThreads[0]?.id || ''
          );
          if (loadedRegions.size === activeCoordinatorTerritories.length) {
            setIsConversationLoading(false);
          }
        },
        (error) => {
          console.error('Unable to load coordinator message inbox:', error);
          setErrorMessage('The coordinator message inbox could not be loaded.');
          setIsConversationLoading(false);
        },
      )
    );
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [activeCoordinatorTerritories, isCoordinator, isFieldWorker, workerUid]);

  useEffect(() => {
    setMessages([]);
    if (!selectedThreadId) return;

    const messagesQuery = query(
      collection(db, 'coordinator_message_threads', selectedThreadId, 'messages'),
      orderBy('createdAt', 'asc'),
    );
    const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
      setMessages(snapshot.docs.map((message) =>
        ({ ...message.data(), id: message.id } as CoordinatorMessage)
      ));
    }, (error) => {
      console.error('Unable to subscribe to coordinator messages:', error);
      setErrorMessage('Messages could not be loaded.');
    });
    return unsubscribe;
  }, [selectedThreadId]);

  const handleSend = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || body.length > 2000 || !workerUid || isConversationLoading) return;
    if (isFieldWorker && (!workerProfile || !coordinator || !selectedRegion)) {
      setErrorMessage('Select an assigned coordinator before sending a message.');
      return;
    }
    if (isCoordinator && !selectedThread) {
      setErrorMessage('Select a missionary conversation before replying.');
      return;
    }

    const regionId = isFieldWorker ? selectedRegion!.id : selectedThread!.regionId;
    const threadId = isFieldWorker
      ? threadIdFor(workerUid, regionId, coordinator!.uid)
      : selectedThread!.id;
    const existingThread = threads.find((thread) => thread.id === threadId);
    const threadRef = doc(db, 'coordinator_message_threads', threadId);
    const messageRef = doc(collection(db, 'coordinator_message_threads', threadId, 'messages'));
    setIsSending(true);
    setErrorMessage('');
    try {
      const batch = writeBatch(db);
      const lastMessageFields = {
        lastMessage: body,
        lastMessageId: messageRef.id,
        lastMessageAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const threadData = {
        workerUid: isFieldWorker ? workerUid : selectedThread!.workerUid,
        workerName: isFieldWorker ? workerProfile!.name : selectedThread!.workerName,
        coordinatorUid: isFieldWorker ? coordinator!.uid : workerUid,
        coordinatorName: isFieldWorker
          ? coordinator!.name || 'Assigned coordinator'
          : selectedThread!.coordinatorName,
        regionId,
        regionName: isFieldWorker ? selectedRegion!.name : selectedThread!.regionName,
        ...lastMessageFields,
        ...(!existingThread ? { createdAt: serverTimestamp() } : {}),
      };
      batch.set(threadRef, threadData, { merge: true });
      batch.set(messageRef, {
        senderUid: workerUid,
        senderRole: isFieldWorker ? 'FIELD_WORKER' : 'COORDINATOR',
        body,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      setDraft('');
    } catch (error) {
      console.error('Unable to send coordinator message:', error);
      setErrorMessage(error instanceof Error ? error.message : 'Unable to send your message.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
          <MessageCircle className="h-5 w-5 text-indigo-600" />
          {isFieldWorker ? 'Message your coordinator' : 'Missionary messages'}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Messages are private to the assigned missionary and coordinator for each region.
        </p>
        {isFieldWorker && coordinator?.email && (
          <a className="mt-3 inline-block text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400" href={`mailto:${coordinator.email}`}>
            Email {coordinator.name || 'your coordinator'}
          </a>
        )}
      </header>

      {errorMessage && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
          {errorMessage}
        </p>
      )}

      {isLoading ? (
        <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 dark:bg-slate-900">Loading coordinator assignment…</p>
      ) : isFieldWorker && regions.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 dark:bg-slate-900">No regions are assigned to your missionary account.</p>
      ) : isFieldWorker && !coordinators.length ? (
        <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 dark:bg-slate-900">No coordinators are assigned to this region yet. Contact an administrator.</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-[minmax(12rem,0.8fr)_2fr]">
          <aside className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            {isFieldWorker ? (
              <>
                <label htmlFor="message-region" className="text-xs font-semibold text-slate-700 dark:text-slate-200">Assigned region</label>
                <select
                  id="message-region"
                  value={selectedRegionId}
                  onChange={(event) => {
                    setSelectedRegionId(event.target.value);
                    setSelectedCoordinatorUid('');
                    setErrorMessage('');
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {regions.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
                <label htmlFor="message-coordinator" className="mt-3 block text-xs font-semibold text-slate-700 dark:text-slate-200">Coordinator</label>
                <select
                  id="message-coordinator"
                  value={selectedCoordinatorUid}
                  onChange={(event) => setSelectedCoordinatorUid(event.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {coordinators.map((item) => (
                    <option key={item.uid} value={item.uid}>{item.name || item.email || item.uid}</option>
                  ))}
                </select>
              </>
            ) : threads.length ? (
              <div className="space-y-1">
                {threads.map((thread) => (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => setSelectedThreadId(thread.id)}
                    className={`w-full rounded-xl p-3 text-left ${
                      selectedThreadId === thread.id
                        ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <strong className="block text-sm">{thread.workerName}</strong>
                    <span className="block text-xs">{thread.regionName}</span>
                    <span className="mt-1 block truncate text-xs opacity-70">{thread.lastMessage}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="p-2 text-sm text-slate-500">No missionary messages yet.</p>
            )}
          </aside>

          <div className="flex min-h-[26rem] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-100 p-4 dark:border-slate-800">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                {isFieldWorker ? selectedRegion?.name || 'Select a region' : selectedThread
                  ? `${selectedThread.workerName} · ${selectedThread.regionName}`
                  : 'Select a conversation'}
              </h2>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500">
                  {isFieldWorker ? 'Start a conversation with your coordinator.' : 'No messages in this conversation yet.'}
                </p>
              ) : messages.map((message) => {
                const ownMessage = message.senderUid === workerUid;
                return (
                  <div key={message.id} className={`flex ${ownMessage ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-2 ${
                      ownMessage
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                    }`}>
                      <p className="whitespace-pre-wrap break-words text-sm">{message.body}</p>
                      <time className="mt-1 block text-right text-[10px] opacity-70">{formatMessageDate(message.createdAt)}</time>
                    </div>
                  </div>
                );
              })}
            </div>
            <form onSubmit={(event) => void handleSend(event)} className="flex gap-2 border-t border-slate-100 p-3 dark:border-slate-800">
              <textarea
                required
                maxLength={2000}
                rows={2}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                disabled={isSending || isConversationLoading ||
                  (isFieldWorker && !coordinator) || (isCoordinator && !selectedThread)}
                aria-label="Message"
                placeholder="Write a message…"
                className="min-w-0 flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                disabled={isSending || isConversationLoading || !draft.trim() ||
                  (isFieldWorker && !coordinator) || (isCoordinator && !selectedThread)}
                className="self-end rounded-xl bg-indigo-600 p-3 text-white hover:bg-indigo-700 disabled:opacity-50"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
