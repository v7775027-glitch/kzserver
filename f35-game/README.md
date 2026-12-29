# F-35: Метеоритный шторм

Космическая 3D-аркада на Three.js (версия r180 лежит в `vendor/`, сборка не нужна).

## Запуск
Браузер не загружает модели с диска напрямую, поэтому нужен любой веб-сервер:

    cd f35-game
    python3 -m http.server 8080

Затем откройте http://localhost:8080. С телефона в той же сети Wi-Fi: `http://IP-компьютера:8080`.

## Управление
WASD или стрелки — манёвр, Пробел — огонь, Shift — форсаж, двойное A или D — бочка, P — пауза, M — звук.
На телефоне: джойстик слева, огонь и форсаж справа.

## Файлы
- `src/main.js` — игровая логика, камера, управление, HUD
- `src/jet.js` — материалы F-35, форсаж, огни, шасси
- `src/rocks.js` — метеориты
- `src/sky.js` — туманность, звезда, планета, пыль, дымка
- `src/fx.js` — частицы, выстрелы, обработка кадра
- `src/audio.js` — синтез звука
- `f35.glb` — модель, сжатая с 30,7 до 3 МБ (можно заменить оригиналом под тем же именем)
- `asteroids.glb` — 10 метеоритов в двух уровнях детализации

## Авторство
- «F-35A Lightning II», [shangus930, Sketchfab](https://sketchfab.com/3d-models/f-35a-lightning-ii-a06d6113cfb44a0aa7b8f17106aca9c4), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Изменения: упрощена геометрия шасси и кабины, сжаты текстуры. Указание автора обязательно.
- «Asteroids Pack (rocky version)», [SebastianSosnowski, Sketchfab](https://sketchfab.com/3d-models/asteroids-pack-rocky-version-adde1ecf129e4509be8af61b84bafa85), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Изменения: добавлены упрощённые версии, кратеры и лавовые трещины, сжаты текстуры. Указание автора обязательно.
- Three.js — MIT. Шрифт Sofia Sans — SIL OFL 1.1.
