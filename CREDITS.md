# Авторы и лицензии

«Цифровой цирк» — неофициальная фан-игра с новыми сценариями и русскими репликами. «Помни и Гаммигу. Два гудка» — второй уровень.

| Что в игре | Автор и источник | Лицензия и изменения |
| --- | --- | --- |
| Помни, исходная 3D-модель | Plewr · [Free 3D Pomni Model](https://plewr.itch.io/free-3d-pomni-model) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), на странице автора указана CC0. Исходный GLB сохранён в `art/pomni-source.glb`. Добавлены 18 костей, веса кожи, два клипа, игровые позы, ресницы и улыбка. Упрощены манжеты, исходные материалы объединены в цвета вершин. В исходнике Plewr изображения и клипы отсутствуют. |
| Гаммигу, Гэнгл, Рагата, принцесса Лулилалу, три машины, королевство и изнанка, декор и пиктограммы | Созданы для проекта «Два гудка». Авторский код в `src/` | Готовые сторонние модели, текстуры и пиктограммы для этих элементов не используются. |
| Кейн, Джекс, Королёр, Зубл, Марта, Авель, Минг и другие персонажи новых глав, декорации и реквизит | Процедурные игровые модели в `src/adventure-cast.ts`, `src/adventure-props.ts` и `src/adventure-sets.ts` | Геометрия, материалы и анимации созданы для проекта по сценарию адаптации. |
| Русские реплики | Текст сценария. Озвучка [Silero v3_ru](https://github.com/snakers4/silero-models) с ручной разметкой ударений, актёрским темпом и обработкой SoX / FFmpeg. [Зеркало модели](https://huggingface.co/azureshader/silero-model-v3-ru) | [CC BY-NC-SA 4.0 для модели](https://huggingface.co/azureshader/silero-model-v3-ru/blob/main/LICENSE). Языковые образцы: kseniya, xenia, baya и aidar. Записи созданы для личной некоммерческой сборки. |
| Музыка, гудки, мотор, удары, капли и звуки наведения | Синтез проекта «Два гудка» · `src/audio.ts`, `scripts/hover_sounds.py` | Оригинальные звуки для проекта. Внешних записей нет. |
| 3D-движок | [Three.js](https://github.com/mrdoob/three.js) | MIT. |
| Эмуляция Quest при тестировании | Felix Zhang и участники [IWER](https://github.com/meta-quest/immersive-web-emulation-runtime) | MIT. Только инструмент проверки исходников. |

Персонажи и оригинальный сериал «Удивительный цифровой цирк» принадлежат их правообладателям. Автор сериала — Gooseworx, производство — GLITCH Productions. Персонажи и кондитерские декорации сверялись с [официальным вторым эпизодом GLITCH](https://www.youtube.com/watch?v=4ofJpOEXrZs). Кадры, музыка, голоса актёров и звуковая дорожка эпизода в сборку не входят. CC0 относится к фан-модели Plewr.

Ссылки на серии GLITCH из сценария новых глав. [Пилот](https://www.youtube.com/watch?v=HwAPLk_sQ3w) · [Поместье](https://www.youtube.com/watch?v=bKjfw77cxeQ) · [Фастфуд](https://www.youtube.com/watch?v=Q9KWcWKo2T8) · [Безымянный](https://www.youtube.com/watch?v=L4p2gN2CzsA) · [Эпизод 6](https://www.youtube.com/watch?v=mOvhHim78YA) · [Пляж](https://www.youtube.com/watch?v=oaOG1xOk7XY) · [Эпизод 8](https://www.youtube.com/watch?v=DMNlzf8PiEM) · [Помни](https://www.youtube.com/watch?v=PVy-bcTsO8A)

## Проверенные кандидаты

- [Помни HiGuys920](https://sketchfab.com/3d-models/the-amazing-digital-circus-pomni-3d-model-dl-48d68f1efcf344028a7b11c3afe822a1), [Помни heitoranjosmodesto](https://sketchfab.com/3d-models/pomni-digital-circus-rig-6794fce66b6a4edca058f4a215892492) и [Гаммигу funrecreations](https://sketchfab.com/3d-models/gummigoo-3d-style-cade9baad76549ddaf80dc549860a3cf). Официальный Sketchfab API скачивания потребовал авторизацию для всех трёх.
- [Truck Tank от KolosStudios](https://poly.pizza/m/64ayx6pW3O), CC Attribution, и [Car Kit от Kenney](https://kenney.nl/assets/car-kit), CC0. Для сцен в кабине использованы тягачи, собранные для игры с отдельными дверями, клаксонами, дворниками и кранами.
