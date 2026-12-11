import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Sparkles,
  Activity,
  Download,
  Upload,
  Check,
  X,
  FileAudio,
} from 'lucide-react';
import { blobToBase64, ambientPlayer } from '../utils/audioSynth';
import { deleteAudioByUrl, resolveAudioUrl, saveAudioBlob } from '../utils/audioStore';

interface VoiceRecorderProps {
  initialAudioUrl?: string;
  initialDuration?: number;
  onAudioSaved: (audioUrl: string, duration: number, waveform: number[]) => void;
  onAudioCleared?: () => void;
}

interface PendingUpload {
  fileName: string;
  objectUrl: string;
  duration: number;
  blob: Blob;
}

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const MAX_AUDIO_SECONDS = 180;
const AUDIO_ACCEPT = 'audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.webm,.mp4';
const AUDIO_EXTENSIONS = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'webm', 'mp4', 'amr'];

function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : '';
}

function isSupportedAudioFile(file: File): boolean {
  if (file.type.startsWith('audio/')) return true;
  return AUDIO_EXTENSIONS.includes(fileExtension(file.name));
}

function probeAudioDuration(url: string): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    const audio = document.createElement('audio');
    let settled = false;
    const cleanup = () => {
      audio.onloadedmetadata = null;
      audio.onerror = null;
      window.clearTimeout(timer);
      audio.removeAttribute('src');
      audio.load();
    };
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      fn();
    };
    const timer = window.setTimeout(() => {
      finish(() => reject(new Error('audio metadata timeout')));
    }, 10000);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      if (Number.isFinite(duration) && duration > 0) {
        finish(() => resolve(duration));
      } else {
        finish(() => reject(new Error('invalid audio duration')));
      }
    };
    audio.onerror = () => finish(() => reject(new Error('audio load error')));
    audio.src = url;
  });
}

