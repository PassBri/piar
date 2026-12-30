-- Generado de simulacion.sql: los mismos 5 estudiantes, con variables en lugar de WITH … RETURNING.
INSERT INTO estudiante (institucion_id, documento_tipo, documento_numero, nombres, fecha_nacimiento, grado, identificacion, entorno_personal, entorno_salud, entorno_hogar)
  SELECT 1, 'TI', '1098765001', 'Mariana Gómez Ruiz', '2015-03-12', '4', '{"sede":"Sede A","jornada":"Mañana","grado_ingreso":"4","lugar_nacimiento":"Floridablanca","sexo":"Femenino","estrato":"2"}', '{"descripcion":"Le gusta dibujar y escuchar cuentos; es muy sociable.","comunicacion":"Verbal fluida","movilidad":"Autónoma","autonomia":"Alta"}', '{"eps":"Nueva EPS","regimen":"Subsidiado","discapacidad":"Visual (baja visión)","terapias":"No"}', '{"con_quien_vive":"Madre y abuela","nombre_madre":"Luz Ruiz","transporte":"A pie"}'
  WHERE NOT EXISTS (SELECT 1 FROM estudiante WHERE institucion_id=1 AND documento_numero='1098765001');
SET @e = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO piar (estudiante_id, periodo, valoracion, aspectos_generales, estado)
  SELECT id, '2026', 'Lee con dificultad los textos impresos; buen desempeño oral y participativo.', 'Aprende mejor con material ampliado y explicaciones orales.', 'vigente' FROM (SELECT @e AS id) e WHERE @e IS NOT NULL;
SET @p = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO ajuste_razonable (piar_id, area_id, objetivo, barrera, tipo, descripcion, apoyo, intensidad)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Humanidades%' LIMIT 1), 'Participar y aprender en el aula', 'Dificultad para leer textos en tamaño normal.', 'materiales', 'Entregar textos en macrotipo y permitir uso de lupa.', 'Material ampliado', 'extenso' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
SET @a0 = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-03-20', '1', 'El ajuste favorece la participación del estudiante.', 'mantener' FROM (SELECT @a0 AS id) a0 WHERE @a0 IS NOT NULL;
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-06-18', '2', 'Se evidencia avance; se mantiene el ajuste.', 'mantener' FROM (SELECT @a0 AS id) a0 WHERE @a0 IS NOT NULL;
INSERT INTO ajuste_razonable (piar_id, area_id, objetivo, barrera, tipo, descripcion, apoyo, intensidad)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Matemáticas%' LIMIT 1), 'Participar y aprender en el aula', 'No distingue cifras pequeñas en el tablero.', 'actividades', 'Ubicarla en primera fila y leer en voz alta los enunciados.', 'Lectura en voz alta', 'limitado' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
SET @a1 = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-03-20', '1', 'El ajuste favorece la participación del estudiante.', 'mantener' FROM (SELECT @a1 AS id) a1 WHERE @a1 IS NOT NULL;
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-06-18', '2', 'Se evidencia avance; se mantiene el ajuste.', 'mantener' FROM (SELECT @a1 AS id) a1 WHERE @a1 IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Humanidades%' LIMIT 1), 1, 'Alto', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Matemáticas%' LIMIT 1), 1, 'Básico', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Educación Artística%' LIMIT 1), 1, 'Superior', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;

INSERT INTO estudiante (institucion_id, documento_tipo, documento_numero, nombres, fecha_nacimiento, grado, identificacion, entorno_personal, entorno_salud, entorno_hogar)
  SELECT 1, 'TI', '1098765002', 'Santiago Rojas Peña', '2014-07-25', '5', '{"sede":"Sede A","jornada":"Mañana","grado_ingreso":"5","lugar_nacimiento":"Bucaramanga","sexo":"Masculino","estrato":"2"}', '{"descripcion":"Atento y observador; le gusta el fútbol.","comunicacion":"Lengua de señas y lectura labial","movilidad":"Autónoma","autonomia":"Alta"}', '{"eps":"Coosalud","regimen":"Subsidiado","discapacidad":"Auditiva","terapias":"Fonoaudiología"}', '{"con_quien_vive":"Padres","nombre_madre":"Ana Peña","nombre_padre":"Jorge Rojas","transporte":"Bus escolar"}'
  WHERE NOT EXISTS (SELECT 1 FROM estudiante WHERE institucion_id=1 AND documento_numero='1098765002');
