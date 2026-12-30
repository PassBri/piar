-- PIAR: tablas para MariaDB 10.5 o superior (Hostinger).
-- Reúne schema.sql y migrations.sql, que son para PostgreSQL. Se ejecuta en cada arranque:
-- no borra nada. Un cambio de tablas va en los dos: aquí en el CREATE, y además al final
-- como ALTER TABLE … ADD COLUMN IF NOT EXISTS para las bases que ya existen.

CREATE TABLE IF NOT EXISTS departamento (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nombre      VARCHAR(120) NOT NULL UNIQUE,
    codigo_dane VARCHAR(10)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS municipio (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    departamento_id INT NOT NULL REFERENCES departamento(id) ON DELETE CASCADE,
    nombre          VARCHAR(120) NOT NULL,
    codigo_dane     VARCHAR(10),
    lat             NUMERIC(9,6),
    lng             NUMERIC(9,6),
    UNIQUE (departamento_id, nombre),
    INDEX idx_municipio_departamento (departamento_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS institucion (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    municipio_id INT REFERENCES municipio(id) ON DELETE SET NULL,
    nombre       VARCHAR(200) NOT NULL,
    sede         VARCHAR(200),
    codigo_dane  VARCHAR(20),
    num_periodos SMALLINT NOT NULL DEFAULT 3 CHECK (num_periodos BETWEEN 1 AND 4),
    usa_promocion BOOLEAN NOT NULL DEFAULT TRUE,
    nit          VARCHAR(30),
    logo         LONGTEXT,
    creado_en    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_institucion_municipio (municipio_id),
    sistema_evaluacion VARCHAR(20) NOT NULL DEFAULT 'cualitativo'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS curso (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    institucion_id INT NOT NULL REFERENCES institucion(id) ON DELETE CASCADE,
    sede           VARCHAR(160) NOT NULL DEFAULT 'Principal',
    jornada        VARCHAR(40)  NOT NULL DEFAULT 'Única',
    grado          VARCHAR(40)  NOT NULL,
    grupo          VARCHAR(20)  NOT NULL DEFAULT 'A',
    creado_en      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE (institucion_id, sede, jornada, grado, grupo),
    INDEX idx_curso_institucion (institucion_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS usuario (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    institucion_id INT REFERENCES institucion(id) ON DELETE SET NULL,
    nombres        VARCHAR(160) NOT NULL,
    correo         VARCHAR(160) COLLATE utf8mb4_bin NOT NULL UNIQUE,
    clave_hash     VARCHAR(255) NOT NULL,
    rol            ENUM('superadmin','rector','coordinador','psicoorientador','docente','padre','administrador')  NOT NULL,
    activo         BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_usuario_rol (rol)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS area (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    institucion_id INT REFERENCES institucion(id) ON DELETE CASCADE,
    nombre         VARCHAR(120) NOT NULL,
    secciones JSON NOT NULL DEFAULT '[]',
    UNIQUE area_inst_nombre_uniq (institucion_id, nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS estudiante (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    institucion_id   INT NOT NULL REFERENCES institucion(id) ON DELETE CASCADE,
    documento_tipo   VARCHAR(20),
    documento_numero VARCHAR(40),
    nombres          VARCHAR(200) NOT NULL,
    fecha_nacimiento DATE,
    grado            VARCHAR(40),
    curso_id         INT REFERENCES curso(id) ON DELETE SET NULL,
    foto             LONGTEXT,
    reservado        BOOLEAN NOT NULL DEFAULT FALSE,
    identificacion   JSON NOT NULL DEFAULT '{}',
    entorno_personal JSON NOT NULL DEFAULT '{}',
    entorno_salud    JSON NOT NULL DEFAULT '{}',
    entorno_hogar    JSON NOT NULL DEFAULT '{}',
    entorno_educativo JSON NOT NULL DEFAULT '{}',
    acudiente_id     INT REFERENCES usuario(id) ON DELETE SET NULL,
    creado_por       INT REFERENCES usuario(id) ON DELETE SET NULL,
    creado_en        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE (institucion_id, documento_numero),
    INDEX idx_estudiante_institucion (institucion_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS piar (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT NOT NULL REFERENCES estudiante(id) ON DELETE CASCADE,
    periodo       VARCHAR(20) NOT NULL,
    valoracion    LONGTEXT,
    aspectos_generales LONGTEXT,
    recomendaciones_pmi JSON NOT NULL DEFAULT '{}',
    pmi           LONGTEXT,
    grado         VARCHAR(40),
    director_grupo VARCHAR(200),
    fecha_elaboracion DATE,
    estado        ENUM('borrador','vigente','cerrado') NOT NULL DEFAULT 'borrador',
    creado_por    INT REFERENCES usuario(id) ON DELETE SET NULL,
    creado_en     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    actualizado_en DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_piar_estudiante (estudiante_id),
    caracteristicas JSON NOT NULL DEFAULT '{}'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ajuste_razonable (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    piar_id     INT NOT NULL REFERENCES piar(id) ON DELETE CASCADE,
    area_id     INT REFERENCES area(id) ON DELETE SET NULL,
    periodo     SMALLINT NOT NULL DEFAULT 1 CHECK (periodo BETWEEN 1 AND 5),
    objetivo    LONGTEXT,
    barrera     LONGTEXT NOT NULL,
    tipo        ENUM('actividades','materiales','espacios','comunicacion','apoyos_humanos','tecnologias') NOT NULL,
    descripcion LONGTEXT NOT NULL,
    apoyo       LONGTEXT,
    intensidad  ENUM('generalizado','extenso','limitado','intermitente') DEFAULT 'intermitente',
    evaluacion  LONGTEXT,
    retirado    BOOLEAN NOT NULL DEFAULT FALSE,
    justificacion_retiro LONGTEXT,
    creado_en   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_ajuste_piar (piar_id),
    desempeno LONGTEXT,
    creado_por INT REFERENCES usuario(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS acta_acuerdo (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    piar_id       INT NOT NULL UNIQUE REFERENCES piar(id) ON DELETE CASCADE,
    compromisos_familia    LONGTEXT,
    compromisos_institucion LONGTEXT,
    actividades_casa       LONGTEXT,
    firmada_familia    BOOLEAN NOT NULL DEFAULT FALSE,
    firmada_institucion BOOLEAN NOT NULL DEFAULT FALSE,
    firma_familia_img  LONGTEXT,
    firma_institucion_img LONGTEXT,
    fecha_firma   DATE,
    creado_en     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    nombres_directivos LONGTEXT,
    familia JSON NOT NULL DEFAULT '[]',
    actividades JSON NOT NULL DEFAULT '[]'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seguimiento (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    ajuste_id   INT NOT NULL REFERENCES ajuste_razonable(id) ON DELETE CASCADE,
    fecha       DATE NOT NULL DEFAULT (CURRENT_DATE),
    periodo     VARCHAR(20),
    impacto     LONGTEXT,
    decision    ENUM('mantener','modificar','retirar') NOT NULL DEFAULT 'mantener',
    registrado_por INT REFERENCES usuario(id) ON DELETE SET NULL,
    creado_en   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_seguimiento_ajuste (ajuste_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS valoracion_area (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    piar_id     INT NOT NULL REFERENCES piar(id) ON DELETE CASCADE,
    area_id     INT NOT NULL REFERENCES area(id) ON DELETE CASCADE,
    periodo     SMALLINT NOT NULL CHECK (periodo BETWEEN 1 AND 5),
    desempeno   VARCHAR(20),
    observacion LONGTEXT,
    UNIQUE (piar_id, area_id, periodo),
    INDEX idx_valoracion_piar (piar_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS catalogo_ajuste (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    tipo        ENUM('actividades','materiales','espacios','comunicacion','apoyos_humanos','tecnologias') NOT NULL,
    descripcion LONGTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auditoria (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id     INT REFERENCES usuario(id) ON DELETE SET NULL,
    usuario_nombre VARCHAR(200),
    usuario_rol    ENUM('superadmin','rector','coordinador','psicoorientador','docente','padre','administrador'),
    entidad        VARCHAR(30) NOT NULL,
    entidad_id     INT,
    estudiante_id  INT,
    piar_id        INT,
    accion         VARCHAR(20) NOT NULL,
    descripcion    LONGTEXT,
    creado_en      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_auditoria_estudiante (estudiante_id),
    INDEX idx_auditoria_piar (piar_id),
    INDEX idx_auditoria_fecha (creado_en DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS usuario_curso (
    usuario_id INT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    curso_id   INT NOT NULL REFERENCES curso(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, curso_id),
    INDEX idx_usuario_curso_usuario (usuario_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS autorizacion_datos (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id       INT NOT NULL UNIQUE REFERENCES estudiante(id) ON DELETE CASCADE,
    autoriza            BOOLEAN NOT NULL DEFAULT FALSE,
    nombre_acudiente    VARCHAR(200),
    documento_acudiente VARCHAR(40),
    parentesco          VARCHAR(60),
    fecha               DATE,
    firma_img           LONGTEXT,
    creado_en           DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tamizaje (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id   INT NOT NULL REFERENCES estudiante(id) ON DELETE CASCADE,
    fecha           DATE NOT NULL DEFAULT (CURRENT_DATE),
    aplicado_por    INT REFERENCES usuario(id) ON DELETE SET NULL,
    respuestas      JSON NOT NULL DEFAULT '{}',
    dominios_alerta JSON NOT NULL DEFAULT '[]',
    observaciones   LONGTEXT,
    creado_en       DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_tamizaje_estudiante (estudiante_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS prueba_estado (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT NOT NULL REFERENCES estudiante(id) ON DELETE CASCADE,
    tipo          VARCHAR(60),
    apoyos        JSON NOT NULL DEFAULT '[]',
    otros_apoyos  LONGTEXT,
    observaciones LONGTEXT,
    fecha         DATE DEFAULT (CURRENT_DATE),
    creado_en     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_prueba_estudiante (estudiante_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS promocion (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    piar_id         INT NOT NULL UNIQUE REFERENCES piar(id) ON DELETE CASCADE,
    decision        VARCHAR(30),
    grado_cursado   VARCHAR(40),
    grado_siguiente VARCHAR(40),
    criterios       LONGTEXT,
    observaciones   LONGTEXT,
    fecha           DATE DEFAULT (CURRENT_DATE)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS remision (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT NOT NULL REFERENCES estudiante(id) ON DELETE CASCADE,
    sector        VARCHAR(40),
    entidad       VARCHAR(140),
    motivo        LONGTEXT,
    fecha         DATE DEFAULT (CURRENT_DATE),
    estado        VARCHAR(30) NOT NULL DEFAULT 'enviada',
    respuesta     LONGTEXT,
    creado_por    INT REFERENCES usuario(id) ON DELETE SET NULL,
    creado_en     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_remision_estudiante (estudiante_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS anexo4 (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    piar_id             INT NOT NULL UNIQUE REFERENCES piar(id) ON DELETE CASCADE,
    logros              LONGTEXT,
    recomendaciones     LONGTEXT,
    grado_destino       VARCHAR(60),
    institucion_destino VARCHAR(200),
    apoyos_transicion   LONGTEXT,
    observaciones       LONGTEXT,
    firmada_entrega     BOOLEAN NOT NULL DEFAULT FALSE,
    firma_entrega_img   LONGTEXT,
    firma_recibe_img    LONGTEXT,
    fecha               DATE,
    creado_en           DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS documento_evidencia (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT NOT NULL REFERENCES estudiante(id) ON DELETE CASCADE,
    nombre        VARCHAR(250) NOT NULL,
    tipo          VARCHAR(100),
    mime          VARCHAR(100),
    datos         LONGTEXT NOT NULL,
    subido_por    INT REFERENCES usuario(id) ON DELETE SET NULL,
    creado_en     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_evidencia_estudiante (estudiante_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pmi_institucional (
  id INT AUTO_INCREMENT PRIMARY KEY,
  institucion_id INT NOT NULL REFERENCES institucion(id) ON DELETE CASCADE,
  anio VARCHAR(9) NOT NULL,
  sede VARCHAR(160) NOT NULL DEFAULT '',
  jornada VARCHAR(80) NOT NULL DEFAULT '',
  actor VARCHAR(40) NOT NULL,
  acciones LONGTEXT NOT NULL DEFAULT '',
  estrategias LONGTEXT NOT NULL DEFAULT '',
  actualizado_en DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE (institucion_id, anio, sede, jornada, actor)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS responsable_area (
  id INT AUTO_INCREMENT PRIMARY KEY,
  estudiante_id INT NOT NULL REFERENCES estudiante(id) ON DELETE CASCADE,
  area_id INT NOT NULL REFERENCES area(id) ON DELETE CASCADE,
  docente_id INT REFERENCES usuario(id) ON DELETE SET NULL,
  asignado_por INT REFERENCES usuario(id) ON DELETE SET NULL,
  actualizado_en DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE (estudiante_id, area_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS carga_academica (
  id INT AUTO_INCREMENT PRIMARY KEY,
  docente_id INT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  curso_id INT NOT NULL REFERENCES curso(id) ON DELETE CASCADE,
  area_id INT NOT NULL REFERENCES area(id) ON DELETE CASCADE,
  UNIQUE (curso_id, area_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS curso_area (
  id INT AUTO_INCREMENT PRIMARY KEY,
  curso_id INT NOT NULL REFERENCES curso(id) ON DELETE CASCADE,
  area_id INT NOT NULL REFERENCES area(id) ON DELETE CASCADE,
  UNIQUE (curso_id, area_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS _seed_marca (
    clave VARCHAR(100) PRIMARY KEY,
    aplicado_en DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Venta a colegios ----------
-- Sin fecha de licencia, el colegio no está sujeto a suscripción (ejemplos o creados a mano).
ALTER TABLE institucion ADD COLUMN IF NOT EXISTS licencia_hasta DATE;
ALTER TABLE institucion ADD COLUMN IF NOT EXISTS licencia_plan VARCHAR(20);
ALTER TABLE institucion ADD COLUMN IF NOT EXISTS licencia_estudiantes INT;

CREATE TABLE IF NOT EXISTS compra_colegio (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ref VARCHAR(40) NOT NULL UNIQUE,
  institucion_id INT REFERENCES institucion(id) ON DELETE SET NULL,
  plan VARCHAR(20) NOT NULL,
  estudiantes INT NOT NULL,
  valor INT NOT NULL,
  colegio VARCHAR(200) NOT NULL,
  nit VARCHAR(30),
  codigo_dane VARCHAR(20),
  municipio_dane VARCHAR(5),
  nombres VARCHAR(160) NOT NULL,
  cargo VARCHAR(20) NOT NULL,
  correo VARCHAR(160) NOT NULL,
  celular VARCHAR(20),
  clave_hash VARCHAR(255),
  estado VARCHAR(12) NOT NULL DEFAULT 'por_pagar',
  medio VARCHAR(60),
  transaccion VARCHAR(80),
  hasta DATE,
  creado_en DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  pagado_en DATETIME(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ajuste_venta (
  clave VARCHAR(40) PRIMARY KEY,
  valor VARCHAR(200) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
