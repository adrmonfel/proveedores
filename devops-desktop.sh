#!/usr/bin/env bash
# Arranca y para la aplicación de este worktree. En Windows, desde Git Bash.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1

ESPERA_MAXIMA=120

uso() {
  cat <<'FIN'
Uso: ./devops-desktop.sh <orden>

  deploy      Compila y arranca la aplicación
  undeploy    Para la aplicación. Los datos se quedan
  status      Dice si están arrancados los tres servidores
  log         Muestra las últimas líneas del log del backend
  delete-db   Borra la base de datos de este worktree
FIN
}

fallar() {
  echo "$1" >&2
  exit 1
}

# ---------- Configuración ----------

# En la rama de un issue, cada worktree tiene sus puertos. Un .env que ya existe no se toca.
crear_env() {
  [ -e .env ] && return
  local rama numero
  rama=$(git branch --show-current)
  [[ $rama =~ ^issue_([0-9]+)_ ]] || return 0
  numero=$((10#${BASH_REMATCH[1]}))
  cat > .env <<FIN
DB_PORT=$((33100 + numero))
BACKEND_PORT=$((8100 + numero))
FRONTEND_PORT=$((4200 + numero))
FIN
  echo "Creado el .env con los puertos del issue $numero"
}

# Exporta las variables: el proxy de ng serve y el backend no leen el .env por su cuenta.
cargar_env() {
  set -a
  # Sin los \r que deja un editor de Windows, que acabarían dentro del número de puerto
  [ -f .env ] && source <(tr -d '\r' < .env)
  DB_PORT=${DB_PORT:-3306}
  BACKEND_PORT=${BACKEND_PORT:-8080}
  FRONTEND_PORT=${FRONTEND_PORT:-4200}
  set +a
  URL_BACKEND="http://localhost:$BACKEND_PORT/api/comunidades"
  URL_FRONTEND="http://localhost:$FRONTEND_PORT"
}

# ---------- Comprobaciones ----------

exigir_docker() {
  docker ps > /dev/null 2>&1 || fallar "Docker no está arrancado: ábrelo y vuelve a lanzar $1"
}

responde() {
  curl -fs --max-time 5 -o /dev/null "$1"
}

db_lista() {
  [ "$(docker compose ps db --format '{{.Health}}' 2> /dev/null)" = healthy ]
}

# Espera a que responda la URL. Deja de esperar si el proceso ya ha muerto.
esperar() {
  local url=$1 pid=$2 limite=$3
  until responde "$url"; do
    kill -0 "$pid" 2> /dev/null || return 1
    [ "$SECONDS" -lt "$limite" ] || return 1
    sleep 1
  done
}

# ---------- Parar por puerto ----------

es_windows() {
  [[ $(uname) == MINGW* || $(uname) == MSYS* ]]
}

pids_del_puerto() {
  if es_windows; then
    netstat -ano | tr -d '\r' |
      awk -v puerto=":$1\$" '$1 == "TCP" && $2 ~ puerto && $4 == "LISTENING" { print $5 }' | sort -u
  else
    lsof -ti "tcp:$1" -sTCP:LISTEN
  fi
}

# Para lo que escucha en el puerto. No vale el PID de $!: npx lanza npm, y npm lanza ng serve.
parar_puerto() {
  local puerto=$1 programa=$2 pid nombre
  for pid in $(pids_del_puerto "$puerto"); do
    if es_windows; then
      # Si el puerto lo publica un contenedor, quien escucha es Docker Desktop: no se puede matar
      nombre=$(tasklist //FI "PID eq $pid" //FO CSV //NH | cut -d'"' -f2)
      [ "$nombre" = "$programa.exe" ] ||
        fallar "El puerto $puerto lo usa otro programa ($nombre): ciérralo o cambia el puerto en .env"
      taskkill //PID "$pid" //T //F > /dev/null 2>&1
    else
      kill "$pid"
    fi
  done
  local limite=$((SECONDS + 15))
  while [ -n "$(pids_del_puerto "$puerto")" ]; do
    [ "$SECONDS" -lt "$limite" ] || fallar "No se ha podido parar lo que escucha en el puerto $puerto"
    sleep 1
  done
}

parar_servidores() {
  parar_puerto "$FRONTEND_PORT" node
  parar_puerto "$BACKEND_PORT" java
}

# ---------- Órdenes ----------

deploy() {
  exigir_docker deploy
  crear_env
  cargar_env
  parar_servidores

  echo "Arrancando la base de datos..."
  mkdir -p tmp/db
  docker compose up -d --wait || fallar "La base de datos no arranca: docker compose logs db"

  echo "Compilando el backend..."
  (cd backend && ./mvnw clean package) ||
    fallar "El backend no compila o falla un test: mira los errores de arriba"

  if [ ! -d frontend/node_modules ]; then
    echo "Instalando los paquetes del frontend..."
    (cd frontend && npm ci) ||
      fallar "No se pueden instalar los paquetes del frontend: mira los errores de arriba"
  fi

  if [ ! -d tests/node_modules ]; then
    echo "Instalando los paquetes de los tests..."
    (cd tests && npm ci) ||
      fallar "No se pueden instalar los paquetes de los tests: mira los errores de arriba"
  fi

  echo "Generando los tipos del contrato..."
  (cd frontend && npm run api:tipos) ||
    fallar "No se pueden generar los tipos del contrato: mira los errores de arriba. Si falta openapi-typescript, lanza npm ci en frontend/"

  echo "Arrancando el backend y el frontend..."
  local pid_back pid_front limite
  nohup java -jar backend/target/proveedores-*.jar "--PORT=$BACKEND_PORT" "--DB_PORT=$DB_PORT" \
    > tmp/back.log 2>&1 < /dev/null &
  pid_back=$!
  (cd frontend && exec nohup npx ng serve --port "$FRONTEND_PORT") > tmp/front.log 2>&1 < /dev/null &
  pid_front=$!

  limite=$((SECONDS + ESPERA_MAXIMA))
  esperar "$URL_BACKEND" "$pid_back" "$limite" ||
    fallar "El backend no arranca: ./devops-desktop.sh log"
  esperar "$URL_FRONTEND" "$pid_front" "$limite" ||
    fallar "El frontend no arranca: mira tmp/front.log"

  echo "Aplicación en $URL_FRONTEND"
}

undeploy() {
  exigir_docker undeploy
  cargar_env
  parar_servidores
  docker compose down || fallar "No se ha podido parar la base de datos: mira los errores de arriba"
  echo "Aplicación parada. Los datos siguen en tmp/db"
}

status() {
  cargar_env
  local todo=si
  linea() {
    if "${@:2}"; then echo "✓ $1"; else echo "✗ $1"; todo=no; fi
  }
  linea "Base de datos (puerto $DB_PORT)" db_lista
  linea "Backend (puerto $BACKEND_PORT)" responde "$URL_BACKEND"
  linea "Frontend (puerto $FRONTEND_PORT)" responde "$URL_FRONTEND"
  [ "$todo" = no ] || echo "Aplicación en $URL_FRONTEND"
}

log() {
  [ -f tmp/back.log ] || fallar "No hay log: la aplicación no se ha arrancado en este worktree"
  tail -n 100 tmp/back.log
}

delete_db() {
  exigir_docker delete-db
  cargar_env
  local contenedor
  contenedor=$(docker compose ps -aq db) || fallar "No se puede consultar la base de datos: mira los errores de arriba"
  [ -z "$contenedor" ] ||
    fallar "La base de datos está arrancada: ./devops-desktop.sh undeploy y vuelve a lanzar delete-db"

  if [ -d tmp/db ]; then
    # Desde un contenedor: en Linux los ficheros son del usuario de MariaDB y rm daría «Permiso denegado».
    # MSYS_NO_PATHCONV: sin él, Git Bash puede convertir /var/lib/mysql en una ruta de Windows.
    MSYS_NO_PATHCONV=1 docker compose run --rm --entrypoint find db /var/lib/mysql -mindepth 1 -delete ||
      fallar "No se ha podido borrar la base de datos: mira los errores de arriba"
    docker compose down # quita la red que ha creado run
  fi
  echo "Base de datos borrada: el próximo deploy la crea con los datos de prueba"
}

case "${1:-}" in
  deploy) deploy ;;
  undeploy) undeploy ;;
  status) status ;;
  log) log ;;
  delete-db) delete_db ;;
  *)
    [ -z "${1:-}" ] || echo "No existe la orden «$1»" >&2
    uso >&2
    exit 1
    ;;
esac
