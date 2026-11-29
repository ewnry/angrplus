<div align="center">

<img src="docs/banner.svg" width="100%" alt="Antigravity+ — runtime patch, custom models, plugins and UI" />

<br />
<br />

**Свои модели, плагины и интерфейс — внутри привычного Antigravity.**

[![Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fewnry%2Fangrplus%2Fmain%2Fversion.json&query=%24.version&label=Antigravity%2B&color=a4bbeb&style=for-the-badge)](https://github.com/ewnry/angrplus/releases/latest)
[![Compatibility](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fewnry%2Fangrplus%2Fmain%2Fversion.json&query=%24.testedAppVersions%5B0%5D&label=Tested%20with&color=657b9f&style=for-the-badge)](docs/compatibility.md)
[![Platform](https://img.shields.io/badge/Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-39485f?style=for-the-badge)](docs/compatibility.md)
[![License](https://img.shields.io/badge/Apache--2.0-657b9f?style=for-the-badge)](LICENSE)

### [Скачать Antigravity+ →](https://github.com/ewnry/angrplus/releases/latest)

[Возможности](#возможности) · [Установка](#установка) · [Первый запуск](#первый-запуск) · [Как устроено](#как-устроено) · [Сборка](#сборка) · [Документация](#документация)

</div>

---

**Antigravity+** — патч для самостоятельного десктопного приложения Google Antigravity. Он подключает дополнительные модели и провайдеров, расширяет настройки интерфейса и добавляет систему плагинов. Устанавливается поверх совместимой версии приложения.

<img src="ag+.png" width="100%" alt="Интерфейс Antigravity+" />

<sub>Внешний вид зависит от версии приложения и выбранной темы.</sub>

## Возможности

| | Что добавляет Antigravity+ |
| :--- | :--- |
| **Свои модели** | Каталог провайдеров, получение списка моделей, поиск, массовое добавление и импорт конфигураций |
| **API и локальные серверы** | Форматы OpenAI, Anthropic и Google; готовые настройки для облачных провайдеров, Ollama, LM Studio и других локальных серверов |
| **Контроль запросов** | Reasoning/thinking, контекст и длина ответа, таймауты, повторы, цепочки fallback и circuit breaker — в пределах возможностей модели |
| **Интерфейс** | Выбор модели, управление reasoning, отображение контекста, темы и собственные CSS-стили |
| **Плагины** | Расширение интерфейса через JavaScript, темы `.plus` и отдельные плагины с манифестом |
| **Подключения Google** | Сохранённые профили SOCKS / HTTP-прокси и совместимого relay с переключением в настройках |
| **Диагностика** | Doctor, проверка установленного патча, резервная копия и восстановление оригинальной установки |

**GitHub-версия не включает Account Pool и автоматическое переключение аккаунтов.** Возможности и ограничения этой редакции сохраняются независимо от наличия связанных модулей в исходниках.

## Установка

Нужна установленная совместимая версия **самостоятельного приложения Antigravity**. Закройте его перед применением патча и откройте снова после установки.

### Одной командой

**Windows · PowerShell**

```powershell
irm https://ag.rak.wtf | iex
```

**macOS / Linux · Terminal**

```bash
curl -fsSL https://ag.rak.wtf | bash
```

Адрес выдаёт установщик под используемый клиент.

### Готовые файлы

Из [последнего релиза](https://github.com/ewnry/angrplus/releases/latest):

| Платформа | Файл |
| :--- | :--- |
| Windows | [`Ag+.exe`](https://github.com/ewnry/angrplus/releases/latest/download/Ag%2B.exe) — EXE-установщик |
| Windows / PowerShell | [`Ag+.ps1`](https://github.com/ewnry/angrplus/releases/latest/download/Ag%2B.ps1) — скрипт установки |
| macOS / Linux | [`Ag+.sh`](https://github.com/ewnry/angrplus/releases/latest/download/Ag%2B.sh) — shell-установщик |

> [!NOTE]
> Патч рассчитан на standalone-приложение Electron с `app.asar` и точкой входа `dist/main.js`. Отдельный Antigravity IDE на базе VS Code использует другую структуру. Неподдерживаемые варианты установщик отклоняет до изменения файлов. [Совместимость и восстановление →](docs/compatibility.md)

## Первый запуск

1. Откройте **Settings → Models & Usage → Custom Models**. В старых версиях раздел называется **Models**.
2. Выберите провайдера, укажите endpoint и ключ, если он нужен, затем нажмите **Fetch provider models**.
3. Найдите нужные модели и добавьте их через **Add selected**. При необходимости уточните параметры в **Advanced settings**.
4. Выберите сохранённую модель в интерфейсе Antigravity.

Для локального сервера используйте его адрес и точный ID модели. Сервер и сама модель устанавливаются отдельно. Облачные API используют ваши ключи и условия провайдера.

**Темы и расширения:** откройте **Settings → General+ → Custom themes & plugins**. Здесь можно подключить CSS, загрузить тему и добавить JavaScript-плагин. [Подробнее →](docs/customizations.md)

**Соединение с Google:** **Settings → General+ → Google connections**. Выберите сохранённый профиль или **Direct** для прямого соединения. [Подробнее →](docs/network-routing.md)

## Как устроено

Патчер проверяет структуру установленного приложения, сохраняет оригинал и добавляет модули Antigravity+ в `dist/modelPatch`. Точки подключения в основном процессе, preload и запуске language server определяются по AST. Собственные API и поведение установленной версии Antigravity сохраняются.

```mermaid
flowchart LR
    A["Antigravity
standalone app"] --> B["Antigravity+
runtime hooks"]
    B --> C["Custom UI
themes · plugins · models"]
    B --> D["Local model proxy
127.0.0.1"]
    D --> E["Cloud providers
OpenAI · Anthropic · Google"]
    D --> F["Local endpoints
Ollama · LM Studio · others"]
```

Прокси переводит запросы в формат выбранного провайдера и применяет настройки маршрутизации, таймаутов и fallback. Генерация собственных моделей в WSL не поддерживается этим патчем; штатное поведение WSL сохраняется. [Подробности интеграции →](docs/compatibility.md)

## Сборка

Для сборки из исходников нужен **Node.js ≥ 22.12.0**, npm и установленный совместимый Antigravity для применения патча.

```bash
git clone https://github.com/ewnry/angrplus.git
cd angrplus
npm ci
npm run build
```

Закройте Antigravity, затем примените собранные модули:

```bash
npm run doctor:repair
```

Если приложение находится в нестандартном месте, передайте каталог `resources`:

```bash
npm run doctor:repair -- --resources "/path/to/Antigravity/resources"
```

### Команды

| Команда | Назначение |
| :--- | :--- |
| `npm run build` | Сборка TypeScript и сетевого модуля в `dist/` |
| `npm test` | Модульные тесты |
| `npm run test:integration` | Интеграционная smoke-проверка |
| `npm run doctor` | Диагностика сборки, конфигурации моделей и локальных сервисов |
| `npm run doctor:repair` | Применение патча к установленному приложению |
| `npm run patch:check` | Проверка состояния установки |
| `npm run patch:restore` | Восстановление проверенной оригинальной копии |
| `npm run build:installer` | Сборка Windows EXE-установщика; требуется совместимая исходная установка Antigravity |
| `npm run build:powershell` | Упаковка PowerShell-установщика из `installer/runtime-patch.zip` |
| `npm run build:unix` | Упаковка shell-установщика для macOS / Linux |

### Вернуться к оригиналу

Из каталога проекта, после закрытия Antigravity:

```bash
npm run patch:restore
```

Восстановление использует проверенную резервную копию. Если приложение обновилось или проверка копии не проходит, сначала посмотрите [инструкцию по восстановлению](docs/compatibility.md), а не подменяйте архив старой копией вручную.

## Документация

| Раздел | Что внутри |
| :--- | :--- |
| [Модели и конфигурация](docs/configuration.md) | Импорт, параметры генерации, fallback, локальные модели и gateway |
| [Провайдеры](docs/providers.md) | Поддерживаемые форматы, endpoints и получение каталогов моделей |
| [Темы и кастомизация](docs/customizations.md) | CSS, `.plus`-темы, замена элементов интерфейса и действия |
| [Плагины](docs/plugins.md) | Манифесты, main/renderer API, примеры и очистка ресурсов |
| [Сетевые подключения](docs/network-routing.md) | SOCKS, HTTP, relay и область действия маршрутизации |
| [Совместимость](docs/compatibility.md) | Типы установок, runtime hooks, WSL и восстановление |
| [Карта возможностей](docs/feature-parity.md) | Детали реализации и ограничения отдельных компонентов |
| [Gemini Web MCP](docs/gemini-web-mcp.md) | Экспериментальная интеграция отдельной браузерной сессии Gemini Web |

Собственные модели и плагины хранятся в `~/.gemini/antigravity/`. Секреты моделей сохраняются зашифрованными; параметры и возможности каждого провайдера описаны в документации. Темы и плагины могут выполнять код — подключайте доверенные расширения.

---

<div align="center">

[Apache-2.0](LICENSE) · [Релизы](https://github.com/ewnry/angrplus/releases) · [Сообщить о проблеме](https://github.com/ewnry/angrplus/issues)

<sub>Antigravity+ · <a href="https://github.com/ewnry">ewnry</a> · независимый проект, не официальный продукт Google</sub>

</div>