SET @e = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO piar (estudiante_id, periodo, valoracion, aspectos_generales, estado)
  SELECT id, '2026', 'Comprende mejor con apoyos visuales; requiere intérprete en explicaciones largas.', 'Fuerte en razonamiento lógico y trabajo visual.', 'vigente' FROM (SELECT @e AS id) e WHERE @e IS NOT NULL;
SET @p = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO ajuste_razonable (piar_id, area_id, objetivo, barrera, tipo, descripcion, apoyo, intensidad)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Ciencias Naturales%' LIMIT 1), 'Participar y aprender en el aula', 'No accede a las explicaciones orales largas.', 'comunicacion', 'Usar apoyos visuales, pictogramas y resúmenes escritos.', 'Material visual', 'extenso' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
SET @a0 = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-03-20', '1', 'El ajuste favorece la participación del estudiante.', 'mantener' FROM (SELECT @a0 AS id) a0 WHERE @a0 IS NOT NULL;
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-06-18', '2', 'Se evidencia avance; se mantiene el ajuste.', 'mantener' FROM (SELECT @a0 AS id) a0 WHERE @a0 IS NOT NULL;
INSERT INTO ajuste_razonable (piar_id, area_id, objetivo, barrera, tipo, descripcion, apoyo, intensidad)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Educación Física%' LIMIT 1), 'Participar y aprender en el aula', 'No escucha las instrucciones a distancia.', 'apoyos_humanos', 'Dar instrucciones de frente y con señas acordadas.', 'Señas de apoyo', 'intermitente' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
SET @a1 = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-03-20', '1', 'El ajuste favorece la participación del estudiante.', 'mantener' FROM (SELECT @a1 AS id) a1 WHERE @a1 IS NOT NULL;
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-06-18', '2', 'Se evidencia avance; se mantiene el ajuste.', 'mantener' FROM (SELECT @a1 AS id) a1 WHERE @a1 IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Ciencias Naturales%' LIMIT 1), 1, 'Alto', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Matemáticas%' LIMIT 1), 1, 'Alto', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Humanidades%' LIMIT 1), 1, 'Básico', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;

INSERT INTO estudiante (institucion_id, documento_tipo, documento_numero, nombres, fecha_nacimiento, grado, identificacion, entorno_personal, entorno_salud, entorno_hogar)
  SELECT 1, 'TI', '1098765003', 'Valentina Díaz Moreno', '2015-11-03', '4', '{"sede":"Sede A","jornada":"Mañana","grado_ingreso":"4","lugar_nacimiento":"Girón","sexo":"Femenino","estrato":"1"}', '{"descripcion":"Cariñosa y constante; disfruta la música.","comunicacion":"Verbal sencilla","movilidad":"Autónoma","autonomia":"Media"}', '{"eps":"Cajasan","regimen":"Subsidiado","discapacidad":"Intelectual leve","terapias":"Terapia ocupacional"}', '{"con_quien_vive":"Madre","nombre_madre":"Diana Moreno","transporte":"A pie"}'
  WHERE NOT EXISTS (SELECT 1 FROM estudiante WHERE institucion_id=1 AND documento_numero='1098765003');
SET @e = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO piar (estudiante_id, periodo, valoracion, aspectos_generales, estado)
  SELECT id, '2026', 'Requiere más tiempo y ejemplos concretos; avanza con apoyo paso a paso.', 'Aprende con rutinas, ejemplos y refuerzo positivo.', 'vigente' FROM (SELECT @e AS id) e WHERE @e IS NOT NULL;
