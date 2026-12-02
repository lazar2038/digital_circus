"""Render the manually accented Russian dialogue with Silero v3."""
import argparse
from hashlib import sha256
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.request import urlretrieve
import wave

import torch
from torch.package import PackageImporter

MODEL_URL = "https://huggingface.co/azureshader/silero-model-v3-ru/resolve/main/model.pt"
MODEL_SHA256 = "cf60b47ec8a9c31046021d2d14b962ea56b8a5bf7061c98accaaaca428522f85"
SAMPLE_RATE = 48000
# Speaker, pitch in cents, tempo. The performances are original Russian voices.
CAST = {
    "Помни": ("kseniya", -70, 1.045),
    "Гэнгл": ("xenia", 225, 1.025),
    "Рагата": ("xenia", -85, .965),
    "Принцесса": ("baya", 15, 1.025),
    "Гаммигу": ("aidar", -108, .99),
}
DELIVERY = {
    "pedestal": 1.04, "go": 1.09, "beside": 1.07, "yaw": 1.12,
    "slide": 1.08, "village": .91, "help": .94, "home": .95,
    "ribbon": 1.05, "goodbye": .91, "signal": .96,
}

def dialogue():
    source = Path("src/story.ts").read_text(encoding="utf-8")
    rows = re.findall(r"^  (\w+): \{scene:\d+,who:'([^']+)',line:'([^']+)'", source, re.M)
    direction = dict(line.split("\t", 1) for line in
                     Path("art/voice-direction.tsv").read_text(encoding="utf-8").splitlines())
    if list(direction) != [key for key, _, _ in rows]:
        raise ValueError("The recording sheet and story have different line keys or order.")
    for key, speaker, line in rows:
        marked = direction[key]
        if marked.replace("+", "") != line or re.search(r"\+(?![аеёиоуыэюяАЕЁИОУЫЭЮЯ])", marked):
            raise ValueError(f"Wrong dialogue or accent mark: {key}")
        for part in re.findall(r"[А-ЯЁа-яё+]+", marked):
            vowel_count = len(re.findall(r"[аеёиоуыэюя]", part.lower()))
            if vowel_count > 1 and "+" not in part and "ё" not in part.lower():
                raise ValueError(f"Unmarked polysyllable in {key}: {part}")
        yield key, speaker, marked

def get_model(path):
    if not path:
        path = Path.home() / ".cache" / "pomni-tts" / "silero-v3-ru.pt"
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists():
            with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
                download = Path(tmp) / "download.pt"
                urlretrieve(MODEL_URL, download)
                if sha256(download.read_bytes()).hexdigest() != MODEL_SHA256:
                    raise ValueError("Silero download checksum mismatch.")
                download.replace(path)
    if sha256(path.read_bytes()).hexdigest() != MODEL_SHA256:
        raise ValueError(f"Unexpected Silero model checksum: {path}")
    return PackageImporter(str(path)).load_pickle("tts_models", "model")

def write_wave(path, signal):
    with wave.open(str(path), "wb") as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(SAMPLE_RATE)
        pcm = (signal.clamp(-.96, .96) * 32767).to(torch.int16).numpy()
        output.writeframes(pcm.tobytes())

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model-file", type=Path)
    parser.add_argument("--output", type=Path, default=Path("public/assets/voice"))
    parser.add_argument("--line", action="append")
    args = parser.parse_args()
    lines = list(dialogue())
    torch.set_num_threads(4)
    model = get_model(args.model_file)
    args.output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        raw, directed = Path(tmp) / "line.wav", Path(tmp) / "directed.wav"
        for key, character, text in lines:
            if args.line and key not in args.line:
                continue
            speaker, pitch, rate = CAST[character]
            signal = model.apply_tts(text=text, speaker=speaker, sample_rate=SAMPLE_RATE,
                                     put_accent=False, put_yo=False)
            if not torch.isfinite(signal).all() or signal.abs().max().item() < .01:
                raise RuntimeError(f"Invalid recording: {key}")
            write_wave(raw, signal)
            tempo = rate * DELIVERY.get(key, 1.0)
            if key == "launch":
                tempo = max(tempo, signal.numel() / SAMPLE_RATE / 3.55)
            subprocess.run(["sox", str(raw), str(directed), "pitch", str(pitch),
                            "tempo", "-s", f"{tempo:.4f}"], check=True)
            subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                            "-i", str(directed), "-af", "highpass=f=63,loudnorm=I=-18:TP=-2:LRA=7",
                            "-ar", str(SAMPLE_RATE), "-ac", "1", "-c:a", "libopus",
                            "-b:a", "44k", str(args.output / f"{key}.ogg")], check=True)
            print(f"{key} · {character} · {signal.numel() / SAMPLE_RATE / tempo:.2f}s", flush=True)

if __name__ == "__main__":
    main()
