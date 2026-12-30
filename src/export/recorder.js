// Export rapide navigateur (secours sans FFmpeg) via canvas.captureStream + MediaRecorder
export class BrowserRecorder {
  constructor(canvas, audioPlayer) {
    this.canvas = canvas;
    this.audioPlayer = audioPlayer;
    this.recorder = null;
    this.chunks = [];
    this.recording = false;
  }

  pickMimeType() {
    const candidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm',
    ];
    for (const m of candidates) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
    }
    return '';
  }

  start({ fps = 60, onDone } = {}) {
    const stream = this.canvas.captureStream(fps);
    try {
      const aStream = this.audioPlayer.synth.connectStreamDestination();
      aStream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    } catch {
      // ignore if audio context locked
    }
    const mimeType = this.pickMimeType();
    this.chunks = [];
    this.recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 12_000_000,
    });
    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };
    this.recorder.onstop = () => {
      this.recording = false;
      const ext = (this.recorder.mimeType || '').includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(this.chunks, { type: this.recorder.mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `smartcampus_g12_noc_16x9.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      if (onDone) onDone({ ext, mimeType: this.recorder.mimeType, sizeMB: (blob.size / 1048576).toFixed(1) });
    };
    this.recorder.start(500);
    this.recording = true;
  }

  stop() {
    if (this.recorder && this.recording) this.recorder.stop();
  }
}
