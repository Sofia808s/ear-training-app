#!/usr/bin/env python3
"""PACKAGE 06 · R1–R20 art asset audit.

Builds docs/PACKAGE_06/R1_R20_ASSET_AUDIT.{csv,json} from the register
(EarTraining_V5_FINAL/V4_BASE/art/02_ASSET_REGISTER.md, docs/HANDOVER/19_ART_ASSET_SPECS.md)
and from what is actually on disk: every file that exists is measured and hashed here,
every file that does not exist is reported as such. Run from the repository root.
"""
import csv, hashlib, json, os, struct, subprocess, sys

ROOT = os.getcwd()
OUT = os.path.join(ROOT, 'docs', 'PACKAGE_06')
DROP = 'EarTraining_ART_ALIGNMENT/08_PRODUCTION_ASSETS'


def probe(path):
    full = os.path.join(ROOT, path)
    if not os.path.isfile(full):
        return None
    data = open(full, 'rb').read()
    info = {'path': path, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
    try:
        out = subprocess.run(['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', '-g', 'hasAlpha', full],
                             capture_output=True, text=True).stdout
        vals = {l.split(':')[0].strip(): l.split(':')[1].strip() for l in out.splitlines()[1:] if ':' in l}
        info.update(width=int(vals['pixelWidth']), height=int(vals['pixelHeight']), alpha=vals.get('hasAlpha') == 'yes')
    except Exception:
        pass
    info['format'] = os.path.splitext(path)[1].lstrip('.')
    return info


def grep(needle):
    out = subprocess.run(['grep', '-rl', needle, 'src'], capture_output=True, text=True, cwd=ROOT).stdout.split()
    return sorted(out)


ROOMS = {
    'R1': ('Сцена пульсу (кімната, ранок)', ['wall', 'light', 'desk'], 'урок 1.2 «Відчуваємо пульс»: вступна й фінальна історії; W08/UA05/UA09/W07 (Music C) — ні', ['public/art/course-scenes/room-pulse-35.webp']),
    'R2': ('Сцена терцій (арка, холодне світло)', ['wall', 'arch-sky', 'plant'], 'урок 2.4 «Терції»: вступна й фінальна історії («До Елізи»)', []),
    'R3': ('Сцена тоніки (вікно із заходом)', ['wall', 'sunset', 'piano'], 'урок 3.1 «Тоніка»: вступна й фінальна історії (K. 265)', []),
    'R4': ('Сцена обернень (галерея з рамами)', ['wall', 'frames', 'shelf'], 'урок 4.4 «Обернення»: вступна й фінальна історії (BWV 846)', []),
    'R5': ('Сцена диктанту (вечірній стіл, лампа)', ['wall-window', 'lamp-glow', 'desk'], 'урок 5.6 «Мелодичний диктант»: історії, нічний кадр', ['public/art/course-scenes/room-dictation-31.webp']),
}

rows = []


def add(resource, sub, **kw):
    base = dict(id=resource, layer=sub, title='', contractName='', expectedSize='', format='', alphaRequired='',
                desktopMobile='', animatedLayer='', anchor='', bounds='', pivot='', path='', actualSize='', alpha='',
                sha256='', origin='', license='', codeUsage='', browserCheck='', status='', priority='',
                promoVideo='', dependsOn='', note='')
    base.update(kw)
    rows.append(base)


for rid, (title, layers, deps, existing) in ROOMS.items():
    found = [probe(p) for p in existing]
    for layer in layers:
        name = f'{rid}-<name>-{layer}.png'
        add(rid, layer, title=title, contractName=name, expectedSize='3344×1882', format='PNG/WebP lossless sRGB',
            alphaRequired='yes' if layer in ('light', 'arch-sky', 'plant', 'sunset', 'piano', 'frames', 'shelf', 'lamp-glow') else 'no (base)',
            desktopMobile='desktop (mobile = R10)', animatedLayer='yes' if layer in ('light', 'arch-sky', 'plant', 'sunset', 'lamp-glow') else 'no',
            anchor='desk edge Y in px from top', bounds='key objects inside 0.15–0.85 width (central 70 %)', pivot='—',
            path='— (немає в репозиторії й у ' + DROP + ')', status='missing-raster', priority='P1',
            promoVideo='yes' if rid in ('R1', 'R5') else 'later', dependsOn=deps,
            codeUsage='зараз кімнату малює код (src/design/atmosphere.js room/surface, src/lesson-art/materials.js)',
            browserCheck='шар відсутній, перевіряти нічого')
    for f in found:
        if not f:
            continue
        add(rid, 'interim-crop', title=title, contractName='(не за контрактом) кроп концепту авторки', expectedSize='3344×1882 з шарами',
            format=f['format'], alphaRequired='no', desktopMobile='desktop only', animatedLayer='no — предмети вбудовані',
            anchor='sourceDeskY 640 (src/design/atmosphere.js ROOM_ART)', bounds='—', pivot='—', path=f['path'],
            actualSize=f"{f.get('width')}×{f.get('height')}", alpha='yes' if f.get('alpha') else 'no', sha256=f['sha256'],
            origin='кроп оригінального концепту авторки (EarTraining_ART_ALIGNMENT/01_OUR_MOCKUPS, концепт ' + ('35' if rid == 'R1' else '31') + ')',
            license='матеріал авторки; права на комерційне використання результату генератора підтвердити перед публічним релізом',
            codeUsage='; '.join(grep(os.path.basename(f['path'])) + grep('ROOM_ART')) or 'не використовується',
            browserCheck='лише в сценах пілотів v1, які відкриваються для старих незавершених спроб; нові спроби йдуть у V4 з кодовою кімнатою',
            status='needs-adaptation', priority='P1', promoVideo='тимчасово так (статичний establishing)', dependsOn=deps,
            note='низька роздільність, без шарів, ' + ('метронома в кадрі немає (кроп) — R6 окремо' if rid == 'R1' else 'у кадрі вбудоване піаніно й полиця; вечір — кодове тонування eveningGrade()'))

OBJECTS = [
    ('R6', 'Метроном і окремий маятник', '1200×1600', ['body', 'pendulum', 'shadow'], 'pendulum', 'pendulum: вісь обертання — низ по центру маятника', 'урок 1.2 (історії, лабораторія), уроки пульсу курсу 1, Music C (сцена пульсу — ні, там ритмічна картина)',
     'src/lesson-art/instruments.js metronome() — векторний метроном із синхронним маятником (pendulumAngle від аудіо-clock)', 'placeholder', 'P1', 'yes'),
    ('R7', 'Корпус піаніно', '2400×1400', ['body', 'lid', 'shadow'], 'lid', 'lid: шарнір — задній край кришки', 'уроки 3.1, 4.4; Explore → Піаніно (корпус довкола кодової клавіатури)',
     'клавіатуру малює код (src/lesson-art/keyboard.js); корпусу-растра немає', 'missing-raster', 'P1', 'later'),
    ('R8', 'Зошит (розворот на спіралі)', '2400×1600', ['cover', 'pages', 'ribbon'], 'ribbon', 'anchor: лівий верхній кут сторінок; нотний стан кладе код', 'урок 5.6 (диктант), Explore → Мелодична майстерня',
     'src/lesson-art/materials.js spiralNotebook() — векторний зошит', 'placeholder', 'P1', 'yes'),
    ('R9', 'Олівець-курсор', '1000×240', ['pencil', 'shadow'], 'pencil', 'anchor: кінчик грифеля (правий край по центру висоти)', 'урок 5.6, Мелодична майстерня',
     'src/lesson-art/materials.js pencil() — векторний олівець рухає код', 'vector-eligible', 'P2', 'yes'),
    ('R17', 'Навушники', '1200×1000', ['body', 'shadow'], '', 'anchor: низ по центру', 'підсумок уроку поруч із медальйоном, профіль',
     'не використовується; у профілі — кодові медальйони (src/design/medallions.js)', 'missing-raster', 'P2', 'later'),
    ('R18', 'Камертон', '800×1200', ['body', 'tines', 'shadow'], 'tines', 'pivot ніжок: основа вилки', 'Explore → Тренажер (заголовок)',
     'зараз векторна віньєтка src/design/vignettes.js trainer()', 'missing-raster', 'P2', 'later'),
    ('R20', 'Латунна зірка-нагорода', '1200×1200', ['body', 'shine'], 'shine', 'anchor: центр; shine — одноразовий прохід відблиску', 'фінал «Різдвяної мандрівки», профіль → досягнення',
     'кодова зірка у фестивальному фіналі (src/festivals, reward christmas-star)', 'placeholder', 'P2', 'later'),
]
for rid, title, size, layers, animated, anchor, deps, usage, status, prio, promo in OBJECTS:
    for layer in layers:
        add(rid, layer, title=title, contractName=f'{rid}-<name>-{layer}.png', expectedSize=size, format='PNG sRGB',
            alphaRequired='yes', desktopMobile='one size (object)', animatedLayer='yes' if layer == animated else 'no',
            anchor=anchor, bounds='object inside 0.06–0.94; shadow not cropped', pivot=anchor if layer == animated else '—',
            path='— (немає)', status=status if layer != 'shadow' else ('missing-raster' if status != 'vector-eligible' else 'vector-eligible'),
            priority=prio, promoVideo=promo, dependsOn=deps, codeUsage=usage,
            browserCheck='видно лише кодову заміну' if status in ('placeholder', 'vector-eligible') else 'растра немає')

for letter, (rid, (title, layers, deps, _)) in zip('abcde', ROOMS.items()):
    for layer in layers:
        add(f'R10{letter}', layer, title=f'Мобільна композиція {rid}: {title}', contractName=f'R10{letter}-<name>-{layer}.png',
            expectedSize='1290×2796', format='PNG/WebP lossless sRGB', alphaRequired='as ' + rid, desktopMobile='mobile',
            animatedLayer='as ' + rid, anchor='головний предмет у нижній третині; тиха зона вгорі', bounds='safe 0.06–0.94',
            pivot='—', path='— (немає)', status='missing-raster', priority='P1', promoVideo='yes' if rid in ('R1', 'R5') else 'later',
            dependsOn=deps + ' — на телефоні 320–430 px', codeUsage='на телефоні зараз кодова кімната, переставлена вертикально',
            browserCheck='растра немає')

COURSES = {
    'R11': ('Курс 1 · Відкриваємо музику', 'navushnyky + metronome on open book', 1),
    'R12': ('Курс 2 · Звуки та відстані', 'violin + tuning fork', 2),
    'R13': ('Курс 3 · Відчуваємо тональність', 'guitar + arch frame with sunset', 3),
    'R14': ('Курс 4 · Чуємо гармонію', 'horn + three brass bells', 4),
    'R15': ('Курс 5 · Музична мова', 'open notebook + quill + metronome', 5),
    'R16': ('Курс 6 · Слухаємо як музиканти', 'headphones + plant + piano edge', 6),
}
for rid, (title, _, n) in COURSES.items():
    f = probe(f'public/art/course-corners/course-{n}.webp')
    for layer in ['island', 'shadow', 'glow']:
        add(rid, layer, title=title, contractName=f'{rid}-<name>-{layer}.png', expectedSize='1380×1200', format='PNG',
            alphaRequired='yes', desktopMobile='one asset (map scales it)', animatedLayer='yes' if layer == 'glow' else 'no',
            anchor='центр постаменту; постамент ≤18 % висоти', bounds='предмет у центральних 80 %, нижні 12 % — тінь', pivot='—',
            path='— (немає)', status='missing-raster', priority='P1' if layer == 'island' else 'P2', promoVideo='yes' if layer == 'island' else 'later',
            dependsOn='мапа курсів, заголовок сторінки курсу', codeUsage='—', browserCheck='растра немає',
            note='glow необов’язковий за контрактом' if layer == 'glow' else '')
    if f:
        add(rid, 'interim-corner', title=title, contractName='(тимчасово) кроп концепту авторки', expectedSize='1380×1200 alpha',
            format=f['format'], alphaRequired='yes', desktopMobile='one', animatedLayer='no', anchor='—', bounds='—', pivot='—',
            path=f['path'], actualSize=f"{f.get('width')}×{f.get('height')}", alpha='yes' if f.get('alpha') else 'no', sha256=f['sha256'],
            origin='кроп концептів авторки 31–35 (V5_DECISIONS §1, погоджено як виробничу основу 7.12.2026)',
            license='матеріал авторки; підтвердити права генератора перед публічним релізом',
            codeUsage='src/design/courses.js → CourseIslands.jsx (мапа курсів)', browserCheck='інтегровано, видно на мапі курсів',
            status='needs-adaptation', priority='P1', promoVideo='тимчасово так', dependsOn='мапа курсів',
            note='640×480 без альфи й без окремої тіні; предмети різні за масштабом; не 1380×1200')

for n in range(1, 8):
    for variant, size in (('desktop', '3344×1882'), ('mobile', '1290×2796')):
        for layer in ['sky', 'snow', 'windows-glow'] + (['bells'] if n == 4 else []):
            add(f'R19-{n}', f'{variant}/{layer}', title=f'Фестиваль, вечір {n}', contractName=f'R19-{n}-<name>-{variant}-{layer}.png',
                expectedSize=size, format='PNG/WebP lossless', alphaRequired='no (sky) / yes (snow, glow, bells)', desktopMobile=variant,
                animatedLayer='yes' if layer in ('snow', 'windows-glow', 'sky', 'bells') else 'no', anchor='нижня половина — тиха зона для завдань',
                bounds='0.06–0.94', pivot='bells: вісь підвісу' if layer == 'bells' else '—', path='— (немає)', status='missing-raster',
                priority='P1', promoVideo='later (фестиваль не активовано)', dependsOn=f'фестиваль «Різдвяна мандрівка», вечір {n} (preview)',
                codeUsage='src/festivals/evening-art.js — кодова SVG-сцена вечора', browserCheck='видно лише кодову сцену (placeholder)',
                note='не створювати без художнього погодження (контракт 12.4)')

# Assets present on disk but outside R1–R20 (reported so nothing is silently counted).
EXTRA = [
    ('public/art/course-corners/welcome.webp', 'Онбординг: вітальна кімната (кроп концепту)', 'src/components/Onboarding.jsx', 'approved-integrated'),
    ('public/art/pitch-pilot/studio-neutral.webp', 'Урок 1.1: нейтральна студія', 'src/pitch-pilot', 'approved-integrated'),
    ('public/art/pitch-pilot/ode-editorial.webp', 'Урок 1.1: фінальна історія', 'src/pitch-pilot', 'approved-integrated'),
    ('public/art/course-scenes/course-6-listening.webp', 'Колишня тимчасова картинка курсу 6', 'не використовується', 'available-not-integrated'),
] + [(f'public/art/course-islands/island-{k}.png', 'Острів старої мапи (V5 вивів з ужитку)', 'не використовується', 'available-not-integrated')
     for k in ['guitar', 'headphones', 'synth', 'trumpet', 'violin']]
for path, title, usage, status in EXTRA:
    f = probe(path)
    if f:
        add('EXTRA', os.path.basename(path), title=title, path=path, actualSize=f"{f.get('width')}×{f.get('height')}",
            alpha='yes' if f.get('alpha') else 'no', sha256=f['sha256'], format=f['format'], codeUsage=usage, status=status,
            origin='вирізка з пакета авторки / ранній острів', license='матеріал авторки', priority='—', promoVideo='—')

# Files the author has delivered to the drop folder: measured and hashed, awaiting review.
drop = os.path.join(ROOT, DROP)
if os.path.isdir(drop):
    for name in sorted(os.listdir(drop)):
        if name.upper().startswith('R') and name.lower().endswith(('.png', '.webp')):
            f = probe(os.path.join(DROP, name))
            add(name.split('-')[0], 'delivered', title='доставлено авторкою, чекає перевірки', path=f['path'],
                actualSize=f"{f.get('width')}×{f.get('height')}", alpha='yes' if f.get('alpha') else 'no', sha256=f['sha256'],
                format=f['format'], status='available-not-integrated', priority='—')

os.makedirs(OUT, exist_ok=True)
fields = list(rows[0].keys())
with open(os.path.join(OUT, 'R1_R20_ASSET_AUDIT.csv'), 'w', newline='', encoding='utf-8') as fh:
    w = csv.DictWriter(fh, fieldnames=fields)
    w.writeheader()
    w.writerows(rows)

summary = {}
for r in rows:
    if r['id'] == 'EXTRA':
        continue
    summary.setdefault(r['status'], 0)
    summary[r['status']] += 1
resources = sorted({r['id'] for r in rows if r['id'] != 'EXTRA'}, key=lambda s: (int(''.join(c for c in s[1:].split('-')[0] if c.isdigit())), s))
json.dump({'generatedBy': 'tools/art/asset-audit.py', 'dropFolder': DROP, 'dropFolderExists': os.path.isdir(os.path.join(ROOT, DROP)),
           'resourceCount': len(resources), 'layerRows': sum(1 for r in rows if r['id'] != 'EXTRA'), 'statusCounts': summary,
           'approvedIntegratedR1R20': sum(1 for r in rows if r['id'] != 'EXTRA' and r['status'] == 'approved-integrated'),
           'resources': resources, 'rows': rows}, open(os.path.join(OUT, 'R1_R20_ASSET_AUDIT.json'), 'w'), ensure_ascii=False, indent=1)
print(len(resources), 'resources;', len(rows), 'rows;', summary)