function generateWaveform(): number[] {
  return Array.from({ length: 16 }, () => Math.floor(Math.random() * 60) + 30);
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  initialAudioUrl,
  initialDuration = 0,
  onAudioSaved,
  onAudioCleared,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSeconds, setPlaybackSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | undefined>(initialAudioUrl);
  const [audioDuration, setAudioDuration] = useState<number>(initialDuration);
  const [hasMicPermission, setHasMicPermission] = useState<boolean | null>(null);
  const [playbackSrc, setPlaybackSrc] = useState<string | undefined>(undefined);
  const [pendingUpload, setPendingUpload] = useState<PendingUpload | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isPreparingUpload, setIsPreparingUpload] = useState(false);
  const [isSavingUpload, setIsSavingUpload] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const isUsingAmbientSynthRef = useRef<boolean>(false);
  const playbackTimerRef = useRef<number | null>(null);
  const recordSecondsRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadRef = useRef<PendingUpload | null>(null);
  const audioUrlRef = useRef<string | undefined>(initialAudioUrl);
  audioUrlRef.current = audioUrl;

  // Web Audio Visualizer Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);

  useEffect(() => {
    pendingUploadRef.current = pendingUpload;
  }, [pendingUpload]);

  // Resolve IndexedDB audio tokens into playable object URLs
  useEffect(() => {
    let cancelled = false;

    if (audioElementRef.current) audioElementRef.current.pause();
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    setIsPlaying(false);
    setPlaybackSeconds(0);

    if (!audioUrl) {
      setPlaybackSrc(undefined);
      return () => {
        cancelled = true;
      };
    }

    resolveAudioUrl(audioUrl)
      .then((resolved) => {
        if (!cancelled) setPlaybackSrc(resolved);
      })
      .catch(() => {
        if (!cancelled) setPlaybackSrc(undefined);
      });

    return () => {
      cancelled = true;
    };
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
      if (audioElementRef.current) audioElementRef.current.pause();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        try { audioContextRef.current.close(); } catch {}
      }
      if (pendingUploadRef.current) URL.revokeObjectURL(pendingUploadRef.current.objectUrl);
      ambientPlayer.stop();
    };
  }, []);

  // Format seconds to mm:ss
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const persistAudioBlob = async (blob: Blob): Promise<string> => {
    try {
      return await saveAudioBlob(blob);
    } catch (err) {
      // IndexedDB 不可用时退回内嵌 data URL，至少不丢音频
      console.warn('IndexedDB audio save failed, falling back to inline data URL', err);
      return blobToBase64(blob);
    }
  };

  // Start real-time organic dynamic waveform renderer on canvas
  const startCanvasVisualizer = (stream?: MediaStream) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (stream) {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyserRef.current = analyser;

        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        dataArrayRef.current = dataArray;
      } catch (e) {
        console.warn('AudioContext visualizer fallback to synth waves', e);
      }
    }

    let phase = 0;

    const render = () => {
      animFrameRef.current = requestAnimationFrame(render);
      phase += 0.04;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      // Background subtle gradient
      ctx.fillStyle = '#101012';
      ctx.fillRect(0, 0, width, height);

      // Center baseline
      ctx.strokeStyle = '#22211e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      let freqIntensity = 0.5;
      if (analyserRef.current && dataArrayRef.current) {
        analyserRef.current.getByteFrequencyData(dataArrayRef.current as any);
        let sum = 0;
        for (let i = 0; i < dataArrayRef.current.length; i++) {
          sum += dataArrayRef.current[i];
        }
        freqIntensity = (sum / dataArrayRef.current.length) / 128;
      }

      // Draw Multi-Layer Organic Wave Lines (心潮流体曲线)
      const layers = [
        {
          color: 'rgba(230, 195, 130, 0.85)',
          glow: 'rgba(230, 195, 130, 0.4)',
          width: 2.5,
          freq: 0.02,
          speed: 1.0,
          amp: Math.max(12, freqIntensity * 38),
        },
        {
          color: 'rgba(244, 114, 182, 0.5)',
          glow: 'rgba(244, 114, 182, 0.2)',
          width: 1.8,
          freq: 0.028,
          speed: -0.8,
          amp: Math.max(8, freqIntensity * 28),
        },
        {
          color: 'rgba(56, 189, 248, 0.35)',
          glow: 'rgba(56, 189, 248, 0.1)',
          width: 1.2,
          freq: 0.015,
          speed: 0.6,
          amp: Math.max(6, freqIntensity * 20),
        },
      ];

      layers.forEach((layer) => {
        ctx.save();
        ctx.beginPath();
        ctx.lineWidth = layer.width;
        ctx.strokeStyle = layer.color;
        ctx.shadowColor = layer.glow;
        ctx.shadowBlur = 10;

        for (let x = 0; x <= width; x += 4) {
          // Organic modulated wave formula
          const normalY = height / 2;
          const envelope = Math.sin((x / width) * Math.PI); // taper ends
          const wave =
            Math.sin(x * layer.freq + phase * layer.speed) *
            Math.cos(x * layer.freq * 0.5 + phase * 0.5);
          const y = normalY + wave * layer.amp * envelope;

          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
        ctx.restore();
      });
    };

    render();
  };

  const startRecording = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setHasMicPermission(true);
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = async () => {
          const mime = mediaRecorder.mimeType || 'audio/webm';
          const audioBlob = new Blob(audioChunksRef.current, { type: mime });
          const duration = Math.max(1, Math.round(recordSecondsRef.current));
          const generatedWaveform = generateWaveform();
          const previousUrl = audioUrlRef.current;
          const persistedUrl = await persistAudioBlob(audioBlob);
          setAudioUrl(persistedUrl);
          setAudioDuration(duration);
          onAudioSaved(persistedUrl, duration, generatedWaveform);
          stream.getTracks().forEach((track) => track.stop());
          void deleteAudioByUrl(previousUrl);
        };

        mediaRecorder.start();
        setIsRecording(true);
        recordSecondsRef.current = 0;
        setRecordingSeconds(0);
        startCanvasVisualizer(stream);

        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = window.setInterval(() => {
          recordSecondsRef.current += 1;
          setRecordingSeconds(recordSecondsRef.current);
        }, 1000);
      } else {
        throw new Error('getUserMedia not supported');
      }
    } catch (err) {
      console.warn('Microphone access unavailable or denied, falling back to simulated voice recording mode', err);
      setHasMicPermission(false);
      setIsRecording(true);
      recordSecondsRef.current = 0;
      setRecordingSeconds(0);
      startCanvasVisualizer();

      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = window.setInterval(() => {
        recordSecondsRef.current += 1;
        setRecordingSeconds(recordSecondsRef.current);
      }, 1000);
    }
  };

  const stopRecording = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      const duration = Math.max(recordSecondsRef.current, 6);
      setAudioDuration(duration);
      const simulatedWaveform = Array.from({ length: 16 }, () => Math.floor(Math.random() * 60) + 35);
      const simulatedAudio = 'synth-voice://ambient-warmth';
      setAudioUrl(simulatedAudio);
      onAudioSaved(simulatedAudio, duration, simulatedWaveform);
    }

    setIsRecording(false);
  };

  const togglePlayback = () => {
    if (!playbackSrc) return;

    if (isPlaying) {
      if (isUsingAmbientSynthRef.current) {
        ambientPlayer.stop();
      } else if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
      if (playbackTimerRef.current) {
        clearInterval(playbackTimerRef.current);
        playbackTimerRef.current = null;
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      setIsPlaying(false);
      return;
    }

    startCanvasVisualizer();

    if (playbackSrc.startsWith('synth-voice://') || playbackSrc.startsWith('mock://')) {
      isUsingAmbientSynthRef.current = true;
      setIsPlaying(true);
      const stopAmbient = ambientPlayer.playAmbient('warmth', audioDuration || 15);

      let cur = 0;
      if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = window.setInterval(() => {
        cur += 1;
        setPlaybackSeconds(cur);
        if (cur >= (audioDuration || 15)) {
          if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
          playbackTimerRef.current = null;
          setIsPlaying(false);
          setPlaybackSeconds(0);
          stopAmbient();
          if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        }
      }, 1000);
    } else {
      isUsingAmbientSynthRef.current = false;
      if (!audioElementRef.current) {
        audioElementRef.current = new Audio(playbackSrc);
      } else {
        audioElementRef.current.src = playbackSrc;
      }

      audioElementRef.current.ontimeupdate = () => {
        if (audioElementRef.current) {
          setPlaybackSeconds(Math.floor(audioElementRef.current.currentTime));
        }
      };

      audioElementRef.current.onended = () => {
        setIsPlaying(false);
        setPlaybackSeconds(0);
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      };

      audioElementRef.current.play().catch((e) => console.error(e));
      setIsPlaying(true);
    }
  };

  const resetRecording = () => {
    if (audioElementRef.current) audioElementRef.current.pause();
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    ambientPlayer.stop();
    setIsPlaying(false);
    setAudioUrl(undefined);
    setAudioDuration(0);
    setPlaybackSeconds(0);
    onAudioCleared?.();
    if (onAudioCleared) void deleteAudioByUrl(audioUrl);
  };

  const clearPendingUpload = () => {
    setPendingUpload((prev) => {
      if (prev) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
    setUploadError(null);
  };

  const handleAudioFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);

    if (!isSupportedAudioFile(file)) {
      setUploadError('仅支持 MP3 / M4A / AAC / WAV / OGG / WebM 音频文件');
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      const mb = (file.size / 1024 / 1024).toFixed(1);
      setUploadError(`音频不能超过 20MB（当前 ${mb}MB），请先压缩或截取片段`);
      return;
    }

    if (pendingUpload) {
      URL.revokeObjectURL(pendingUpload.objectUrl);
      setPendingUpload(null);
    }

    const objectUrl = URL.createObjectURL(file);
    setIsPreparingUpload(true);
    try {
      const duration = await probeAudioDuration(objectUrl);
      if (duration > MAX_AUDIO_SECONDS) {
        URL.revokeObjectURL(objectUrl);
        setUploadError('音频时长请控制在 3 分钟以内');
        return;
      }
      setPendingUpload({
        fileName: file.name,
        objectUrl,
        duration: Math.max(1, Math.round(duration)),
        blob: file,
      });
    } catch {
      URL.revokeObjectURL(objectUrl);
      setUploadError('无法读取该音频，请换一个 MP3 / M4A / WAV 文件');
    } finally {
      setIsPreparingUpload(false);
    }
  };

  const handleConfirmUpload = async () => {
    if (!pendingUpload || isSavingUpload) return;
    setIsSavingUpload(true);
    setUploadError(null);
    try {
      const waveform = generateWaveform();
      const persistedUrl = await persistAudioBlob(pendingUpload.blob);
      const previousUrl = audioUrlRef.current;
      setAudioUrl(persistedUrl);
      setAudioDuration(pendingUpload.duration);
      onAudioSaved(persistedUrl, pendingUpload.duration, waveform);
      URL.revokeObjectURL(pendingUpload.objectUrl);
      setPendingUpload(null);
      void deleteAudioByUrl(previousUrl);
    } catch {
      setUploadError('音频保存失败，请重试');
    } finally {
      setIsSavingUpload(false);
    }
  };

  const handleDownloadAudio = async () => {
    const resolved = playbackSrc || (await resolveAudioUrl(audioUrl));
    if (!resolved || resolved.startsWith('synth-voice://') || resolved.startsWith('mock://')) return;
    const a = document.createElement('a');
    a.href = resolved;
    a.download = `具身回响_心潮原声_${Date.now()}.webm`;
    a.click();
  };

  return (
    <div className="bg-[#1f1e1b]/80 border border-[#38332b] rounded-xl p-4 text-[#e0dad0]">
      <div className="flex items-center justify-between mb-2.5 text-xs">
        <span className="font-serif-sc text-[#c2b8a3] flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-[#e6c382]" />
          <span>心潮声纹 · 真实声调的动态波动线条</span>
        </span>
        <span className="font-mono-data text-[11px] text-[#8e8574]">
          {isRecording
            ? formatTime(recordingSeconds)
            : audioUrl
            ? `${formatTime(playbackSeconds)} / ${formatTime(audioDuration)}`
            : '等待开启'}
        </span>
      </div>

      {/* Dynamic Fluid Heart-Tide Waveform Canvas */}
      <div className="relative w-full h-16 bg-[#101012] rounded-lg overflow-hidden border border-[#2b2925] mb-3 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={480}
          height={64}
          className="w-full h-full block"
        />

        {/* Ambient Overlay label if not recording and not playing */}
        {!isRecording && !isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-[11px] font-serif-sc text-[#6b6456] gap-1.5">
            <Sparkles className="w-3 h-3 text-[#e6c382]/60" />
            <span>{audioUrl ? '点击试听呈现心潮波澜' : '开启麦克风，声线起伏将具象化为动态流体线条'}</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-3">
        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording}
            className="flex-1 py-2 px-3 bg-[#2d2822] hover:bg-[#3d362d] border border-[#52493d] rounded-lg text-xs font-serif-sc text-[#edd8b4] transition-colors flex items-center justify-center gap-2"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <span>{audioUrl ? '重新录制心潮声纹' : '开启麦克风录制这一刻'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="flex-1 py-2 px-3 bg-rose-950/80 hover:bg-rose-900 border border-rose-700/80 rounded-lg text-xs font-serif-sc text-rose-200 transition-colors flex items-center justify-center gap-2 shadow-lg"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>完成录音 · 定格心潮 ({formatTime(recordingSeconds)})</span>
          </button>
        )}

        {audioUrl && !isRecording && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlayback}
              className="py-2 px-3 bg-[#e6c382] hover:bg-[#f2d59d] text-[#141416] rounded-lg text-xs font-serif-sc font-medium transition-colors flex items-center gap-1.5 shadow-sm"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? '暂停' : '试听心潮'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadAudio}
              title="下载原声音频文件"
              className="p-2 text-[#8e8574] hover:text-[#e6c382] hover:bg-[#2a2620] rounded-lg transition-colors flex items-center justify-center"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetRecording}
              title="清除录音"
              className="p-2 text-[#8e8574] hover:text-[#ded8cb] hover:bg-[#2a2620] rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Upload local audio */}
      <div className="mt-3 pt-3 border-t border-[#2f2b25] space-y-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isRecording || isPreparingUpload || isSavingUpload}
          className="w-full py-2 px-3 bg-[#18191d] hover:bg-[#23242a] border border-dashed border-[#5c513f] hover:border-[#e6c382] rounded-lg text-xs font-serif-sc text-[#edd8b4] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{isPreparingUpload ? '正在读取音频...' : pendingUpload ? '重新选择音频文件' : '上传已有音频（家人代录/手机录音）'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept={AUDIO_ACCEPT}
          onChange={handleAudioFileChange}
          className="hidden"
        />
        <p className="text-[11px] font-serif-sc text-[#8e8574] leading-relaxed">
          支持 MP3 / M4A / AAC / WAV / OGG / WebM，单个不超过 20MB、3 分钟；音频仅保存在本机浏览器，不会上传服务器。
        </p>

        {pendingUpload && (
          <div className="p-3 bg-[#141519] border border-[#4a4133] rounded-lg space-y-2">
            <div className="flex items-center justify-between gap-3 text-xs font-serif-sc text-[#ded8cb]">
              <span className="flex items-center gap-1.5 min-w-0">
                <FileAudio className="w-3.5 h-3.5 text-[#e6c382] shrink-0" />
                <span className="truncate">{pendingUpload.fileName}</span>
              </span>
              <span className="font-mono-data text-[11px] text-[#9c9486] shrink-0">
                {formatTime(pendingUpload.duration)}
              </span>
            </div>
            <audio
              controls
              preload="metadata"
              src={pendingUpload.objectUrl}
              className="w-full h-9"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmUpload}
                disabled={isSavingUpload}
                className="flex-1 py-2 px-3 bg-[#e6c382] hover:bg-[#f2d59d] text-[#141416] rounded-lg text-xs font-serif-sc font-semibold transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSavingUpload ? '正在保存...' : '试听无误 · 使用这段乡音'}</span>
              </button>
              <button
                type="button"
                onClick={clearPendingUpload}
                disabled={isSavingUpload}
                className="py-2 px-3 bg-[#24211b] hover:bg-[#302b22] border border-[#544835] text-[#ded8cb] rounded-lg text-xs font-serif-sc transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <X className="w-3.5 h-3.5" />
                <span>取消</span>
              </button>
            </div>
          </div>
        )}

        {uploadError && (
          <p className="text-[11px] font-serif-sc text-rose-300 leading-relaxed">{uploadError}</p>
        )}
      </div>

      {hasMicPermission === false && (
        <p className="mt-2 text-[11px] text-[#a89d89] font-serif-sc">
          注：浏览器未授权麦克风时，系统将自动采用拟真具身环境声波转化为流体线条。
        </p>
      )}
    </div>
  );
};
