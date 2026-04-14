import { useRef, useState } from "react";

export default function useRecorder() {
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const [recording, setRecording] = useState(false);

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      throw new Error("Screen recording is not supported in this browser.");
    }

    const displayStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true
    });

    const recorder = new MediaRecorder(displayStream, {
      mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm"
    });

    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };

    recorder.onstop = () => {
      displayStream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;
      setRecording(false);
    };

    recorder.start(1000);
    recorderRef.current = recorder;
    streamRef.current = displayStream;
    setRecording(true);
  };

  const stopRecording = async () => {
    if (!recorderRef.current) return null;

    return new Promise((resolve) => {
      const recorder = recorderRef.current;
      recorder.addEventListener(
        "stop",
        () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
          const url = URL.createObjectURL(blob);
          resolve({ blob, url, mimeType: recorder.mimeType });
        },
        { once: true }
      );
      recorder.stop();
    });
  };

  const downloadRecording = (url, fileName = `room-session-${Date.now()}.webm`) => {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
  };

  return {
    recording,
    startRecording,
    stopRecording,
    downloadRecording
  };
}
