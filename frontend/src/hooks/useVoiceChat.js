import { useCallback, useEffect, useRef, useState } from 'react';
import { EVENTS } from '../net/socket.js';

function iceServers() {
  const configured = import.meta.env.VITE_STUN_SERVERS;
  if (configured) {
    const list = configured.split(',').map((url) => url.trim()).filter(Boolean).map((urls) => ({ urls }));
    if (list.length) return list;
  }
  return [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
}

export function useVoiceChat({ socket, nearbyIds, voiceEnabledIds, voiceVolume, pushToTalk, onError }) {
  const [micOn, setMicOn] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [pttActive, setPttActive] = useState(false);
  const [speakingIds, setSpeakingIds] = useState([]);
  const [error, setError] = useState('');

  const streamRef = useRef(null);
  const peersRef = useRef(new Map());
  const audiosRef = useRef(new Map());
  const analysersRef = useRef(new Map());
  const pendingIceRef = useRef(new Map());
  const contextRef = useRef(null);
  const frameRef = useRef(0);
  const speakingRef = useRef([]);

  const activeRef = useRef(false);
  const nearbyRef = useRef(nearbyIds);
  const voicesRef = useRef(voiceEnabledIds);
  const volumeRef = useRef(voiceVolume);
  const pttRef = useRef(pushToTalk && pttActive);
  const onErrorRef = useRef(onError);

  nearbyRef.current = nearbyIds;
  voicesRef.current = voiceEnabledIds;
  volumeRef.current = voiceVolume;
  pttRef.current = pushToTalk && pttActive;
  onErrorRef.current = onError;
  activeRef.current = micOn && !deafened;

  const report = useCallback((message) => {
    setError(message);
    if (onErrorRef.current) onErrorRef.current(message);
  }, []);

  const closePeer = useCallback((id) => {
    const peer = peersRef.current.get(id);
    if (peer) {
      peer.ontrack = null;
      peer.onicecandidate = null;
      peer.onconnectionstatechange = null;
      peer.close();
      peersRef.current.delete(id);
    }
    const audio = audiosRef.current.get(id);
    if (audio) {
      audio.pause();
      audio.srcObject = null;
      audiosRef.current.delete(id);
    }
    analysersRef.current.delete(id);
    pendingIceRef.current.delete(id);
  }, []);

  const closeAll = useCallback(() => {
    for (const id of [...peersRef.current.keys()]) closePeer(id);
    setSpeakingIds([]);
    speakingRef.current = [];
  }, [closePeer]);

  const ensurePeer = useCallback((id) => {
    const existing = peersRef.current.get(id);
    if (existing) return existing;

    const peer = new RTCPeerConnection({ iceServers: iceServers() });
    peersRef.current.set(id, peer);

    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) peer.addTrack(track, stream);
    }

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit(EVENTS.VOICE_ICE, {
          targetId: id,
          payload: event.candidate.toJSON ? event.candidate.toJSON() : event.candidate
        });
      }
    };

    peer.ontrack = (event) => {
      let audio = audiosRef.current.get(id);
      if (!audio) {
        audio = new Audio();
        audio.autoplay = true;
        audio.volume = volumeRef.current;
        audio.muted = deafened;
        audiosRef.current.set(id, audio);
      }
      audio.srcObject = event.streams[0];
      audio.play().catch(() => {});

      try {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (Context) {
          if (!contextRef.current) contextRef.current = new Context();
          const context = contextRef.current;
          context.resume().catch(() => {});
          const analyser = context.createAnalyser();
          analyser.fftSize = 512;
          context.createMediaStreamSource(event.streams[0]).connect(analyser);
          analysersRef.current.set(id, analyser);
        }
      } catch {
        // Speaking detection is optional; audio still plays.
      }
    };

    peer.onconnectionstatechange = () => {
      if (peer.connectionState === 'failed' || peer.connectionState === 'closed') closePeer(id);
    };

    return peer;
  }, [closePeer, deafened, socket]);

  const createOffer = useCallback(async (id) => {
    const peer = ensurePeer(id);
    if (!streamRef.current || peer.signalingState === 'closed') return;
    try {
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      socket.emit(EVENTS.VOICE_OFFER, { targetId: id, payload: peer.localDescription });
    } catch {
      closePeer(id);
    }
  }, [closePeer, ensurePeer, socket]);

  useEffect(() => {
    const onSignal = async ({ fromId, type, payload }) => {
      if (!fromId || !activeRef.current) return;
      try {
        if (type === 'offer') {
          const peer = ensurePeer(fromId);
          await peer.setRemoteDescription(payload);
          for (const candidate of pendingIceRef.current.get(fromId) || []) {
            await peer.addIceCandidate(candidate).catch(() => {});
          }
          pendingIceRef.current.delete(fromId);
          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);
          socket.emit(EVENTS.VOICE_ANSWER, { targetId: fromId, payload: peer.localDescription });
        } else if (type === 'answer') {
          const peer = peersRef.current.get(fromId);
          if (peer) await peer.setRemoteDescription(payload);
        } else if (type === 'ice') {
          const peer = peersRef.current.get(fromId);
          if (peer && peer.remoteDescription) await peer.addIceCandidate(payload).catch(() => {});
          else {
            const list = pendingIceRef.current.get(fromId) || [];
            list.push(payload);
            pendingIceRef.current.set(fromId, list);
          }
        } else if (type === 'end') {
          closePeer(fromId);
        }
      } catch {
        closePeer(fromId);
      }
    };

    socket.on(EVENTS.VOICE_SIGNAL, onSignal);
    return () => socket.off(EVENTS.VOICE_SIGNAL, onSignal);
  }, [closePeer, ensurePeer, socket]);

  useEffect(() => {
    const nearby = nearbyRef.current || [];
    const voices = new Set(voicesRef.current || []);
    const desired = activeRef.current ? nearby.filter((id) => voices.has(id)) : [];
    const desiredSet = new Set(desired);

    for (const id of [...peersRef.current.keys()]) {
      if (!desiredSet.has(id)) closePeer(id);
    }
    for (const id of desired) {
      if (!peersRef.current.has(id)) createOffer(id);
    }
  }, [nearbyIds, voiceEnabledIds, micOn, deafened, closePeer, createOffer]);

  useEffect(() => {
    socket.emit(EVENTS.VOICE_TOGGLE, { enabled: micOn && !deafened });
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getAudioTracks()) track.enabled = micOn && !deafened && !pttRef.current;
    }
    for (const audio of audiosRef.current.values()) audio.muted = deafened;
    if (!micOn || deafened) closeAll();
  }, [micOn, deafened, pttActive, pushToTalk, closeAll, socket]);

  useEffect(() => {
    for (const audio of audiosRef.current.values()) audio.volume = voiceVolume;
  }, [voiceVolume]);

  useEffect(() => {
    if (!activeRef.current) return undefined;
    const buffer = new Uint8Array(256);
    let last = 0;

    const loop = (time) => {
      if (time - last > 120) {
        last = time;
        const nowSpeaking = [];
        for (const [id, analyser] of analysersRef.current) {
          analyser.getByteTimeDomainData(buffer);
          let sum = 0;
          for (let i = 0; i < buffer.length; i++) {
            const value = (buffer[i] - 128) / 128;
            sum += value * value;
          }
          if (Math.sqrt(sum / buffer.length) > 0.035) nowSpeaking.push(id);
        }
        const a = speakingRef.current;
        if (a.length !== nowSpeaking.length || a.some((id, i) => id !== nowSpeaking[i])) {
          speakingRef.current = nowSpeaking;
          setSpeakingIds(nowSpeaking);
        }
      }
      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [micOn, deafened, voiceEnabledIds, nearbyIds]);

  useEffect(() => () => {
    cancelAnimationFrame(frameRef.current);
    closeAll();
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (contextRef.current) contextRef.current.close().catch(() => {});
  }, [closeAll]);

  const toggleMic = useCallback(async () => {
    if (micOn) {
      setMicOn(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      report('Voice chat is not supported in this browser');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      streamRef.current = stream;
      for (const track of stream.getAudioTracks()) track.enabled = !pttRef.current;
      setMicOn(true);
      setError('');
    } catch {
      report('Microphone permission was denied');
    }
  }, [micOn, report]);

  return {
    micOn,
    deafened,
    speakingIds,
    error: error,
    toggleMic,
    toggleDeafen: () => setDeafened((value) => !value),
    setPttActive,
    clearError: () => setError('')
  };
}
