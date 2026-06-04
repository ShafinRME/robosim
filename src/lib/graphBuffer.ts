// ─── Types ────────────────────────────────────────────────────────────────────

export type MetricType = "torque" | "velocity" | "acceleration";

export interface GraphSample {
  value: number;
  timestamp: number; // ms
}

// ─── Ring Buffer ──────────────────────────────────────────────────────────────

export class RingBuffer {
  private data: Float32Array;
  private timestamps: Float64Array;
  private writeHead: number = 0;
  private count: number = 0;
  readonly capacity: number;

  min: number = 0;
  max: number = 1;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.data = new Float32Array(capacity);
    this.timestamps = new Float64Array(capacity);
  }

  write(value: number, timestamp: number): void {
    this.data[this.writeHead] = value;
    this.timestamps[this.writeHead] = timestamp;
    this.writeHead = (this.writeHead + 1) % this.capacity;
    if (this.count < this.capacity) this.count++;
  }

  // Returns samples in chronological order (oldest first)
  read(): GraphSample[] {
    if (this.count === 0) return [];

    const result: GraphSample[] = [];
    const start = this.count < this.capacity ? 0 : this.writeHead; // oldest entry

    for (let i = 0; i < this.count; i++) {
      const idx = (start + i) % this.capacity;
      result.push({
        value: this.data[idx],
        timestamp: this.timestamps[idx],
      });
    }
    return result;
  }

  // Update min/max for auto-scaling
  updateRange(): void {
    if (this.count === 0) return;
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < this.count; i++) {
      const v = this.data[i];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    // Add 10% padding
    const padding = Math.max(1, (max - min) * 0.1);
    this.min = min - padding;
    this.max = max + padding;
  }

  clear(): void {
    this.writeHead = 0;
    this.count = 0;
    this.min = 0;
    this.max = 1;
  }

  get length(): number {
    return this.count;
  }
}

// ─── Multi-joint Graph Buffer ─────────────────────────────────────────────────

export class GraphBufferSet {
  buffers: Map<string, RingBuffer> = new Map();
  readonly capacity: number;
  readonly jointCount: number;

  constructor(jointCount: number, capacity: number = 200) {
    this.capacity = capacity;
    this.jointCount = jointCount;

    const metrics: MetricType[] = ["torque", "velocity", "acceleration"];
    for (let i = 0; i < jointCount; i++) {
      for (const metric of metrics) {
        const key = `${metric}_${i}`;
        this.buffers.set(key, new RingBuffer(capacity));
      }
    }
  }

  write(
    jointIndex: number,
    metric: MetricType,
    value: number,
    timestamp: number,
  ): void {
    const key = `${metric}_${jointIndex}`;
    this.buffers.get(key)?.write(value, timestamp);
  }

  read(jointIndex: number, metric: MetricType): GraphSample[] {
    const key = `${metric}_${jointIndex}`;
    return this.buffers.get(key)?.read() ?? [];
  }

  // Get global min/max across all joints for a metric (for shared y-axis)
  getRange(metric: MetricType): { min: number; max: number } {
    let min = Infinity;
    let max = -Infinity;

    for (let i = 0; i < this.jointCount; i++) {
      const key = `${metric}_${i}`;
      const buf = this.buffers.get(key);
      if (!buf || buf.length === 0) continue;
      buf.updateRange();
      if (buf.min < min) min = buf.min;
      if (buf.max > max) max = buf.max;
    }

    if (min === Infinity) return { min: 0, max: 1 };
    return { min, max };
  }

  clear(): void {
    this.buffers.forEach((buf) => buf.clear());
  }
}