SET @p = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO ajuste_razonable (piar_id, area_id, objetivo, barrera, tipo, descripcion, apoyo, intensidad)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Matemáticas%' LIMIT 1), 'Participar y aprender en el aula', 'Dificultad para resolver problemas de varios pasos.', 'actividades', 'Fraccionar la tarea en pasos y dar más tiempo.', 'Guía paso a paso', 'generalizado' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
SET @a0 = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-03-20', '1', 'El ajuste favorece la participación del estudiante.', 'mantener' FROM (SELECT @a0 AS id) a0 WHERE @a0 IS NOT NULL;
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-06-18', '2', 'Se evidencia avance; se mantiene el ajuste.', 'mantener' FROM (SELECT @a0 AS id) a0 WHERE @a0 IS NOT NULL;
INSERT INTO ajuste_razonable (piar_id, area_id, objetivo, barrera, tipo, descripcion, apoyo, intensidad)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Humanidades%' LIMIT 1), 'Participar y aprender en el aula', 'Se dispersa con textos largos.', 'materiales', 'Usar agendas visuales y textos cortos con imágenes.', 'Apoyos gráficos', 'extenso' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
SET @a1 = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-03-20', '1', 'El ajuste favorece la participación del estudiante.', 'mantener' FROM (SELECT @a1 AS id) a1 WHERE @a1 IS NOT NULL;
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-06-18', '2', 'Se evidencia avance; se mantiene el ajuste.', 'mantener' FROM (SELECT @a1 AS id) a1 WHERE @a1 IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Matemáticas%' LIMIT 1), 1, 'Bajo', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Humanidades%' LIMIT 1), 1, 'Básico', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Educación Artística%' LIMIT 1), 1, 'Alto', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;

INSERT INTO estudiante (institucion_id, documento_tipo, documento_numero, nombres, fecha_nacimiento, grado, identificacion, entorno_personal, entorno_salud, entorno_hogar)
  SELECT 1, 'TI', '1098765004', 'Juan David Torres Navas', '2013-02-18', '6', '{"sede":"Sede A","jornada":"Mañana","grado_ingreso":"6","lugar_nacimiento":"Floridablanca","sexo":"Masculino","estrato":"2"}', '{"descripcion":"Líder, le gustan las matemáticas y el ajedrez.","comunicacion":"Verbal fluida","movilidad":"Usa silla de ruedas","autonomia":"Alta","productos_apoyo":"Silla de ruedas"}', '{"eps":"Sanitas","regimen":"Contributivo","discapacidad":"Física (movilidad)","terapias":"Fisioterapia"}', '{"con_quien_vive":"Padres y hermano","nombre_madre":"Sandra Navas","nombre_padre":"Carlos Torres","transporte":"Vehículo familiar"}'
  WHERE NOT EXISTS (SELECT 1 FROM estudiante WHERE institucion_id=1 AND documento_numero='1098765004');
SET @e = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO piar (estudiante_id, periodo, valoracion, aspectos_generales, estado)
  SELECT id, '2026', 'Alto rendimiento académico; requiere accesibilidad física en el aula.', 'Autónomo e independiente; necesita espacios accesibles.', 'vigente' FROM (SELECT @e AS id) e WHERE @e IS NOT NULL;
SET @p = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO ajuste_razonable (piar_id, area_id, objetivo, barrera, tipo, descripcion, apoyo, intensidad)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Educación Física%' LIMIT 1), 'Participar y aprender en el aula', 'No puede realizar las actividades físicas convencionales.', 'actividades', 'Adaptar las actividades a juegos de mesa y roles de arbitraje.', 'Actividades adaptadas', 'generalizado' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
SET @a0 = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-03-20', '1', 'El ajuste favorece la participación del estudiante.', 'mantener' FROM (SELECT @a0 AS id) a0 WHERE @a0 IS NOT NULL;
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-06-18', '2', 'Se evidencia avance; se mantiene el ajuste.', 'mantener' FROM (SELECT @a0 AS id) a0 WHERE @a0 IS NOT NULL;
INSERT INTO ajuste_razonable (piar_id, area_id, objetivo, barrera, tipo, descripcion, apoyo, intensidad)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Tecnología%' LIMIT 1), 'Participar y aprender en el aula', 'Mobiliario no accesible para la silla de ruedas.', 'espacios', 'Garantizar mesa a la altura adecuada y rutas despejadas.', 'Mobiliario accesible', 'extenso' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
SET @a1 = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-03-20', '1', 'El ajuste favorece la participación del estudiante.', 'mantener' FROM (SELECT @a1 AS id) a1 WHERE @a1 IS NOT NULL;
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-06-18', '2', 'Se evidencia avance; se mantiene el ajuste.', 'mantener' FROM (SELECT @a1 AS id) a1 WHERE @a1 IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Matemáticas%' LIMIT 1), 1, 'Superior', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Tecnología%' LIMIT 1), 1, 'Superior', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Educación Física%' LIMIT 1), 1, 'Básico', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;

