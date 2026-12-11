# ♛ REGNUM · Ajedrez de Leyenda

Ajedrez premium para el navegador: piezas SVG originales de marfil y obsidiana con detalles dorados, animaciones cinematográficas y **Stockfish 19** funcionando dentro del propio navegador (Web Worker + WebAssembly). Sin servidor, sin claves y sin servicios externos.

---

## 🚀 Empezar en 3 pasos (GitHub Codespaces o tu ordenador)

> Necesitas **Node.js 20.9 o superior** (Codespaces ya lo trae).

```bash
npm install
npm run dev
```

Abre **http://localhost:3000**. En Codespaces aparecerá un aviso para abrir el puerto 3000 en el navegador: pulsa **«Open in Browser»**.

---

## ☁️ Publicar en Vercel

1. Sube la carpeta a un repositorio de GitHub:
   ```bash
   git init
   git add .
   git commit -m "REGNUM"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
   git push -u origin main
   ```
2. Entra en [vercel.com/new](https://vercel.com/new) e **importa** el repositorio.
3. No cambies nada (Vercel detecta Next.js automáticamente) y pulsa **Deploy**.

No hace falta configurar variables de entorno.

---

## 🛠️ Comandos

| Comando             | Qué hace                                      |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Servidor de desarrollo en `localhost:3000`    |
| `npm run build`     | Compila la versión de producción              |
| `npm start`         | Sirve la versión compilada                    |
| `npm run lint`      | Revisa el código con ESLint                   |
| `npm run typecheck` | Comprueba los tipos de TypeScript             |

---

## ✨ Qué incluye

- **4 modos**: Contra la Máquina (Fácil, Normal, Difícil, Experto), Duelo Local en el mismo dispositivo, Entrenamiento (barra de evaluación, pistas, valoración de cada jugada y 10 ejercicios verificados con Stockfish) y Partida Libre (tablero de análisis con importación FEN/PGN, deshacer y rehacer).
- **Reglas completas** con chess.js: enroques, captura al paso, promoción con selector (dama, torre, alfil, caballo), jaque, jaque mate, ahogado, triple repetición, regla de los 50 movimientos y material insuficiente.
- **Relojes**: sin límite, 1+0, 3+2, 5+0, 10+0 y 15+10, con incremento, aviso de poco tiempo y derrota por tiempo (tablas si el rival no tiene material para ganar).
- **Control**: clic, arrastrar y soltar, pantallas táctiles y teclado (flechas + Enter sobre el tablero; `F` gira el tablero; ← → recorren las jugadas).
- **Interfaz**: perfiles con piezas capturadas y ventaja material, lista de jugadas navegable, girar tablero, deshacer (en modos sin reloj), abandonar con confirmación, exportar PGN y copiar FEN.
- **Experiencia**: 4 temas de tablero, sonido con control de volumen, preferencias guardadas, guardado automático de la partida («Continuar partida») e historial local de partidas.
- **Accesibilidad**: respeta `prefers-reduced-motion`, foco visible y etiquetas para lectores de pantalla.

---

## 📁 Estructura

```
src/
  app/                 Rutas (/ y /partida), layout y estilos globales
  components/
    board/             Tablero, selector de promoción y efectos
    pieces/            Piezas SVG originales
    game/              Pantalla de partida, relojes, motor, diálogos
    landing/           Pantalla de inicio
    settings/          Ajustes
    ui/                Componentes reutilizables
  lib/
    chess/             Reglas, configuración y ejercicios
    engine/            Integración de Stockfish (Web Worker)
public/
  stockfish/           Stockfish 19 «lite single-thread» (JS + WASM)
  sounds/              Efectos de sonido
```

---

## 📜 Licencias

- Código, piezas, logotipo y sonidos de REGNUM: originales de este proyecto.
- **Stockfish** se distribuye bajo **GPLv3** (texto completo en `public/stockfish/COPYING.txt`). Compilación WebAssembly de [stockfish.js](https://github.com/nmrugg/stockfish.js) (v19.0.2); código fuente del motor en [official-stockfish/Stockfish](https://github.com/official-stockfish/Stockfish).
- Tipografías **Cinzel** e **Inter** bajo SIL Open Font License (`src/fonts/`).
