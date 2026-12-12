type Status = "idle" | "loading" | "playing" | "paused" | "ended" | "error";

export interface AuditionState {
  status: Status;
  trackId: string | null;
  elapsed: number;
  duration: number;
}

export const idleAudition: AuditionState = {
  status: "idle", trackId: null, elapsed: 0, duration: 0,
};

export class AuditionController {
  private state = { ...idleAudition };
  private generation = 0;
  private disposed = false;

  constructor(
    private readonly audio: HTMLAudioElement,
    private readonly onChange: (state: AuditionState) => void,
  ) {
    audio.addEventListener("timeupdate", this.updateTime);
    audio.addEventListener("durationchange", this.updateTime);
    audio.addEventListener("ended", this.onEnded);
    audio.addEventListener("error", this.onError);
  }

  private emit(patch: Partial<AuditionState>) {
    if (this.disposed) return;
    this.state = { ...this.state, ...patch };
    this.onChange(this.state);
  }

  private updateTime = () => {
    if (!this.state.trackId) return;
    this.emit({
      elapsed: this.audio.currentTime,
      duration: Number.isFinite(this.audio.duration) ? this.audio.duration : 0,
    });
  };

  private onEnded = () => {
    if (this.state.trackId && this.audio.ended) this.emit({ status: "ended" });
  };

  private onError = () => {
    if (this.state.trackId && this.audio.error) this.emit({ status: "error" });
  };

  async toggle(trackId: string, source: string) {
    if (this.disposed) return;
    const token = ++this.generation;
    if (this.state.trackId === trackId &&
        (this.state.status === "playing" || this.state.status === "loading")) {
      this.audio.pause();
      this.emit({ status: "paused" });
      return;
    }
    if (this.state.trackId !== trackId || this.state.status === "error") {
      this.audio.pause();
      this.audio.src = source;
      this.emit({ ...idleAudition, trackId, status: "loading" });
    } else {
      if (this.audio.ended) this.audio.currentTime = 0;
      this.emit({ status: "loading" });
    }
    try {
      await this.audio.play();
      if (token === this.generation) this.emit({ status: "playing" });
    } catch {
      if (token === this.generation) this.emit({ status: "error" });
    }
  }

  seek(seconds: number) {
    const duration = this.audio.duration;
    if (this.disposed || !this.state.trackId || !Number.isFinite(seconds) ||
        !Number.isFinite(duration)) return;
    this.audio.currentTime = Math.max(0, Math.min(seconds, duration));
    this.updateTime();
  }

  stop() {
    this.generation++;
    this.audio.pause();
    this.audio.removeAttribute("src");
    this.audio.load();
    this.emit(idleAudition);
  }

  destroy() {
    this.disposed = true;
    this.audio.removeEventListener("timeupdate", this.updateTime);
    this.audio.removeEventListener("durationchange", this.updateTime);
    this.audio.removeEventListener("ended", this.onEnded);
    this.audio.removeEventListener("error", this.onError);
    this.stop();
  }
}
