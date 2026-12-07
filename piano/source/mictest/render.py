"""Render a performance of a piece's steps as a WAV, with a simple piano-like tone."""
import json, sys, numpy as np, wave
SR = 48000
def tone(p, dur, vel, sustain, slope=1.3):
    f0 = 440 * 2 ** ((p - 69) / 12)
    ring = dur + (1.5 if sustain else 0.08)
    n = int((ring + 0.3) * SR); t = np.arange(n) / SR
    tau = 1.8 * (440 / f0) ** 0.45
    y = np.zeros(n)
    for h in range(1, 10):
        f = f0 * h * np.sqrt(1 + 0.0004 * h * h)
        if f > SR / 2 - 500: break
        a = h ** -slope * (0.35 if (h == 1 and f0 < 130) else 1)
        y += a * np.sin(2 * np.pi * f * t + np.random.rand() * 6) * np.exp(-t * h ** 0.6 / tau)
    env = np.minimum(1, t / 0.004)
    off = t > ring; env[off] *= np.exp(-(t[off] - ring) / 0.06)   # dampers
    hammer = np.random.randn(n) * np.exp(-t / 0.01) * 0.05
    return vel * (y * env + hammer)
def render(json_path, out, speed=0.8, start=0, count=40, shift=0, gap=0.35, sustain=False, noise=0.002, lead=2.0, slope=1.3, vel=0.18):
    d = json.load(open(json_path)); steps = d['steps'][start:start + count]
    t0 = steps[0]['t']; total = (steps[-1]['t'] - t0) / speed + 4 + lead + gap * len(steps)
    y = np.zeros(int(total * SR))
    for k, st in enumerate(steps):
        at = lead + (st['t'] - t0) / speed + k * gap        # a little slower than the score: the app waits anyway
        for nn in st['n']:
            x = tone(nn['p'] + shift, max(0.15, nn['d'] / speed * 0.9), vel * (0.7 + 0.6 * np.random.rand()), sustain, slope)
            i = int(at * SR); j = min(len(y), i + len(x)); y[i:j] += x[:j - i]
    y += np.random.randn(len(y)) * noise
    y = np.clip(y / max(1e-9, np.abs(y).max()) * 0.6, -1, 1)
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
    return total
if __name__ == '__main__':
    args = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}
    print(round(render(sys.argv[1], sys.argv[2], **args), 1), 'seconds')
