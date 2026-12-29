# Próximos juegos de Arcade Vault

Lo mantiene el agente `game-planner`. Puedes mover entradas entre secciones a mano: el agente respeta los cambios.

Última actualización: 29/12/2026

## Siguiente

- [ ] **INVASORES** (`invasores`) · SHOOTER · green · esfuerzo medio · sugerido 29/12/2026 · revisado 29/12/2026
  - Por qué encaja: puntaje, vidas y oleadas (nivel) caben en el HUD actual; el puntaje premia puntería y rapidez; ya existe `.cover-invaders`.
  - Riesgo: es el segundo SHOOTER; debe sentirse distinto de ASTEROIDES (formación que baja, un disparo a la vez, escudos que se desgastan).
  - Siguiente paso: `/add-game Invasores`

## Pendientes

- [ ] **GLOTÓN** (`gloton`) · ARCADE · yellow · esfuerzo alto · sugerido 29/12/2026 · revisado 29/12/2026
  - Por qué encaja: persecución en laberinto, una mecánica que falta; usa puntaje, vidas y nivel; ya existe `.cover-glot`.
  - Riesgo: la IA de los cuatro fantasmas y el laberinto son lo más costoso; un laberinto vertical no encaja en el canvas 4:3.
  - Siguiente paso: `/add-game Glotón`
- [ ] **DUELO PIXEL** (`duelo-pixel`) · VERSUS · cyan · esfuerzo bajo · sugerido 29/12/2026 · revisado 29/12/2026
  - Por qué encaja: estrena la categoría VERSUS, hoy vacía; ya existe `.cover-duelo`.
  - Riesgo: el marcador clásico de Pong no sirve para un ranking; necesita un modo supervivencia contra la CPU con puntaje acumulado. Se parece en el rebote a ARKANOID.
  - Siguiente paso: `/add-game Duelo Pixel`
- [ ] **ESTELAS** (`estelas`) · VERSUS · cyan · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Tron; encierras al rival de la CPU con el muro de tu moto. Muy buena identidad neón y partidas rápidas.
  - Riesgo: se parece a SNAKE en el movimiento; la CPU no debe ser perfecta ni suicida.
  - Siguiente paso: `/add-game Estelas`
- [ ] **BURBUJAS** (`burbujas`) · PUZZLE · magenta · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Puzzle Bobble; lanzas burbujas para juntar tres o más del mismo color mientras baja el techo. Muy competitivo y rejugable.
  - Riesgo: la rejilla hexagonal y la detección de grupos sueltos.
  - Siguiente paso: `/add-game Burbujas`
- [ ] **CIEMPIÉS** (`ciempies`) · SHOOTER · green · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Centipede; disparas a un ciempiés que baja entre hongos y se divide. Muy competitivo y cabe en el HUD actual.
  - Riesgo: la división y el giro de los segmentos; no debe confundirse visualmente con SNAKE.
  - Siguiente paso: `/add-game Ciempiés`
- [ ] **VÓRTICE** (`vortice`) · SHOOTER · magenta · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Tempest; recorres el borde de un túnel y disparas hacia el fondo. Muy competitivo y con gran identidad neón.
  - Riesgo: la legibilidad de la falsa perspectiva.
  - Siguiente paso: `/add-game Vórtice`
- [ ] **CERCO** (`cerco`) · ARCADE · cyan · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Qix; trazas líneas para encerrar territorio sin que te toquen. Mecánica ausente del catálogo y cabe en el HUD actual.
  - Riesgo: el cálculo del área cerrada.
  - Siguiente paso: `/add-game Cerco`
- [ ] **TUBERÍAS** (`tuberias`) · PUZZLE · green · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Pipe Mania; colocas tubos antes de que llegue el fluido. Mecánica ausente del catálogo y cabe en el HUD actual.
  - Riesgo: que la suerte de la cola no decida la partida.
  - Siguiente paso: `/add-game Tuberías`
- [ ] **FUSIÓN** (`fusion`) · PUZZLE · yellow · esfuerzo bajo · sugerido 29/12/2026
  - Por qué encaja: tipo 2048; deslizas y fusionas fichas iguales. Poco esfuerzo y muy rejugable.
  - Riesgo: sin límite de tiempo, el ranking premia la paciencia.
  - Siguiente paso: `/add-game Fusión`
