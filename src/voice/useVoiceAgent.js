import { useCallback, useEffect, useRef, useState } from "react";
import { TOKEN_URL } from "../lib/assembly.js";
import { SAMPLE_RATE, VOICE_WS_URL, buildSession } from "./callConfig.js";

// Conecta el micrófono del navegador con la Voice Agent API de AssemblyAI.
// Protocolo: session.update → session.ready → input.audio (PCM16 base64) ⇄ reply.audio, transcript.*, tool.call.

// Colchón (s) antes de reproducir cuando la cola está vacía: absorbe la variación de la red.
const COLCHON = 0.15;
// Tono de llamada: timbre de 425 Hz que suena al menos dos veces antes de que conteste el agente.
const TONO = { hz: 425, suena: 0.9, pausa: 1.3 };
const TIMBRE_MINIMO = (TONO.suena * 2 + TONO.pausa) * 1000;
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

function sonarTimbre() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.frequency.value = TONO.hz; g.gain.value = 0;
    osc.connect(g); g.connect(ctx.destination);
    const ciclo = TONO.suena + TONO.pausa;
    for (let i = 0; i < 30; i++) { // hasta ~1 min; se corta al conectar
      const t = ctx.currentTime + 0.05 + i * ciclo;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.03);
      g.gain.setValueAtTime(0.12, t + TONO.suena - 0.03);
      g.gain.linearRampToValueAtTime(0, t + TONO.suena);
    }
    osc.start();
    ctx.resume().catch(() => {});
    return () => { try { osc.stop(); } catch { /* noop */ } ctx.close().catch(() => {}); };
  } catch { return () => {}; }
}

function bytesToBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
function base64ToFloat32(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const pcm = new Int16Array(bytes.buffer, 0, Math.floor(bytes.length / 2));
  const out = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) out[i] = pcm[i] / 32768;
  return out;
}

/**
 * @param {{ onToolCall: (name: string, args: object) => object | Promise<object> }} options
 * onToolCall devuelve el resultado de la herramienta; se envía al agente como JSON.
 */
