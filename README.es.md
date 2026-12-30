<p align="center">
  <img src="docs/brand/tiktok-video-skill_logo_512.png" alt="El logo de tiktok-video-skill: un celular a franjas con voz a los lados y un ojo en la pantalla" width="140">
</p>

<h1 align="center">tiktok-video-skill</h1>

<p align="center">
  <b>Una skill para agentes que hace videos verticales explicativos.</b><br>
  Tu agente escribe el guion; el video sale con narradora, subtítulos palabra por palabra<br>
  y elementos que aparecen justo cuando la voz los nombra.
</p>

<p align="center">
  <a href="CHANGELOG.md"><img alt="Version" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FCrisLottz%2Ftiktok-video-skill%2Fmain%2F.claude-plugin%2Fplugin.json&query=%24.version&prefix=v&label=versi%C3%B3n&style=flat-square&color=8C1D33"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/github/license/CrisLottz/tiktok-video-skill?label=licencia&style=flat-square&color=8C1D33"></a>
  <img alt="renderiza: en tu PC, gratis" src="https://img.shields.io/badge/renderiza-en%20tu%20PC%2C%20gratis-8C1D33?style=flat-square">
</p>

<p align="center">
  <a href="https://www.agensi.io/skills/tiktok-style-explainer-video-maker"><img alt="Agensi: publicada" src="https://img.shields.io/badge/Agensi-publicada-8C1D33?style=flat-square"></a>
  <a href="https://www.skills.sh/crislottz/tiktok-video-skill/tiktok-video"><img alt="skills.sh: publicada" src="https://img.shields.io/badge/skills.sh-publicada-8C1D33?style=flat-square"></a>
  <a href="https://www.aitmpl.com/component/skills/video/tiktok-video"><img alt="aitmpl: publicada" src="https://img.shields.io/badge/aitmpl-publicada-8C1D33?style=flat-square"></a>
  <a href="https://www.skillsdirectory.com/skills/crislottz-tiktok-video"><img alt="Skills Directory: publicada" src="https://img.shields.io/badge/Skills%20Directory-publicada-8C1D33?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://www.remotion.dev"><img alt="Remotion" src="https://img.shields.io/badge/Remotion-2A2E35?style=for-the-badge"></a>
  <a href="https://react.dev"><img alt="React" src="https://img.shields.io/badge/React-2A2E35?style=for-the-badge&logo=react&logoColor=ECE7DC"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-2A2E35?style=for-the-badge&logo=typescript&logoColor=ECE7DC"></a>
  <img alt="WebGL" src="https://img.shields.io/badge/WebGL-2A2E35?style=for-the-badge&logo=webgl&logoColor=ECE7DC">
  <br>
  <a href="https://github.com/rany2/edge-tts"><img alt="edge-tts" src="https://img.shields.io/badge/edge--tts-2A2E35?style=for-the-badge"></a>
  <a href="https://www.python.org"><img alt="Python" src="https://img.shields.io/badge/Python-2A2E35?style=for-the-badge&logo=python&logoColor=ECE7DC"></a>
  <a href="https://nodejs.org"><img alt="Node.js" src="https://img.shields.io/badge/Node.js-2A2E35?style=for-the-badge&logo=nodedotjs&logoColor=ECE7DC"></a>
</p>

<p align="center">
  <a href="#instalación">Instalación</a> ·
  <a href="#uso">Uso</a> ·
  <a href="#cómo-funciona">Cómo funciona</a> ·
  <a href="#bueno-saber">Bueno saber</a> ·
  <a href="CHANGELOG.md">Changelog (en inglés)</a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Español</b>
</p>

