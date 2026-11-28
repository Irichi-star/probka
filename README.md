# Рабочая папка проектов

Все проекты в одном месте: **один проект = одна папка**. Репозиторий на GitHub:
<https://github.com/Irichi-star/projects>

## Что здесь лежит

| Папка | Проект | Стек | Статус |
| --- | --- | --- | --- |
| `traffic-jam/` | «ПРОБКА» — головоломка с парковкой под Яндекс Игры | React 18 + Vite 6 + TypeScript | Готово к загрузке в черновик Консоли разработчика |

Отдельные репозитории, которые пока живут вне этой папки:

| Путь | Проект | Репозиторий |
| --- | --- | --- |
| `D:\PDD\irichi-PDD` | Тренажёр ПДД (билеты, экзамен, блиц, марафон) | <https://github.com/Irichi-star/irichi-PDD> |

## Правила папки

- У каждого проекта своя папка со своим `package.json` и своим `node_modules`.
  Общего `package.json` в корне нет — проекты друг от друга не зависят.
- Вложенных git-репозиториев нет: всё версионируется одним репозиторием.
  Поэтому внутри папки проекта **не нужно** делать `git init`.
- В git не попадают `node_modules/`, `dist/`, `.smoke/`, временные файлы —
  это задано в корневом `.gitignore` (и в `.gitignore` самих проектов).
- Сборки (`dist/`) не коммитятся: они воспроизводятся командой `npm run build`.
  Исключение — артефакт, который загружается в Консоль разработчика вручную.

## Как добавить новый проект

```powershell
cd D:\PROJECTS
New-Item -ItemType Directory my-project
Copy-Item _template\README.md my-project\README.md
cd my-project
npm create vite@latest . -- --template react-ts   # или другой шаблон
npm install
```

Дальше правим `my-project/README.md` по шаблону, добавляем строку в таблицу выше
и коммитим.

## Команды по проектам

```powershell
cd D:\PROJECTS\traffic-jam
npm install
npm run dev      # http://localhost:5174
npm test         # 65 проверок логики
npm run smoke    # 10 проверок SSR-рендера
npm run build    # dist/ для загрузки в Яндекс Игры
```

## Автодеплой игры на GitHub Pages

`.github/workflows/pages.yml` собирает `traffic-jam/dist` при каждом пуше в `main`
и выкладывает на GitHub Pages — удобно проверять игру с телефона.
После первого пуша включите Pages: **Settings → Pages → Source: GitHub Actions**.

## Архив прошлых рабочих файлов

`D:\PDD\` остаётся как есть: там `irichi-PDD` со своим репозиторием, пустая `PDD2`
и `_scratch` с логами текущих сессий (в git не входит).
