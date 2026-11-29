import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX, 
  RotateCw, MessageSquare, Send, Check, ShieldCheck, 
  Maximize2, Minimize2, Sparkles, User, ShoppingBag, Truck, MapPin, X
} from 'lucide-react';
import { Product } from '../types';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { formatPrice } from '../utils/currency';
import api from '../services/apiClient';
import { hasCurrentOnlinePresence } from '../utils/marketplaceBugRules';
import { isVoiceCallsEnabled } from '../services/flagsmithService';

export interface ChatUserContext {
  id?: string;
  name: string;
  avatar?: string;
  marketplazaId?: string;
  isVerified?: boolean;
  isBusinessVerified?: boolean;
  isGenesisMember?: boolean;
  sellerRole?: string;
  role?: string;
  badge?: string;
  phone?: string;
  location?: string;
  vehicle?: string;
  joinedDate?: string;
  isOnline?: boolean;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'peer' | 'system';
  text: string;
  time: string;
  callType?: 'voice' | 'video';
  duration?: string;
}

interface CommunicationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: ChatUserContext | null;
  currentUserId?: string;
  product?: Product | null;
  currencySymbol?: string;
  theme?: 'light' | 'dark';
  onShowToast?: (msg: string) => void;
  onSelectProduct?: (product: Product) => void;
  initialCallMode?: 'voice' | 'video' | null;
  incomingCallSession?: { callId: string; offerSdp: string; callerIce?: any[] } | null;
  onClearIncomingCall?: () => void;
}

