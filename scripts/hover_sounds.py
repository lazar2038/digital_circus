"""Generate short material sounds for the object-selection mode."""
from pathlib import Path
import subprocess
import tempfile

import numpy as np
import soundfile as sf

RATE = 24000
T = np.arange(int(RATE * .64)) / RATE
OUT = Path("public/assets/hover")
RNG = np.random.default_rng(23194)

def band(low, high):
    f = np.fft.rfftfreq(T.size, 1 / RATE)
    scale = (f / np.maximum(low, 1)) ** 3
    gain = scale / np.sqrt(1 + scale**2) / np.sqrt(1 + (f / high) ** 8)
    samples = np.fft.irfft(np.fft.rfft(RNG.normal(size=T.size)) * gain)
    return samples / np.std(samples)

def envelope(start, attack, fall):
    dt = T - start
    return np.where(dt >= 0, (1 - np.exp(-np.maximum(dt, 0) / attack)) *
                    np.exp(-np.maximum(dt, 0) / fall), 0)

def noise(start, low, high, level, fall=.08, attack=.007):
    return band(low, high) * envelope(start, attack, fall) * level

def tone(start, hz, end, size, fall=.08, attack=.003):
    t = np.maximum(T - start, 0)
    freq = end + (hz - end) * np.exp(-t / .09)
    phase = np.cumsum(freq) * 2 * np.pi / RATE
    source = np.sin(phase) + .19 * np.sin(phase * 2.04) + .06 * np.sin(phase * 3.02)
    return source * envelope(start, attack, fall) * size

def flakes(times, angle, decay=.023):
    return sum(noise(time, 750 + n * 175, 2500 + n * 220, angle * (-.08*n + 1), decay, .0018)
               for n, time in enumerate(times))

def make():
    cotton = sum(noise(hit, 290+120*n, 1850+425*n, level, .08, .016)
                 for n, (hit, level) in enumerate([(0.039,.26),(.121,.30),(.232,.17),(.329,.15)]))
    cotton += noise(.094, 110, 550, .22, .15, .031) + flakes([.067,.155,.273],.078)
    squish = noise(.035, 105, 700, .22,.12,.012) + tone(.04,245,99,.44,.093,.013)
    squish += tone(.165,185,380,.29,.085,.029) + noise(.21,690,1600,.12,.095,.014)
    rubber = tone(.035,365,155,.35,.12,.013) + tone(.078,780,310,.17,.080,.02)
    rubber += tone(.218,180,470,.19,.091,.018) + noise(.02,420,1280,.10,.12)
    fabric = noise(.05, 220, 1730, .29,.12,.022) + noise(.155,380,2200,.17,.09,.014)
    fabric += flakes([.112,.193,.246],.07) + noise(.234,110,530,.14,.105,.026)
    paper = flakes([.037,.092,.113,.187,.263,.304],.26,.036)
    paper += noise(.051, 850, 3650, .32,.13,.011) + noise(.249,930,3700,.22,.085,.012)
    metal = sum(tone(.035, f, f, a, d) for f,a,d in [(410,.36,.15),(915,.25,.13),(1381,.16,.11),(2280,.08,.08)])
    metal += noise(.028,820,4300,.15,.038,.002) + tone(.13,360,314,.18,.07)
    glass = tone(.035, 1092, 1088,.37,.13) + tone(.035,1885,1885,.19,.12)
    glass += tone(.035, 2891,2891,.067,.073) + tone(.128,1480,1475,.13,.103)
    syrup = tone(.055, 510, 255,.47,.105,.005) + tone(.181,366,235,.26,.08,.004)
    syrup += tone(.073,1030,470,.09,.052) + noise(.04,160,1170,.14,.102,.012)
    wood = tone(.044,149,119,.37,.08,.004) + tone(.048,450,366,.16,.055)
    wood += noise(.043,193,1950,.32,.058,.004) + noise(.155,215,1430,.19,.08,.005)
    waffle = wood*.59 + flakes([.052,.077,.109,.180,.239,.264],.26,.032)
    engine = tone(.033,103,153,.33,.155,.017) + tone(.036,49,66,.26,.16,.018)
    engine += tone(.13,139,80,.17,.17,.03) + noise(.044,103,1150,.23,.175,.018)
    crystal = tone(.032,655,654,.38,.16) + tone(.032,1319,1317,.15,.11)
    crystal += tone(.108,992,992,.29,.155,.007) + tone(.187,1480,1478,.13,.098)
    sand = sum(noise(.034 + n*.045,370+n*75,2940+n*121,.19/(1 + n*.14),.074,.009) for n in range(5))
    candy = flakes([.04,.085,.106,.208,.248],.18,.037) + tone(.083,774,630,.28,.085) + tone(.213,576,422,.14,.072)
    return {name: value for name, value in locals().items() if isinstance(value, np.ndarray)}

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        wav = Path(folder) / "hover.wav"
        for name, y in make().items():
            fading = np.minimum(np.clip(T / .013, 0, 1), np.clip((T[-1]-T) / .09, 0, 1))
            signal = np.tanh(y * 1.26) * fading
            signal *= .53 / max(.01, np.max(np.abs(signal)))
            sf.write(wav, signal, RATE, subtype="PCM_16")
            subprocess.run(["ffmpeg","-hide_banner","-v","error","-y","-i",str(wav),
                            "-c:a","libopus","-b:a","32k",str(OUT / f"{name}.ogg")],check=True)

if __name__ == "__main__":
    main()
