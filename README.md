# User Device Detecting

Сервис для Vue 3 определяет ориентацию окна, способы ввода и примерную категорию устройства.

## Запуск

Node.js 22 или 24. Для установки используйте `npm ci`. Команда `npm run build` собирает модуль и декларации типов в `dist`. Проверки запускаются через `npm run typecheck` и `npm test`.

## Использование

```ts
import { AppDeviceDetect, InteractionType } from "user-device-detecting";
import { computed, onUnmounted } from "vue";

const device = new AppDeviceDetect();
const supportsTouch = computed(() =>
  [InteractionType.State.Touch, InteractionType.State.Both].some(
    type => type === device.InteractionType
  )
);

onUnmounted(() => device.dispose());
```

Для локального подключения собранного модуля установите его из каталога репозитория командой `npm install ../user-device-detecting` в проекте Vue 3. Для прямого импорта из исходников все четыре TypeScript-файла должны лежать рядом.

- `DeviceType` — приблизительная классификация по User-Agent: `Desktop`, `Phone` или `Tab`. Например, планшет с десктопным User-Agent может определиться как компьютер. Для адаптивной вёрстки используйте CSS.
- `OrientationType` — ориентация области просмотра. Значение обновляется при изменении media queries в браузерах, поддерживающих их событие `change`.
- `InteractionType` — `Touch`, если обнаружен сенсорный экран или касание, `Mouse` после события мыши, `Both` после обнаружения обоих способов. Перо не классифицируется как мышь или касание.

Экземпляр запускается при создании в браузере. На сервере все три значения остаются `Unknown`. Если экземпляр создаётся во время SSR, вызовите `start()` в `onMounted` на клиенте. `dispose()` снимает слушатели и сохраняет последний снимок. Повторный `start()` после `dispose()` заново определяет начальное состояние.