- [ ] **ECO** (`eco`) · PUZZLE · yellow · esfuerzo bajo · sugerido 29/12/2026
  - Por qué encaja: tipo Simon; repites secuencias de luces cada vez más largas. Estrena la memoria como mecánica, con poco esfuerzo.
  - Riesgo: se puede hacer trampa anotando; conviene un límite por paso.
  - Siguiente paso: `/add-game Eco`
- [ ] **ALUNIZAJE** (`alunizaje`) · ARCADE · cyan · esfuerzo bajo · sugerido 29/12/2026
  - Por qué encaja: tipo Lunar Lander; aterrizas controlando rotación y empuje con poco combustible. Muy buena identidad y poco esfuerzo.
  - Riesgo: control parecido a ASTEROIDES; combustible y velocidad van dibujados en el canvas.
  - Siguiente paso: `/add-game Alunizaje`
- [ ] **ANTIMISIL** (`antimisil`) · SHOOTER · yellow · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Missile Command; interceptas misiles para salvar ciudades. Muy buena identidad arcade.
  - Riesgo: definir si «Vidas» son las ciudades; la munición va dibujada en el canvas.
  - Siguiente paso: `/add-game Antimisil`
- [ ] **EMPUJÓN** (`empujon`) · VERSUS · magenta · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Motos (Namco); embistes para sacar al rival de una plataforma que se encoge. Mecánica ausente del catálogo y cabe en el HUD actual.
  - Riesgo: afinar la inercia y los choques; es un clásico poco conocido.
  - Siguiente paso: `/add-game Empujón`
- [ ] **ENJAMBRE** (`enjambre`) · SHOOTER · magenta · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Robotron: 2084; te mueves y apuntas por separado entre oleadas de robots. Muy competitivo y cabe en el HUD actual.
  - Riesgo: equilibrar la dificultad; exige teclado y mouse.
  - Siguiente paso: `/add-game Enjambre`
- [ ] **SALTACUBOS** (`saltacubos`) · ARCADE · yellow · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Q\*bert; pintas una pirámide de cubos saltando en diagonal. Muy buena identidad y cabe en el HUD actual.
  - Riesgo: los controles diagonales pueden confundir.
  - Siguiente paso: `/add-game Saltacubos`
- [ ] **RANARIA** (`ranaria`) · ARCADE · green · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Frogger; cruzas la carretera y el río a tiempo. Cabe en el HUD actual y ya existe `.cover-rana`.
  - Riesgo: el ajuste de dificultad; el tiempo va dibujado en el canvas.
  - Siguiente paso: `/add-game Ranaria`
- [ ] **RING NEÓN** (`ring-neon`) · VERSUS · magenta · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Boxing (Atari 2600); boxeas visto desde arriba. Mecánica ausente del catálogo.
  - Riesgo: evitar el puntaje inflado con asaltos cortos y una CPU que contraataque.
  - Siguiente paso: `/add-game Ring Neón`
- [ ] **ARTILLERÍA** (`artilleria`) · VERSUS · yellow · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Gorillas / Artillery Duel; ajustas ángulo y potencia por turnos según el viento. Mecánica ausente del catálogo.
  - Riesgo: ritmo lento y terreno destructible costoso.
  - Siguiente paso: `/add-game Artillería`
- [ ] **GEMAS** (`gemas`) · PUZZLE · cyan · esfuerzo medio · sugerido 29/12/2026
  - Por qué encaja: tipo Bejeweled; intercambias gemas para alinear tres o más contrarreloj. Muy buena identidad visual.
  - Riesgo: el azar de las cascadas; el temporizador va dibujado en el canvas.
  - Siguiente paso: `/add-game Gemas`

## Aprobados

_Nada por ahora._

## Aplazados

_Nada por ahora._

## Implementados

- [x] **ASTEROIDES** (`rocas`) · SHOOTER
- [x] **TETRIS** (`tetris`) · PUZZLE
- [x] **ARKANOID** (`arkanoid`) · ARCADE
- [x] **SNAKE** (`snake`) · ARCADE

## Rechazados

_Nada por ahora._
