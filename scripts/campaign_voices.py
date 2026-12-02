"""Render the eight new chapters with manually directed Russian Silero voices."""
import argparse
from pathlib import Path
import re
import subprocess
import tempfile

import torch
from voices import CAST, SAMPLE_RATE, get_model, write_wave

CHAPTERS = {1: 'pilot', 3: 'manor', 4: 'kitchen', 5: 'softball', 6: 'premiere',
            7: 'beach', 8: 'drawing', 9: 'home'}
VOWELS = '[аеёиоуыэюяАЕЁИОУЫЭЮЯ]'
PERFORMERS = CAST | {
    'Кейн': ('aidar', 115, 1.085), 'Джекс': ('eugene', 62, 1.025),
    'Королёр': ('eugene', -155, .94), 'Зубл': ('baya', -86, 1.012),
    'Авель': ('aidar', -28, .96), 'Марта': ('kseniya', -135, .915),
    'Минг': ('eugene', 285, 1.06), 'Королева': ('baya', -175, .96),
    'Глоинк': ('xenia', 355, 1.06),
}


def dialogue():
    for chapter, filename in CHAPTERS.items():
        source = (Path('src/levels') / (filename + '.ts')).read_text(encoding='utf8')
        step = 0
        scene = 0
        for line in source.splitlines():
            if re.search(r"\{\s*name:'", line):
                scene += 1
                step = 0
            match = re.match(r"^\s+(b|end)\('([^']+)','([^']+)'", line)
            if match:
                step += 1
                _, who, words = match.groups()
                words = re.sub(f'({VOWELS})\u0301', r'+\1', words)
                yield f'l{chapter}-{scene}-{step}', who, words


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--model-file', type=Path)
    args.add_argument('--output', type=Path, default=Path('public/assets/voice'))
    args.add_argument('--check', action='store_true')
    args.add_argument('--line', action='append', default=[])
    options = args.parse_args()
    takes = list(dialogue())
    missing = []
    for key, who, words in takes:
        if who not in PERFORMERS:
            raise ValueError(f'No voice for {who}')
        for part in re.findall(r'[А-ЯЁа-яё+]+', words):
            if len(re.findall(VOWELS, part)) > 1 and '+' not in part and 'ё' not in part.lower():
                missing.append(f'{key}: {part}')
            if part.count('+') > 1:
                missing.append(f'{key}: two stressed vowels in {part}')
        if re.search(r'\+(?!' + VOWELS + ')', words):
            missing.append(f'{key}: marker in {words}')
    if missing:
        raise SystemExit('\n'.join(missing))
    print(f'Validated {len(takes)} takes', flush=True)
    if options.check:
        return
    torch.set_num_threads(4)
    model = get_model(options.model_file)
    options.output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        raw, directed = Path(folder) / 'line.wav', Path(folder) / 'directed.wav'
        for key, who, words in takes:
            if options.line and key not in options.line:
                continue
            speaker, pitch, tempo = PERFORMERS[who]
            signal = model.apply_tts(text=words, speaker=speaker, sample_rate=SAMPLE_RATE,
                                     put_accent=False, put_yo=False)
            if not torch.isfinite(signal).all() or signal.abs().max().item() < .01:
                raise RuntimeError(f'Invalid recording: {key}')
            write_wave(raw, signal)
            subprocess.run(['sox', str(raw), str(directed), 'pitch', str(pitch), 'tempo', '-s',
                            str(tempo)], check=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(directed), '-af',
                            'highpass=f=63,loudnorm=I=-18:TP=-2:LRA=7', '-ar', str(SAMPLE_RATE),
                            '-ac', '1', '-c:a', 'libopus', '-b:a', '44k',
                            str(options.output / f'{key}.ogg')], check=True)
            print(f'{key} · {who} · {signal.numel() / SAMPLE_RATE / tempo:.2f}s', flush=True)


if __name__ == '__main__':
    main()