export function CommunicationDrawer({
  isOpen,
  onClose,
  user,
  currentUserId,
  product = null,
  currencySymbol = '₦',
  theme = 'light',
  onShowToast,
  onSelectProduct,
  initialCallMode = null,
  incomingCallSession = null,
  onClearIncomingCall
}: CommunicationDrawerProps) {
  const [chatMessage, setChatMessage] = useState('');
  const [backendChatId, setBackendChatId] = useState<string | null>(null);
  const [activeCall, setActiveCall] = useState<'voice' | null>(initialCallMode === 'voice' ? 'voice' : null);
  const [callStatus, setCallStatus] = useState<'calling' | 'connected' | 'ended'>('calling');
  const [callDuration, setCallDuration] = useState(0);
  const [callMinimized, setCallMinimized] = useState(false);

  // Call controls state
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const voiceCallsEnabled = isVoiceCallsEnabled();

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeCallIdRef = useRef<string | null>(null);
  const callPollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appliedRemoteIceCountRef = useRef<number>(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Synchronize chat with backend TraversyMVC chats controller
  useEffect(() => {
    if (!isOpen || !user) return;
    const recipientId = user.id || user.marketplazaId || 'usr_merchant_default';
    api.chats.startChat(recipientId, product?.id).then(res => {
      if (res.status && res.data) {
        const cId = res.data.chat_id || res.data.id;
        if (cId) {
          setBackendChatId(cId);
          api.chats.getMessages(cId, 30).then(msgRes => {
            if (msgRes.status && Array.isArray(msgRes.data?.messages) && msgRes.data.messages.length > 0) {
              const loadedMsgs: ChatMessage[] = msgRes.data.messages.map((m: any) => {
                const parsedDate = m.created_at
                  ? new Date(
                      typeof m.created_at === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(m.created_at)
                        ? m.created_at.replace(' ', 'T') + '+01:00'
                        : m.created_at
                    )
                  : null;
                return {
                  id: m.message_id || `m_${m.id}`,
                  sender: m.sender_id === recipientId ? 'peer' : 'user',
                  text: m.message,
                  time: parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent'
                };
              });
              setChatHistory(loadedMsgs);
            }
          }).catch(() => {});
        }
      }
    }).catch(() => {});
  }, [isOpen, user?.id, user?.marketplazaId, product?.id]);

  // The chat shows only real messages. It used to open with a greeting written as if the seller or courier had sent it.
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);

  // Reset when the conversation changes
  useEffect(() => {
    if (!user) return;
    setChatHistory([]);
    setActiveCall(initialCallMode === 'voice' ? 'voice' : null);
    setCallStatus('calling');
    setCallDuration(0);
    setCallMinimized(false);
  }, [user?.name, user?.id, user?.role, product?.id, initialCallMode]);

  // Scroll to bottom on new message
  useEffect(() => {
    if (isOpen && !activeCall) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, isOpen, activeCall]);

  // Call duration timer (ticks only once connected)
  useEffect(() => {
    if (!activeCall || callStatus !== 'connected') {
      if (!activeCall) setCallDuration(0);
      return;
    }
    const timer = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeCall, callStatus]);

  const cleanupWebRtc = () => {
    if (callPollTimerRef.current) {
      clearInterval(callPollTimerRef.current);
      callPollTimerRef.current = null;
    }
    try {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {}
    localStreamRef.current = null;
    try {
      pcRef.current?.close();
    } catch {}
    pcRef.current = null;
    activeCallIdRef.current = null;
    appliedRemoteIceCountRef.current = 0;
  };

  useEffect(() => {
    return () => cleanupWebRtc();
  }, []);

  const iceServersRef = useRef<RTCIceServer[] | null>(null);
  const loadIceServers = async (): Promise<RTCIceServer[]> => {
    if (iceServersRef.current) return iceServersRef.current;
    const fallback: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
    try {
      const res: any = await api.calls.iceServers();
      const list = res?.data?.ice_servers;
      iceServersRef.current = Array.isArray(list) && list.length > 0 ? list : fallback;
    } catch {
      iceServersRef.current = fallback;
    }
    return iceServersRef.current!;
  };

  const createPeerConnection = (iceServers: RTCIceServer[]) => {
    const pc = new RTCPeerConnection({ iceServers });
    pc.ontrack = (event) => {
      if (remoteAudioRef.current && event.streams[0]) {
        remoteAudioRef.current.srcObject = event.streams[0];
        remoteAudioRef.current.play().catch(() => {});
      }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        onShowToast?.('The call could not connect on this network. Please try again or send a message.');
      }
    };
    return pc;
  };

  // Wait until the phone has found its network addresses (or 4 seconds pass) so the offer/answer carries all of
  // them in one message. Sending them one by one lost addresses: the first ones were created before the call had
  // an ID, and parallel uploads overwrote each other on the server.
  const waitForIceGathering = (pc: RTCPeerConnection, timeoutMs = 4000) => new Promise<void>((resolve) => {
    if (pc.iceGatheringState === 'complete') return resolve();
    const done = () => {
      pc.removeEventListener('icegatheringstatechange', check);
      clearTimeout(timer);
      resolve();
    };
    const check = () => { if (pc.iceGatheringState === 'complete') done(); };
    const timer = setTimeout(done, timeoutMs);
    pc.addEventListener('icegatheringstatechange', check);
  });

  const startSignalingPoll = (callId: string, role: 'caller' | 'recipient') => {
    if (callPollTimerRef.current) clearInterval(callPollTimerRef.current);
    callPollTimerRef.current = setInterval(async () => {
      try {
        const res = await api.calls.status(callId);
        const call = res?.data?.call;
        if (!call) return;

        const pc = pcRef.current;
        if (role === 'caller' && call.status === 'accepted' && call.answer_sdp && pc && !pc.remoteDescription) {
          await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(call.answer_sdp)));
          setCallStatus('connected');
        }

        if (pc && pc.remoteDescription) {
          const rawIce = role === 'caller' ? call.recipient_ice_json : call.caller_ice_json;
          const iceList = rawIce ? JSON.parse(rawIce) : [];
          if (Array.isArray(iceList)) {
            while (appliedRemoteIceCountRef.current < iceList.length) {
              const cand = iceList[appliedRemoteIceCountRef.current++];
              if (cand) {
                await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
              }
            }
          }
        }

        if (call.status === 'rejected' || call.status === 'ended' || call.status === 'missed') {
          const msg = call.status === 'rejected' ? 'Call was declined.' : call.status === 'missed' ? 'No answer.' : 'Voice call ended.';
          onShowToast?.(msg);
          cleanupWebRtc();
          setActiveCall(null);
          setCallStatus('calling');
          setCallDuration(0);
          onClearIncomingCall?.();
        }
      } catch {
        // transient poll error
      }
    }, 1500);
  };

  // Answer incoming call when drawer opens with incomingCallSession
  useEffect(() => {
    if (!isOpen || !incomingCallSession) return;
    let cancelled = false;
    const answerIncoming = async () => {
      try {
        cleanupWebRtc();
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        localStreamRef.current = stream;
        const pc = createPeerConnection(await loadIceServers());
        pcRef.current = pc;
        stream.getTracks().forEach(track => pc.addTrack(track, stream));

        await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(incomingCallSession.offerSdp)));
        if (Array.isArray(incomingCallSession.callerIce)) {
          for (const cand of incomingCallSession.callerIce) {
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          }
          appliedRemoteIceCountRef.current = incomingCallSession.callerIce.length;
        }
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await waitForIceGathering(pc);

        activeCallIdRef.current = incomingCallSession.callId;
        const answerRes: any = await api.calls.answer({
          call_id: incomingCallSession.callId,
          answer_sdp: JSON.stringify(pc.localDescription),
          ice_candidates: [],
        });
        if (!answerRes?.status) {
          throw new Error(answerRes?.message || 'This call has already ended.');
        }

        setActiveCall('voice');
        setCallStatus('connected');
        setCallDuration(0);
        setCallMinimized(false);
        startSignalingPoll(incomingCallSession.callId, 'recipient');
      } catch (err: any) {
        onShowToast?.(err?.message || 'Microphone permission is required to answer voice calls.');
        api.calls.reject(incomingCallSession.callId).catch(() => {});
        cleanupWebRtc();
        onClearIncomingCall?.();
      }
    };
    answerIncoming();
    return () => { cancelled = true; };
  }, [isOpen, incomingCallSession?.callId]);

  // Hooks must run on every render, so they sit above the closed-drawer early return (React error #310)
  const [livePartnerOnline, setLivePartnerOnline] = useState<boolean>(() => (user ? hasCurrentOnlinePresence(user) : false));

  useEffect(() => {
    if (!user) return;
    setLivePartnerOnline(hasCurrentOnlinePresence(user));
    if (!isOpen || !backendChatId) return;
    const partnerId = user.id || user.marketplazaId;
    if (!partnerId) return;
    let mounted = true;
    const checkPresence = () => {
      api.chats.presence(backendChatId, partnerId)
        .then((res: any) => {
          if (mounted && res?.status && typeof res.data?.is_online === 'boolean') {
            setLivePartnerOnline(res.data.is_online);
          }
        })
        .catch(() => {});
    };
    checkPresence();
    const timer = setInterval(checkPresence, 15000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [isOpen, backendChatId, user?.id, user?.marketplazaId]);

  if (!isOpen || !user) return null;

  const resolvedAvatar = user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80';
  const isOnline = livePartnerOnline;

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSendMessage = (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const textToSend = customText || chatMessage;
    if (!textToSend.trim()) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: textToSend.trim(),
      time: now
    };

    // No live conversation: never show the message as sent, and never invent a reply
    if (!backendChatId) {
      onShowToast?.('Message not sent. Please sign in and open the chat from the product page.');
      return;
    }

    setChatHistory((prev) => [...prev, userMsg]);
    if (!customText) setChatMessage('');

    // Send to backend chats API & handle Seller Auto-Reply Bot / Email Fallback
    if (backendChatId) {
      api.chats.sendMessage(backendChatId, textToSend.trim(), product ? { listing_id: product.id } : undefined)
        .then((res: any) => {
          if (!res?.status) {
            setChatHistory((prev) => prev.filter((m) => m.id !== userMsg.id));
            onShowToast?.(res?.message || 'Message not sent. Please try again.');
            return;
          }
          const responseTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          if (res?.data?.auto_reply?.message) {
            setChatHistory((prev) => [
              ...prev,
              {
                id: res.data.auto_reply.message_id || `reply-${Date.now()}`,
                sender: 'peer',
                text: res.data.auto_reply.message,
                time: responseTime
              }
            ]);
          } else if (res?.data?.seller_emailed) {
            setChatHistory((prev) => [
              ...prev,
              {
                id: `emailed-${Date.now()}`,
                sender: 'peer',
                text: 'Your question has been emailed directly to the seller. They will respond shortly.',
                time: responseTime
              }
            ]);
          }
        })
        .catch(() => {
          // Take the message back out so the chat never shows something the other person did not get
          setChatHistory((prev) => prev.filter((m) => m.id !== userMsg.id));
          onShowToast?.('Message not sent. Please check your connection and try again.');
        });
    }
  };

  const handleStartCall = async () => {
    if (!voiceCallsEnabled) {
      onShowToast?.('Voice calls are currently turned off.');
      return;
    }
    const recipientId = user.id || user.marketplazaId;
    if (!recipientId) {
      onShowToast?.('Cannot call this user right now.');
      return;
    }
    try {
      cleanupWebRtc();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      setActiveCall('voice');
      setCallStatus('calling');
      setCallDuration(0);
      setCallMinimized(false);

      const pc = createPeerConnection(await loadIceServers());
      pcRef.current = pc;
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIceGathering(pc);

      const res = await api.calls.initiate({
        recipient_id: recipientId,
        chat_id: backendChatId,
        offer_sdp: JSON.stringify(pc.localDescription),
        ice_candidates: [],
      });

      if (!res?.status || !res?.data?.call_id) {
        throw new Error(res?.message || 'Unable to place voice call.');
      }

      activeCallIdRef.current = res.data.call_id;
      startSignalingPoll(res.data.call_id, 'caller');
      onShowToast?.(`Calling ${user.name}...`);
    } catch (err: any) {
      cleanupWebRtc();
      setActiveCall(null);
      onShowToast?.(err?.message || 'Microphone access is required to place a voice call.');
    }
  };

  const handleEndCall = () => {
    const callIdToClose = activeCallIdRef.current;
    if (callIdToClose) {
      api.calls.end(callIdToClose).catch(() => {});
    }
    cleanupWebRtc();
    if (activeCall) {
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const durationFormatted = formatTimer(callDuration);
      setChatHistory((prev) => [
        ...prev,
        {
          id: `call-sys-${Date.now()}`,
          sender: 'system',
          text: `Voice Call ended • ${durationFormatted}`,
          time: now,
          callType: 'voice',
          duration: durationFormatted
        }
      ]);
      onShowToast?.(`Voice Call ended (${durationFormatted})`);
    }
    setActiveCall(null);
    setCallStatus('calling');
    setCallDuration(0);
    setCallMinimized(false);
    onClearIncomingCall?.();
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    onShowToast?.(nextMuted ? 'Microphone muted' : 'Microphone unmuted');
  };

  const handleToggleSpeaker = () => {
    const nextSpeaker = !isSpeakerOn;
    setIsSpeakerOn(nextSpeaker);
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !nextSpeaker;
    }
    onShowToast?.(nextSpeaker ? 'Speakerphone on' : 'Speakerphone off');
  };

  const isCurrentUserSeller = Boolean(currentUserId && product?.sellerId && currentUserId === product.sellerId);

  // Quick suggestion prompts
  const quickSuggestions = user.role === 'agent' ? [
    'Are you available for pickup now?',
    'The package is ready for collection.',
    'What is your estimated delivery ETA?',
    'Please call when you arrive at the pickup spot.'
  ] : isCurrentUserSeller ? [
    'Yes, this item is currently in stock!',
    'Delivery takes 24–48 hours via Marketplaza Escrow.',
    'Let me know your quantity for a bulk rate.'
  ] : (product && user.role !== 'agent') ? [
    'Is this item still available?',
    'What are the delivery timescales?',
    'Can I negotiate bulk pricing?'
  ] : [
    'Hello, I would like to connect!',
    'Are you available for orders?',
    'What services do you offer?'
  ];

  return (
    <AnimatePresence>
      <motion.div
        id="unified-communication-drawer"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 220 }}
        className={`fixed inset-x-0 bottom-0 top-12 sm:top-14 max-w-2xl mx-auto shadow-2xl z-[70] flex flex-col justify-between rounded-t-[28px] overflow-hidden border-t ${
          theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-black'
        }`}
      >
        {/* Unified Chat Header (Preserving existing Plaza design + Voice/Video controls) */}
        <div
          className={`h-14 px-4 border-b flex items-center justify-between shrink-0 rounded-t-[28px] z-10 transition-colors ${
            theme === 'dark' ? 'bg-[#111111] border-neutral-800' : 'bg-neutral-50 border-neutral-100'
          }`}
        >
          {/* User Avatar & Online Status */}
          <div className="flex items-center gap-2.5 min-w-0 pr-2">
            <div className="relative w-8 h-8 rounded-full overflow-hidden bg-neutral-200 shrink-0 border border-neutral-300 dark:border-neutral-700">
              <img
                src={resolvedAvatar}
                alt={user.name}
                className="w-full h-full object-cover"
              />
              {isOnline && (
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-neutral-900 rounded-full" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 truncate">
                <span className={`text-xs font-bold block leading-none truncate ${theme === 'dark' ? 'text-white' : 'text-black'}`}>
                  {user.name}
                </span>
                <GenesisShieldBadge
                  sellerId={user.id}
                  sellerName={user.name}
                  isGenesisMember={user.isGenesisMember}
                  size="xs"
                />
                {user.isBusinessVerified && (
                  <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-[8.5px] font-black px-1.5 py-0.2 rounded-full shrink-0 flex items-center gap-0.5">
                    <Check className="w-2.5 h-2.5 text-emerald-500 stroke-[3]" />
                    <span>Trusted</span>
                  </span>
                )}
              </div>
              <span className={`text-[9.5px] font-bold block mt-0.5 truncate ${
                isOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-400'
              }`}>
                ● {isOnline ? 'Online' : 'Offline'} • {user.role === 'agent' ? `Delivery Courier • ${user.vehicle || 'Motorcycle'}` : isCurrentUserSeller ? 'Buyer Inquiry' : user.sellerRole === 'none' ? 'Marketplace User' : 'Merchant'}
              </span>
            </div>
          </div>

          {/* Action Icons in Header: Voice Call (feature-flagged), Close */}
          <div className="flex items-center gap-1.5 shrink-0">
            <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
            {voiceCallsEnabled && (
              <button
                type="button"
                id="header-voice-call-btn"
                onClick={handleStartCall}
                title="Voice Call"
                className={`w-8.5 h-8.5 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-90 ${
                  activeCall === 'voice'
                    ? 'bg-emerald-500 text-white shadow-xs ring-2 ring-emerald-500/30'
                    : theme === 'dark'
                    ? 'bg-neutral-800 hover:bg-neutral-700 text-emerald-400'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/60'
                }`}
              >
                <Phone className="w-4 h-4" />
              </button>
            )}

            {/* Close button */}
            <button
              type="button"
              id="close-communication-drawer-btn"
              onClick={() => {
                if (activeCall) {
                  handleEndCall();
                }
                onClose();
              }}
              className={`w-8.5 h-8.5 rounded-full flex items-center justify-center font-bold cursor-pointer transition-colors ${
                theme === 'dark'
                  ? 'bg-neutral-800 hover:bg-neutral-700 text-white'
                  : 'bg-neutral-200 hover:bg-neutral-300 text-black'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Minimized Call Floating Banner (When user chooses to chat during a call) */}
        {activeCall && callMinimized && (
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-4 py-2 flex items-center justify-between text-xs shadow-md shrink-0">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
              </span>
              <span className="font-bold">
                Voice Call ({formatTimer(callDuration)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCallMinimized(false)}
                className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[10.5px] font-bold cursor-pointer"
              >
                Expand Call
              </button>
              <button
                type="button"
                onClick={handleEndCall}
                className="px-2.5 py-1 rounded-lg bg-red-500 hover:bg-red-600 text-[10.5px] font-bold cursor-pointer"
              >
                End
              </button>
            </div>
          </div>
        )}

        {/* Delivery Agent Information Banner (Only details related to the delivery agent) */}
        {user.role === 'agent' && !activeCall && (
          <div
            id="delivery-agent-context-banner"
            className={`px-4 py-2.5 border-b flex items-center justify-between gap-3 shrink-0 ${
              theme === 'dark' ? 'bg-neutral-900/90 border-neutral-800' : 'bg-orange-50/80 border-orange-100'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FF6B00]/10 text-[#FF6B00] border border-[#FF6B00]/20 flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5 text-[#FF6B00]" />
              </div>
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9.5px] text-neutral-400 font-bold uppercase tracking-wider">
                    Assigned Delivery Agent
                  </span>
                  <span className="text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-1.5 py-0.2 rounded-full flex items-center gap-0.5 border border-emerald-500/20">
                    <ShieldCheck className="w-2.5 h-2.5" /> Verified Courier
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className={`text-xs font-bold truncate ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                    Transport: {user.vehicle || 'Motorcycle'}
                  </span>
                  {user.location && (
                    <span className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate flex items-center gap-0.5">
                      • <MapPin className="w-2.5 h-2.5 text-[#FF6B00] shrink-0 inline" /> {user.location}
                    </span>
                  )}
                </div>
                {user.phone && (
                  <div className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 flex items-center gap-1 mt-0.5">
                    <span>Direct: {user.phone}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 text-right">
              <span className="inline-block px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                On Duty
              </span>
            </div>
          </div>
        )}

        {/* Product Context Banner (Only when chatting with seller/buyer about a product, NOT for delivery agents) */}
        {product && user.role !== 'agent' && !activeCall && (
          <div
            className={`px-4 py-2.5 border-b flex items-center justify-between gap-3 shrink-0 ${
              theme === 'dark' ? 'bg-neutral-900/90 border-neutral-800' : 'bg-orange-50/70 border-orange-100'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={
                  product.image ||
                  product.images?.[0] ||
                  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=120&q=80'
                }
                alt={product.name}
                className="w-10 h-10 rounded-xl object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
              />
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-[9.5px] text-neutral-400 font-bold uppercase tracking-wider">
                    Product Listing Context
                  </span>
                  <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                    <ShieldCheck className="w-2.5 h-2.5" /> Escrow
                  </span>
                </div>
                <h4 className={`text-xs font-bold truncate ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                  {product.name}
                </h4>
                <div className="text-xs font-black font-display text-[#FF6B00] font-mono">
                  {formatPrice(product.price, currencySymbol)}
                </div>
              </div>
            </div>

            {onSelectProduct && (
              <button
                type="button"
                onClick={() => onSelectProduct(product)}
                className="text-[10.5px] font-bold px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 shrink-0 cursor-pointer shadow-2xs"
              >
                View
              </button>
            )}
          </div>
        )}

        {/* BODY AREA: Switch between Live Call Screen vs. Standard Chat Messages */}
        {activeCall && !callMinimized ? (
          /* Active Call Screen (Voice or Video) */
          <div className={`flex-1 flex flex-col justify-between p-6 relative overflow-hidden ${
            theme === 'dark' ? 'bg-[#0f0f0f]' : 'bg-neutral-900 text-white'
          }`}>
            {/* Top Bar inside Call */}
            <div className="flex items-center justify-between z-10">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md text-[10px] font-mono font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  {callStatus === 'calling' ? 'Calling...' : `HD Live • ${formatTimer(callDuration)}`}
                </span>
                {product && (
                  <span className="px-2 py-0.5 rounded-full bg-black/40 text-[9px] text-neutral-300 truncate max-w-[140px]">
                    {product.name}
                  </span>
                )}
              </div>

              {/* Minimize Call to type messages */}
              <button
                type="button"
                onClick={() => setCallMinimized(true)}
                title="Message while on call"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md cursor-pointer transition-colors flex items-center gap-1 text-xs"
              >
                <MessageSquare className="w-4 h-4" />
                <span className="text-[10px] font-bold hidden sm:inline">Chat</span>
              </button>
            </div>

            {/* Central Visual for Voice Call */}
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 my-auto z-10">
              <div className="relative">
                {/* Ripple wave animations */}
                <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping scale-150 duration-1000" />
                <div className="absolute inset-0 rounded-full bg-emerald-500/10 scale-125 animate-pulse" />
                
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-4 border-emerald-500/40 shadow-2xl p-1 bg-neutral-800">
                  <img
                    src={resolvedAvatar}
                    alt={user.name}
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-display font-black text-white">
                  {user.name}
                </h3>
                <p className="text-xs text-neutral-400 font-medium mt-0.5">
                  {callStatus === 'calling' ? 'Ringing...' : 'Voice Call Connected'}
                </p>
              </div>
            </div>

            {/* In-Call Action Control Bar */}
            <div className="z-10 pt-4 flex items-center justify-center gap-3 sm:gap-4">
              {/* Mute Mic */}
              <button
                type="button"
                onClick={handleToggleMute}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isMuted ? 'bg-red-500 text-white' : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {/* Speakerphone */}
              <button
                type="button"
                onClick={handleToggleSpeaker}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isSpeakerOn ? 'bg-white/25 text-white' : 'bg-white/10 text-neutral-400'
                }`}
                title="Toggle Speaker"
              >
                {isSpeakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>

              {/* Red End Call Button */}
              <button
                type="button"
                id="end-call-btn"
                onClick={handleEndCall}
                className="w-14 h-14 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 text-white flex items-center justify-center shadow-lg cursor-pointer transition-all ml-2"
                title="End Call"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
            </div>
          </div>
        ) : (
          /* STANDARD CHAT VIEW (Preserving exact existing Plaza layout & styling) */
          <>
            {/* Chat Messages List */}
            <div
              className={`flex-1 overflow-y-auto p-4 space-y-3.5 transition-colors ${
                theme === 'dark' ? 'bg-[#111111]' : 'bg-neutral-50'
              }`}
            >
              {chatHistory.map((msg) => {
                if (msg.sender === 'system') {
                  return (
                    <div key={msg.id} className="flex justify-center my-2">
                      <span className="px-3 py-1 rounded-full bg-neutral-200/80 dark:bg-neutral-800 text-[10px] font-mono text-neutral-600 dark:text-neutral-400 border border-neutral-300/50 dark:border-neutral-700/50 flex items-center gap-1.5 shadow-2xs">
                        {msg.text}
                      </span>
                    </div>
                  );
                }

                const isUser = msg.sender === 'user';

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[82%] ${
                      isUser ? 'ml-auto items-end' : 'mr-auto items-start'
                    }`}
                  >
                    <div
                      className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        isUser
                          ? 'bg-[#FF6B00] text-white rounded-tr-none shadow-xs'
                          : theme === 'dark'
                          ? 'bg-[#181818] text-white rounded-tl-none border border-neutral-800 shadow-sm'
                          : 'bg-white text-black rounded-tl-none border border-neutral-100 shadow-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[9px] text-neutral-400 mt-1 font-mono">{msg.time}</span>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Action Suggestion Chips */}
            <div className={`px-4 py-2 border-t flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 ${
              theme === 'dark' ? 'bg-[#141414] border-neutral-800' : 'bg-white border-neutral-100'
            }`}>
              {quickSuggestions.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(undefined, prompt)}
                  className={`text-[10px] font-medium px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-neutral-800/80 hover:bg-neutral-700 border-neutral-700 text-neutral-300'
                      : 'bg-neutral-100 hover:bg-neutral-200 border-neutral-200 text-neutral-700'
                  }`}
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Chat Input form (Preserving existing Plaza input & send button) */}
            <form
              onSubmit={(e) => handleSendMessage(e)}
              className={`h-16 px-4 border-t flex items-center gap-2 shrink-0 ${
                theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-100'
              }`}
            >
              <input
                type="text"
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                placeholder={isCurrentUserSeller ? `Reply to ${user.name}...` : product ? `Ask vendor about delivery or bulk rates...` : `Type a message to ${user.name}...`}
                className={`flex-1 text-xs px-3.5 h-11 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#FF6B00] border transition-colors ${
                  theme === 'dark'
                    ? 'bg-neutral-900 text-white border-neutral-800 focus:bg-black placeholder-neutral-500'
                    : 'bg-neutral-50 text-black border-neutral-200 focus:bg-white placeholder-neutral-400'
                }`}
              />
              <button
                type="submit"
                id="send-chat-message-btn"
                className="w-11 h-11 bg-[#FF6B00] hover:bg-[#E56000] text-white rounded-xl flex items-center justify-center cursor-pointer active:scale-95 transition-all shadow-xs shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
