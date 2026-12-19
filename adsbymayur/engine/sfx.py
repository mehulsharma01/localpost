"""Soft sound effects for ads-by-Mayur reels.

Makes the three house sounds and mixes them into a finished reel without
touching the picture or the voice.

  python3 sfx.py make                     # writes pop.wav, soft_hit.wav, soft_chime.wav
  python3 sfx.py mix in.mp4 out.mp4 CUTS.json

CUTS.json: {"pops": [cut times in s], "hit": time or null, "chime": time or null}
Use the cut times where the next frame starts. The pop lands 0.11 s before
the cut, so it sits in the short silence before the next word and never
covers the voice. Needs numpy + scipy and ffmpeg.
"""
import json, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100


def _save(path, x):
    x = np.clip(x, -1, 1)
    w = wave.open(path, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()


def _read(path):
    w = wave.open(path)
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32767


def _lp(x, f):
    return sosfilt(butter(4, f, fs=SR, output='sos'), x)


def make(d='.'):
    # Soft pop: short sine with a falling pitch, no hiss.
    t = np.arange(int(0.12 * SR)) / SR
    f = 520 * np.exp(-t * 14) + 260
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(t / 0.003, 1) * np.exp(-t * 38)
    _save(f'{d}/pop.wav', _lp(x, 2500) / np.abs(x).max())
    # Soft low hit: for the #1 reveal.
    t = np.arange(int(0.6 * SR)) / SR
    f = 70 + 50 * np.exp(-t * 25)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(t / 0.006, 1) * np.exp(-t * 7)
    _save(f'{d}/soft_hit.wav', _lp(x, 600) / np.abs(x).max())
    # Warm two-note chime: just before the comment screen.
    def note(fr, dur=0.7):
        t = np.arange(int(dur * SR)) / SR
        return (np.sin(2 * np.pi * fr * t) + 0.25 * np.sin(2 * np.pi * fr * 4 * t) * np.exp(-t * 30)) \
            * np.minimum(t / 0.004, 1) * np.exp(-t * 7)
    a, b = note(784), note(1046.5)
    x = np.zeros(int(0.12 * SR) + len(b)); x[:len(a)] += a; x[int(0.12 * SR):] += b
    _save(f'{d}/soft_chime.wav', _lp(x, 3000) / np.abs(x).max())


def mix(src, out, cuts, d='.'):
    pop, hit, chime = _read(f'{d}/pop.wav'), _read(f'{d}/soft_hit.wav'), _read(f'{d}/soft_chime.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vn', '-ac', '1', '-ar', str(SR), '/tmp/_a.wav'], check=True)
    a = _read('/tmp/_a.wav'); n = len(a); a = np.concatenate([a, np.zeros(SR)])
    ev = [(c - 0.11, pop, 0.2) for c in cuts.get('pops', [])]
    if cuts.get('hit') is not None: ev.append((cuts['hit'] - 0.16, hit, 0.38))
    if cuts.get('chime') is not None: ev.append((cuts['chime'] - 0.34, chime, 0.12))
    for t, s, g in ev:
        i = max(0, int(t * SR)); a[i:i + len(s)] += s[:len(a) - i] * g
    _save('/tmp/_m.wav', a[:n])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-i', '/tmp/_m.wav', '-map', '0:v', '-map', '1:a',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], check=True)


if __name__ == '__main__':
    if sys.argv[1] == 'make':
        make()
    elif sys.argv[1] == 'mix':
        mix(sys.argv[2], sys.argv[3], json.load(open(sys.argv[4])))