Una skill para agentes de IA que convierte una explicación en un **video vertical estilo TikTok**: una narradora con voz neural, subtítulos palabra por palabra, y tarjetas, números, barras y líneas de tiempo que aparecen justo en la palabra que dice la voz. Todo se renderiza en tu computadora con [Remotion](https://www.remotion.dev/), y además sale una copia lo bastante liviana para mandarla por WhatsApp.

Le pides a tu agente «explícale nuestro plan de mudanza en un TikTok» o «haz un video de un minuto sobre por qué P@ssw0rd! es una mala contraseña». Escribe el guion, te lo enseña, arma un `video.json`, revisa una foto de cada escena y renderiza.

<p align="center">
  <a href="https://github.com/CrisLottz/tiktok-video-skill/releases/download/demo-v1/demo_passwords_es.mp4"><img src="docs/es/demo.gif" width="200" alt="Vista previa animada: el gancho y el número de filtraciones apareciendo"></a>
  <img src="docs/es/scene3.jpg" width="200" alt="Tarjetas que aparecen cuando la narradora las nombra">
  <img src="docs/es/scene4.jpg" width="200" alt="Dos barras que comparan el tiempo para descifrar cada contraseña">
  <img src="docs/es/scene5.jpg" width="200" alt="Línea de tiempo con los tres pasos">
</p>

<p align="center"><b><a href="https://github.com/CrisLottz/tiktok-video-skill/releases/download/demo-v1/demo_passwords_es.mp4">▶ Mira la demo con sonido</a></b> (50 s, MP4)<br><sub>Hecha con <a href="skills/tiktok-video/examples/demo_passwords_es.json"><code>examples/demo_passwords_es.json</code></a>: voz <code>es-MX-DaliaNeural</code>, música del ánimo <code>tech</code>.</sub></p>

## Por qué retiene la atención

- **Gancho en la primera frase**, y una barra de progreso arriba para que se vea que es corto.
- **Subtítulos en grupos de hasta 4 palabras**, cortados en la puntuación, con la palabra que se está diciendo resaltada. Mucha gente lo ve sin sonido.
- **Lo visual sincronizado con la voz:** cada elemento tiene una palabra `at` y aparece en el momento en que la voz la dice. El motor comprueba que esa palabra de verdad se diga antes de renderizar.
- **Una idea por escena**, de 6 a 10 escenas, de 45 a 160 s en total.
- **Movimiento y sonido:** el contenido entra con un barrido con desenfoque de movimiento, cada escena se acerca despacio, y cada elemento cae con un sonido suave sintetizado (pop, tic, golpe, whoosh) mezclado muy por debajo de la voz.
- **Efectos de escena para videos que se sienten, no solo se leen:** shaders WebGL y capas dibujados en la GPU (geometría con los ojos cerrados, una figura que se disuelve, un túnel rojo de pánico, oscuridad, una luz que se enciende) y un latido que se oye, con un monitor de ECG que marca cada latido, también los que se adelantan.
- **Música de fondo según el tema,** bajo la voz y subiendo un poco en las pausas. Son grabaciones reales y de uso libre: clásica de dominio público y lo-fi CC0, más una colección `meme` con las canciones de siempre de los reels para videos irónicos. Tú eliges el ánimo (o el agente lo elige según el tema); el volumen se ajusta midiendo la pista y la voz.

## Cómo funciona

```
video.json ──► tts.py (edge-tts) ──► audio por escena + tiempo de cada palabra
                                          │
                                          ▼
              motor Remotion (React) ──► una foto por escena para revisar ──► render completo
                                                                                    │
                                                                                    ▼
                                                    MP4 maestro (TikTok/IG/YouTube) + copia para WhatsApp ≤ 16 MB
```

- **Sin código por video.** Un video es un archivo JSON: lo que dice la narradora en cada escena y los elementos que se muestran. Elementos disponibles: encabezado, título, tarjeta, chip, sello, número grande, barra, progreso, paso de línea de tiempo, bandera en CSS, libreta, emoji, imagen, nota, fila, monitor cardíaco y reloj, más efectos de escena ([catálogo completo](skills/tiktok-video/reference/elements.md), en inglés).
- **Incremental.** Solo se vuelven a sintetizar las escenas cuyo texto, voz o velocidad cambiaron.
- **No te satura la máquina.** Renderiza con 2 hilos: unos 3 minutos de render por minuto de video en un CPU de escritorio de 6 núcleos.

```json
{
  "voice": "es-MX-DaliaNeural",
  "brand": "Seguridad, explicada",
  "music": {"mood": "tech"},
  "scenes": [
    {
      "say": "Ocho símbolos al azar caen en unas diecisiete horas. Cinco palabras al azar aguantan unos nueve años.",
      "items": [
        {"type": "heading", "text": "La longitud gana"},
        {"type": "bar", "label": "8 símbolos al azar", "value": "≈ 17 horas", "pct": 30, "color": "red", "at": "ocho"},
        {"type": "bar", "label": "5 palabras al azar", "value": "≈ 9 años", "pct": 96, "color": "green", "at": "cinco"}
      ]
    }
  ]
}
```

## Instalación

Requisitos:
- [Node.js](https://nodejs.org/) 18+ y Python 3.10+ en el `PATH`.
- Internet, para las voces y para descargar cada pista de música la primera vez.
- Probado en Windows 11; Linux y macOS usan el mismo código.

**Como plugin de Claude Code:**

```
/plugin marketplace add CrisLottz/tiktok-video-skill
/plugin install tiktok-video@tiktok-video-skill
```

**Con la [CLI de skills](https://skills.sh)**, para otros agentes que leen skills `SKILL.md`:

```
npx skills add CrisLottz/tiktok-video-skill
```

**O a mano.** Clona el repo y enlaza `skills/tiktok-video` en la carpeta de skills de tu agente, por ejemplo `~/.claude/skills/tiktok-video` (en Windows, un junction: `New-Item -ItemType Junction`).

**La primera ejecución se instala sola** (`make.py setup`, ~3 min). Todo va a `%LOCALAPPDATA%\tiktok-video` (Windows) o `~/.local/share/tiktok-video`, nunca al repo.

### Qué instala, qué envía y qué descarga

- **Instala, una sola vez:**
  - un entorno virtual de Python con `edge-tts` 7.4.2 y `mutagen` 1.48.1, desde PyPI;
  - el motor de Remotion desde npm, con `npm ci`, o sea exactamente las versiones de [`engine/package-lock.json`](skills/tiktok-video/engine/package-lock.json);
  - Chrome Headless Shell, que Remotion descarga la primera vez que renderiza.
- **Envía:** el texto de la narración al servicio de lectura en voz alta de Microsoft (edge-tts), para generar la voz. `make.py` no envía nada más: no tiene telemetría ni necesita claves de API o cuentas.
- **Descarga:** cada pista de música del [release `music-v1`](https://github.com/CrisLottz/tiktok-video-skill/releases/tag/music-v1) de este repo la primera vez que un video la usa (o todas de una vez con `make.py music fetch`), verificada con el SHA-256 de [`music/catalog.json`](skills/tiktok-video/music/catalog.json).
- **Escribe:** tus videos en `projects_dir` (por defecto `~/Videos/tiktok-video/`), fuera del repo.

## Uso

Pídele a tu agente un video estilo TikTok sobre lo que sea. Te preguntará qué voz usar (mira el [catálogo de voces](skills/tiktok-video/reference/voices.md)) y te enseñará el guion antes de generar. Las voces en español incluyen acentos de México, España, Colombia, Argentina, Nicaragua y más.

También puedes manejarlo tú:

```
python skills/tiktok-video/scripts/make.py new mi_tema         # carpeta del proyecto + video.json de base
python skills/tiktok-video/scripts/make.py voices mi_tema es-MX-DaliaNeural,es-ES-AlvaroNeural
python skills/tiktok-video/scripts/make.py preview mi_tema     # audio + revisión de cues + una foto por escena
python skills/tiktok-video/scripts/make.py studio mi_tema      # vista previa en vivo en el navegador mientras editas
python skills/tiktok-video/scripts/make.py draft mi_tema       # video rápido a la mitad de tamaño
python skills/tiktok-video/scripts/make.py render mi_tema      # maestro + copia para WhatsApp + portada
```

Preferencias (`make.py config <clave> <valor>`):

| Clave | Qué hace | Por defecto |
|---|---|---|
| `projects_dir` | Dónde van los proyectos | `~/Videos/tiktok-video` |
| `narrator` | Quién es la narradora («la asistente de Alex») | narradora neutral |
| `voices` | Voces que se ofrecen primero | Dalia, Jorge, Álvaro |
| `music_dir` | La biblioteca de música, una carpeta por ánimo o colección | `<carpeta de datos>/music` |

### Vista previa mientras editas

- **`make.py studio mi_tema`** abre [Remotion Studio](https://www.remotion.dev/docs/studio), una app web que corre en tu computadora, en tu navegador en `http://localhost:3000`.
  - Reproduce, avanza cuadro por cuadro, y mira el video y la portada.
  - Cada vez que guardas `video.json`, solo las escenas que cambiaron reciben voz nueva, y la vista previa se actualiza sola.
  - También imprime una dirección para un celular o tablet en la misma red Wi-Fi.
  - No es una plataforma ni una subida: de tu máquina solo sale el texto de la narración que va al servicio de voz.
- **`make.py draft mi_tema`** renderiza un video a la mitad de tamaño (540×960) en un tercio del tiempo de un render completo. Úsalo para revisar el ritmo y el sonido en el celular donde lo vas a ver.

### Avatar narrador (opcional)

`"avatar": true` agrega un robotito con cara de pantalla debajo de los subtítulos.
- Su boca sigue la narración: el audio de cada escena se analiza cuadro por cuadro y se calibra al volumen de esa escena, así que se cierra entre sílabas y en las pausas.
- Parpadea y se mece, sin cortes entre escenas.
- Viene apagado: la mayoría de las explicaciones se ven mejor sin él.
- En TikTok, el texto de la descripción puede tapar la parte de abajo, donde va.

### Portada

Cada render también escribe `out/<slug>_cover.jpg` (y `.png`): la escena 1 completa, centrada, sin subtítulos. Súbela como portada donde la plataforma lo permita (en Instagram Reels puedes elegir una portada de tu galería).

Donde no se puede subir, el primer cuadro del video hace de portada. Los elementos de la escena 1 sin `at` ya están en su sitio en el cuadro 0, sin animación. Ese cuadro es lo que WhatsApp muestra en el chat antes de reproducir el video, y lo que una plataforma elige si tú no eliges portada.

### Música de fondo

Grabaciones reales y de uso libre, por ánimo. Sin música de IA ni música de stock corporativa.

| Ánimo | Qué tiene | Para |
|---|---|---|
| `chill` | lo-fi tranquilo, el Aria de las *Goldberg* de Bach, un vals suave de Chopin | planes, guías (por defecto) |
| `tech` | lo-fi con pulso constante, el contrapunto de Bach | tecnología, ciencia, tutoriales |
| `emotional` | nocturnos de Chopin, lo-fi triste | temas personales, despedidas, salud |
| `upbeat` | lo-fi alegre, el *Vals del minuto*, la *Italiana* de Mendelssohn | motivación, metas, deporte |
| `mystery` | preludios de Chopin, las estepas de Borodin, lo-fi oscuro | datos curiosos, historia, espacio |
| `meme` | las canciones de siempre de los reels: *Monkeys Spinning Monkeys*, *Sneaky Snitch*, *Investigations*, la música de ascensor, *En la gruta del rey de la montaña*, phonk… | videos irónicos o parodias, solo si lo pides |

```
python skills/tiktok-video/scripts/make.py music                 # ánimos y colecciones, cuántas pistas tiene cada uno
python skills/tiktok-video/scripts/make.py music meme            # las pistas de uno, con el chiste que le queda a cada una
python skills/tiktok-video/scripts/make.py music fetch           # descarga todo el catálogo ya (~85 MB)
python skills/tiktok-video/scripts/make.py music add chill ~/Downloads/pista.mp3
python skills/tiktok-video/scripts/make.py music add ost_de_mi_juego ~/Music/ost/*.mp3 --copyrighted
```

- **Dónde están los archivos:** fuera de git. Son archivos adjuntos del [release `music-v1`](https://github.com/CrisLottz/tiktok-video-skill/releases/tag/music-v1) del repo, listados en [`music/catalog.json`](skills/tiktok-video/music/catalog.json). `make.py` descarga una pista la primera vez que un video la usa (2–3 MB, comprobada contra su SHA-256).
- **Procesado:** cada pista se recorta a 150 s como máximo y se normaliza en volumen (-18 LUFS, rango de sonoridad 7 LU), para que un crescendo no tape a la narradora. Después el nivel bajo la voz se ajusta en cada video.
- **Elegir una pista:** el mismo proyecto siempre recibe la misma pista de su ánimo. Pon `"track"` en `video.json` con un id o parte de un nombre para elegir una.
- **Tus propias pistas:** agrégalas a un ánimo, o crea una colección tuya que solo se usa cuando la pides por nombre. Márcala `--copyrighted` (por ejemplo, la banda sonora de un juego que tienes) y cada render te avisa que el video puede ser silenciado o reclamado si lo publicas.

**Licencias.** Que el compositor haya muerto no basta: una obra de Chopin es de dominio público, pero cada *grabación* tiene sus propios derechos, y una grabación cualquiera todavía puede hacer que te reclamen el video. Estas grabaciones se liberaron para uso libre:

| Fuente | Para | Licencia | Hay que dar crédito |
|---|---|---|---|
| Grabaciones de [Musopen](https://musopen.org) en [Internet Archive](https://archive.org/details/MusopenCollectionAsFlac) | clásica | Public Domain Mark 1.0 / CC0 1.0 | no |
| [HoliznaCC0](https://freemusicarchive.org/music/holiznacc0/), *Public Domain Lofi* y phonk | lo-fi, phonk | CC0 1.0 | no |
| [Kevin MacLeod](https://incompetech.com) | casi todo `meme` | CC BY 4.0 | **sí** |

Con una pista CC BY, `render` escribe el crédito en `out/<slug>_credits.txt`: pégalo en la descripción de la publicación. Fuentes pista por pista: [`music/CREDITS.md`](skills/tiktok-video/music/CREDITS.md).

## Bueno saber

- **Voces:** [edge-tts](https://github.com/rany2/edge-tts) usa el servicio de lectura en voz alta de Microsoft Edge. Es gratis y no necesita clave, pero el texto de la narración se envía a Microsoft, y no es una API oficial. Para trabajo comercial, considera un TTS con licencia.
- **Licencia de Remotion:** Remotion es gratis para personas, organizaciones sin fines de lucro y empresas de hasta 3 empleados. Las empresas más grandes necesitan una [licencia de empresa de Remotion](https://www.remotion.dev/license).
- **Los emojis de banderas** se ven como letras en Windows, así que las banderas se dibujan con CSS (elemento `flag`).
- **Hoja de ruta:** mira los [issues](https://github.com/CrisLottz/tiktok-video-skill/issues). Lo próximo: narrar con tu propia voz grabada.

## Más proyectos

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/app-walkthrough-skill"><img src="https://raw.githubusercontent.com/CrisLottz/app-walkthrough-skill/main/docs/brand/app-walkthrough-skill_social_preview.jpg" alt="App Walkthrough Skill"></a><br>
      <a href="https://github.com/CrisLottz/app-walkthrough-skill"><b>App Walkthrough Skill</b></a><br>
      Tu agente de IA graba un video demo narrado de tu app web.
    </td>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/homo-discens/blob/main/README.es.md"><img src="https://raw.githubusercontent.com/CrisLottz/homo-discens/main/docs/brand/homo-discens_social_preview.jpg" alt="Homo Discens"></a><br>
      <a href="https://github.com/CrisLottz/homo-discens/blob/main/README.es.md"><b>Homo Discens</b></a><br>
      Responde unas veinte preguntas y mira todo lo que sabes crecer de un cuerpo humano.
    </td>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/vaultscapes"><img src="https://raw.githubusercontent.com/CrisLottz/vaultscapes/main/docs/brand/vaultscapes_social_preview.jpg" alt="Vaultscapes"></a><br>
      <a href="https://github.com/CrisLottz/vaultscapes"><b>Vaultscapes</b></a><br>
      Tu vault de Obsidian como galaxia, cerebro o cuadro sinóptico.
    </td>
  </tr>
</table>

## Licencia

MIT © CrisLottz