INSERT INTO estudiante (institucion_id, documento_tipo, documento_numero, nombres, fecha_nacimiento, grado, identificacion, entorno_personal, entorno_salud, entorno_hogar)
  SELECT 1, 'TI', '1098765005', 'Sofía Martínez León', '2014-09-30', '5', '{"sede":"Sede A","jornada":"Mañana","grado_ingreso":"5","lugar_nacimiento":"Piedecuesta","sexo":"Femenino","estrato":"2"}', '{"descripcion":"Creativa y enérgica; le encanta la pintura.","comunicacion":"Verbal fluida","movilidad":"Autónoma","autonomia":"Alta"}', '{"eps":"Famisanar","regimen":"Contributivo","discapacidad":"TDAH","terapias":"Psicología"}', '{"con_quien_vive":"Madre","nombre_madre":"Paola León","transporte":"Bus escolar"}'
  WHERE NOT EXISTS (SELECT 1 FROM estudiante WHERE institucion_id=1 AND documento_numero='1098765005');
SET @e = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO piar (estudiante_id, periodo, valoracion, aspectos_generales, estado)
  SELECT id, '2026', 'Se concentra por periodos cortos; responde bien a tareas breves y pausas.', 'Muy creativa; rinde con tareas cortas y rutinas claras.', 'vigente' FROM (SELECT @e AS id) e WHERE @e IS NOT NULL;
SET @p = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO ajuste_razonable (piar_id, area_id, objetivo, barrera, tipo, descripcion, apoyo, intensidad)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Humanidades%' LIMIT 1), 'Participar y aprender en el aula', 'Dificultad para mantener la atención en tareas largas.', 'actividades', 'Dividir las tareas en bloques cortos con pausas activas.', 'Tareas breves', 'extenso' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
SET @a0 = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-03-20', '1', 'El ajuste favorece la participación del estudiante.', 'mantener' FROM (SELECT @a0 AS id) a0 WHERE @a0 IS NOT NULL;
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-06-18', '2', 'Se evidencia avance; se mantiene el ajuste.', 'mantener' FROM (SELECT @a0 AS id) a0 WHERE @a0 IS NOT NULL;
INSERT INTO ajuste_razonable (piar_id, area_id, objetivo, barrera, tipo, descripcion, apoyo, intensidad)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Ciencias Sociales%' LIMIT 1), 'Participar y aprender en el aula', 'Se distrae con estímulos del entorno.', 'actividades', 'Ubicarla lejos de ventanas y usar una agenda visual del día.', 'Agenda visual', 'limitado' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
SET @a1 = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-03-20', '1', 'El ajuste favorece la participación del estudiante.', 'mantener' FROM (SELECT @a1 AS id) a1 WHERE @a1 IS NOT NULL;
INSERT INTO seguimiento (ajuste_id, fecha, periodo, impacto, decision)
  SELECT id, '2026-06-18', '2', 'Se evidencia avance; se mantiene el ajuste.', 'mantener' FROM (SELECT @a1 AS id) a1 WHERE @a1 IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Humanidades%' LIMIT 1), 1, 'Básico', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
  SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Educación Artística%' LIMIT 1), 1, 'Superior', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;
INSERT INTO valoracion_area (piar_id, area_id, periodo, desempeno, observacion)
SELECT p.id, (SELECT id FROM area WHERE institucion_id=1 AND nombre LIKE 'Ciencias Sociales%' LIMIT 1), 1, 'Básico', 'Valoración del primer periodo.' FROM (SELECT @p AS id) p WHERE @p IS NOT NULL;

