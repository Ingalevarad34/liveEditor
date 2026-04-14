import { useCallback, useEffect, useRef, useState } from "react";

const rtcConfig = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

export default function useVoiceRoom({ socket, roomCode, participants = [], currentUserId }) {
  const peersRef = useRef(new Map());
  const localStreamRef = useRef(null);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState([]);
  const [voiceError, setVoiceError] = useState("");

  const upsertRemoteStream = useCallback((socketId, stream) => {
    setRemoteStreams((prev) => {
      const next = prev.filter((item) => item.socketId !== socketId);
      next.push({ socketId, stream });
      return next;
    });
  }, []);

  const removeRemoteStream = useCallback((socketId) => {
    setRemoteStreams((prev) => prev.filter((item) => item.socketId !== socketId));
  }, []);

  const createPeer = useCallback(
    (targetSocketId) => {
      if (peersRef.current.has(targetSocketId)) return peersRef.current.get(targetSocketId);

      const peer = new RTCPeerConnection(rtcConfig);

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => peer.addTrack(track, localStreamRef.current));
      }

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("voice:signal", {
            roomCode,
            targetSocketId,
            signal: { type: "candidate", candidate: event.candidate }
          });
        }
      };

      peer.ontrack = (event) => {
        const [stream] = event.streams;
        if (stream) upsertRemoteStream(targetSocketId, stream);
      };

      peer.onconnectionstatechange = () => {
        if (["failed", "disconnected", "closed"].includes(peer.connectionState)) {
          removeRemoteStream(targetSocketId);
        }
      };

      peersRef.current.set(targetSocketId, peer);
      return peer;
    },
    [removeRemoteStream, roomCode, socket, upsertRemoteStream]
  );

  const createOffer = useCallback(
    async (targetSocketId) => {
      const peer = createPeer(targetSocketId);
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      socket.emit("voice:signal", {
        roomCode,
        targetSocketId,
        signal: { type: "offer", sdp: offer }
      });
    },
    [createPeer, roomCode, socket]
  );

  useEffect(() => {
    if (!socket) return;

    const handleSignal = async ({ fromSocketId, signal }) => {
      try {
        const peer = createPeer(fromSocketId);

        if (signal.type === "offer") {
          await peer.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);
          socket.emit("voice:signal", {
            roomCode,
            targetSocketId: fromSocketId,
            signal: { type: "answer", sdp: answer }
          });
        } else if (signal.type === "answer") {
          await peer.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        } else if (signal.type === "candidate" && signal.candidate) {
          await peer.addIceCandidate(new RTCIceCandidate(signal.candidate));
        }
      } catch (error) {
        setVoiceError(error.message || "Voice signaling failed");
      }
    };

    socket.on("voice:signal", handleSignal);
    return () => {
      socket.off("voice:signal", handleSignal);
    };
  }, [createPeer, roomCode, socket]);

  useEffect(() => {
    if (!voiceEnabled || !socket?.id) return;

    const remoteParticipants = participants.filter(
      (item) => item.userId !== currentUserId && item.socketId
    );

    for (const participant of remoteParticipants) {
      if (socket.id < participant.socketId) {
        createOffer(participant.socketId).catch(() => {});
      } else {
        createPeer(participant.socketId);
      }
    }
  }, [participants, createOffer, createPeer, currentUserId, socket?.id, voiceEnabled]);

  const startVoice = useCallback(async () => {
    setVoiceError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      setVoiceEnabled(true);

      for (const peer of peersRef.current.values()) {
        stream.getTracks().forEach((track) => peer.addTrack(track, stream));
      }

      socket.emit("voice:state", { roomCode, micEnabled: true, speaking: false });
    } catch (error) {
      setVoiceError(error.message || "Could not access the microphone.");
      throw error;
    }
  }, [roomCode, socket]);

  const stopVoice = useCallback(() => {
    localStreamRef.current?.getTracks()?.forEach((track) => track.stop());
    localStreamRef.current = null;

    peersRef.current.forEach((peer) => peer.close());
    peersRef.current.clear();
    setRemoteStreams([]);
    setVoiceEnabled(false);
    socket.emit("voice:state", { roomCode, micEnabled: false, speaking: false });
  }, [roomCode, socket]);

  const toggleMute = useCallback(() => {
    if (!localStreamRef.current) return;
    const [track] = localStreamRef.current.getAudioTracks();
    if (!track) return;

    track.enabled = !track.enabled;
    socket.emit("voice:state", { roomCode, micEnabled: track.enabled, speaking: false });
  }, [roomCode, socket]);

  useEffect(() => {
    return () => {
      localStreamRef.current?.getTracks()?.forEach((track) => track.stop());
      peersRef.current.forEach((peer) => peer.close());
      peersRef.current.clear();
    };
  }, []);

  return {
    voiceEnabled,
    remoteStreams,
    voiceError,
    startVoice,
    stopVoice,
    toggleMute
  };
}
