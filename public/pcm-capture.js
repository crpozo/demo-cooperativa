// AudioWorklet: baja el micrófono a 24 kHz PCM16 mono y lo entrega en bloques de ~50 ms.
// Cada muestra de salida es el promedio de las de entrada que cubre: así no se pierde ni se
// distorsiona la voz al reducir la frecuencia (48 kHz o 44,1 kHz → 24 kHz).
class PCMCapture extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super();
    this.step = Math.max(1, processorOptions.inputRate / processorOptions.targetRate);
    this.chunk = Math.round(processorOptions.targetRate * 0.05);
    this.buf = new Int16Array(this.chunk);
    this.len = 0;
    this.frac = 0;
    this.acc = 0;
    this.n = 0;
  }
  process(inputs) {
    const ch = inputs[0]?.[0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      this.acc += ch[i];
      this.n++;
      this.frac += 1;
      if (this.frac < this.step) continue;
      this.frac -= this.step;
      const s = this.acc / this.n;
      this.acc = 0;
      this.n = 0;
      this.buf[this.len++] = Math.max(-32768, Math.min(32767, Math.round(s * 32767)));
      if (this.len === this.chunk) {
        const out = this.buf.slice(0);
        this.port.postMessage(out.buffer, [out.buffer]);
        this.len = 0;
      }
    }
    return true;
  }
}
registerProcessor("pcm-capture", PCMCapture);