export function useVoiceAgent({ onToolCall, onEvent }) {
  const [status, setStatus] = useState("idle"); // idle | connecting | live | error
  const [error, setError] = useState(null);
  const [messages, setMessages] = useState([]); // { who: "a" | "c" | "s", text }
  const [partial, setPartial] = useState("");
  const [agentSpeaking, setAgentSpeaking] = useState(false);
  const [userSpeaking, setUserSpeaking] = useState(false); // según la detección de voz del servicio
  const [muted, setMutedState] = useState(false);
  const [detail, setDetail] = useState(null); // detalle técnico del último error (no se muestra al público)

  const r = useRef({ ws: null, ctx: null, stream: null, worklet: null, ready: false, nextTime: 0, sources: new Set(), pendingResults: [] });
  const toolRef = useRef(onToolCall);
  toolRef.current = onToolCall;
  const eventRef = useRef(onEvent);
  eventRef.current = onEvent;
  const emit = useCallback((type, data) => { try { eventRef.current?.(type, data); } catch { /* el registro nunca debe cortar la llamada */ } }, []);

  const push = useCallback((who, text) => setMessages((m) => [...m, { who, text }]), []);

  const stopPlayback = useCallback(() => {
    const s = r.current;
    s.sources.forEach((src) => { try { src.stop(); } catch { /* ya terminó */ } });
    s.sources.clear();
    s.nextTime = 0;
    setAgentSpeaking(false);
  }, []);

  const cleanup = useCallback(() => {
    const s = r.current;
    s.ready = false;
    s.timbre?.(); s.timbre = null;
    if (s.worklet) s.worklet.port.onmessage = null;
    s.stream?.getTracks().forEach((t) => t.stop());
    s.sources.forEach((src) => { try { src.stop(); } catch { /* noop */ } });
    s.sources.clear();
    s.ctx?.close().catch(() => {});
    if (s.playCtx !== s.ctx) s.playCtx?.close().catch(() => {});
    if (s.ws && s.ws.readyState <= WebSocket.OPEN) s.ws.close();
    Object.assign(s, { ws: null, ctx: null, stream: null, worklet: null, pendingResults: [] });
    Object.assign(s, { mic: null, out: null, outMeter: null, playCtx: null, nextTime: 0 });
    setPartial("");
    setAgentSpeaking(false);
    setUserSpeaking(false);
    setMutedState(false);
  }, []);

  const fail = useCallback((message, tech) => { setError(message); setDetail(tech || message); setStatus("error"); emit("error", { text: message }); cleanup(); }, [cleanup, emit]);

  const play = useCallback((b64) => {
    const s = r.current;
    const ctx = s.playCtx;
    if (!ctx) return;
    const floats = base64ToFloat32(b64);
    if (!floats.length) return;
    const buf = ctx.createBuffer(1, floats.length, SAMPLE_RATE);
    buf.getChannelData(0).set(floats);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(s.out || ctx.destination);
    // Si la cola se vació (inicio de frase o red lenta), se deja un colchón antes de sonar:
    // así los fragmentos siguientes llegan a tiempo y la voz no se entrecorta.
    if (s.nextTime < ctx.currentTime + 0.02) s.nextTime = ctx.currentTime + COLCHON;
    src.start(s.nextTime);
    s.nextTime += buf.duration;
    s.sources.add(src);
    src.onended = () => { s.sources.delete(src); if (!s.sources.size) setAgentSpeaking(false); };
    setAgentSpeaking(true);
  }, []);

  const handle = useCallback(async (msg) => {
    const s = r.current;
    switch (msg.type) {
      case "session.ready": s.timbre?.(); s.timbre = null; s.ready = true; setStatus("live"); emit("connected"); break;
      case "input.speech.started": if (s.sources.size) emit("interrupted"); stopPlayback(); setUserSpeaking(true); break; // el cliente interrumpe
      case "input.speech.stopped": setUserSpeaking(false); break;
      case "transcript.user.delta": setPartial((p) => (typeof msg.text === "string" ? msg.text : p + (msg.delta || ""))); break; // `text` trae lo dicho hasta ahora
      case "transcript.user": setPartial(""); setUserSpeaking(false); if (msg.text) { push("c", msg.text); emit("user", { text: msg.text }); } break;
      case "reply.audio": play(msg.data); break;
      case "transcript.agent": if (msg.text) { push("a", msg.text); emit("agent", { text: msg.text }); } break;
      case "tool.call": {
        let result, isError = false;
        try { result = await toolRef.current(msg.name, msg.arguments || {}); }
        catch (e) { result = { error: e.message }; isError = true; }
        s.pendingResults.push({ type: "tool.result", call_id: msg.call_id, result: JSON.stringify(result), is_error: isError });
        break;
      }
      case "reply.done": {
        if (msg.status === "interrupted") stopPlayback();
        // Los resultados de herramientas se envían al cerrar la respuesta que las pidió.
        const out = s.pendingResults.splice(0);
        out.forEach((m) => s.ws?.readyState === WebSocket.OPEN && s.ws.send(JSON.stringify(m)));
        break;
      }
      case "session.error":
      case "error": fail("El servicio de voz informó un problema y la llamada se detuvo.", `${msg.message || "Error de sesión"}${msg.error_code ? ` (${msg.error_code})` : ""}`); break;
      case "session.ended": setStatus("idle"); emit("ended"); cleanup(); break;
      default: break;
    }
  }, [cleanup, emit, fail, play, push, stopPlayback]);

  const start = useCallback(async () => {
    if (status === "connecting" || status === "live") return;
    setError(null); setDetail(null); setMessages([]); setPartial(""); setStatus("connecting");
    const s = r.current;
    s.timbre?.(); s.timbre = sonarTimbre(); // dentro del clic, para que el navegador deje sonar
    const marcado = Date.now();
    try {
      let tr, body;
      try { tr = await fetch(TOKEN_URL); body = await tr.json().catch(() => ({})); }
      catch { throw Object.assign(new Error("No hay conexión con el servicio de la demostración. Revise la conexión a internet."), { tech: "fetch al servicio de tokens falló (red o CORS)" }); }
      if (!tr.ok || !body.token) throw Object.assign(new Error("El servicio de voz no está disponible en este momento."), { tech: body.error || `El servidor no entregó el token (${tr.status}).` });

      s.ctx = new AudioContext(); // frecuencia del dispositivo; el worklet baja a 24 kHz
      await s.ctx.resume();
      await s.ctx.audioWorklet.addModule(`${import.meta.env.BASE_URL}pcm-capture.js`);
      try {
        s.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false } });
      } catch {
        throw new Error("No hay acceso al micrófono. Permítalo en el navegador y vuelva a intentar.");
      }
      const source = s.ctx.createMediaStreamSource(s.stream);
      s.worklet = new AudioWorkletNode(s.ctx, "pcm-capture", { processorOptions: { inputRate: s.ctx.sampleRate, targetRate: SAMPLE_RATE } });
      s.worklet.port.onmessage = (e) => {
        if (!s.ready || s.ws?.readyState !== WebSocket.OPEN) return;
        s.ws.send(JSON.stringify({ type: "input.audio", audio: bytesToBase64(new Uint8Array(e.data)) }));
      };
      source.connect(s.worklet); // solo captura: el micrófono no va a los parlantes
      // Medidores de nivel reales (entrada y salida) para la onda de la interfaz: no alteran el audio.
      s.mic = s.ctx.createAnalyser(); s.mic.fftSize = 512; source.connect(s.mic);
      // La voz se reproduce en un contexto propio a 24 kHz, la misma frecuencia que envía el servicio.
      // Así el navegador no remuestrea cada fragmento por separado, que es lo que la hacía sonar metálica.
      try { s.playCtx = new AudioContext({ sampleRate: SAMPLE_RATE, latencyHint: "interactive" }); await s.playCtx.resume(); }
      catch { s.playCtx = s.ctx; }
      s.out = s.playCtx.createGain(); s.outMeter = s.playCtx.createAnalyser(); s.outMeter.fftSize = 512;
      s.out.connect(s.playCtx.destination); s.out.connect(s.outMeter);

      // El agente contesta después de que el timbre sonó dos veces.
      await espera(Math.max(0, TIMBRE_MINIMO - (Date.now() - marcado)));
      if (!s.timbre) { cleanup(); return; } // colgaron mientras sonaba

      const url = new URL(VOICE_WS_URL);
      url.searchParams.set("token", body.token);
      const ws = new WebSocket(url);
      s.ws = ws;
      ws.addEventListener("open", () => ws.send(JSON.stringify({ type: "session.update", session: buildSession() })));
      ws.addEventListener("message", (ev) => { try { handle(JSON.parse(ev.data)); } catch { /* frame no JSON */ } });
      ws.addEventListener("error", () => fail("No se pudo abrir la conexión de voz.", "WebSocket de la Voice Agent API: error de conexión"));
      ws.addEventListener("close", (ev) => {
        if (r.current.ws !== ws) return;
        if (ev.code !== 1000 && ev.code !== 1005) { setError((prev) => prev || "La llamada se cortó antes de terminar."); setDetail((prev) => prev || `WebSocket cerrado (${ev.code}${ev.reason ? `: ${ev.reason}` : ""})`); emit("error", { text: "La llamada se cortó" }); } else emit("ended");
        setStatus((st) => (st === "error" ? st : ev.code === 1000 || ev.code === 1005 ? "idle" : "error"));
        cleanup();
      });
    } catch (e) {
      fail(e.message, e.tech);
    }
  }, [cleanup, emit, fail, handle, status]);

  const stop = useCallback(() => {
    const s = r.current;
    if (s.ws?.readyState === WebSocket.OPEN) {
      s.ready = false;
      s.ws.send(JSON.stringify({ type: "session.end" })); // el servidor responde session.ended y cierra
      setTimeout(() => { if (r.current.ws === s.ws) { setStatus("idle"); cleanup(); } }, 1500);
    } else { setStatus("idle"); cleanup(); }
  }, [cleanup]);

  // Cierra la sesión al salir de la vista o de la pestaña, para no pagar la ventana de reconexión.
  useEffect(() => {
    const end = () => { const ws = r.current.ws; if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "session.end" })); };
    window.addEventListener("pagehide", end);
    return () => { window.removeEventListener("pagehide", end); end(); cleanup(); };
  }, [cleanup]);

  /** Silencia el micrófono: se siguen enviando tramas, pero en silencio, para no cortar la sesión. */
  const setMuted = useCallback((on) => {
    r.current.stream?.getAudioTracks().forEach((t) => { t.enabled = !on; });
    setMutedState(Boolean(on));
  }, []);

  /** Nivel real de audio (0 a 1) del micrófono y de la voz del agente, leído en el momento. */
  const levels = useCallback(() => {
    const s = r.current;
    const rms = (an) => {
      if (!an) return 0;
      const buf = new Float32Array(an.fftSize);
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      return Math.min(1, Math.sqrt(sum / buf.length) * 4);
    };
    return { mic: rms(s.mic), out: rms(s.outMeter) };
  }, []);

  return { status, error, detail, messages, partial, agentSpeaking, userSpeaking, muted, setMuted, levels, start, stop, note: (text) => push("s", text) };
}
