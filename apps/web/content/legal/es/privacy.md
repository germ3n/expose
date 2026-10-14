# Política de privacidad

> BORRADOR, 14 de octubre de 2026, debe revisarlo un abogado antes de publicarse. Traducción de `../de/privacy.md`; la versión alemana es la vinculante. Los datos entre [corchetes] deben completarse; [TODO: …] señala puntos pendientes.

## 1. Responsable

El responsable del tratamiento de datos en [DOMINIO] en el sentido del Reglamento General de Protección de Datos (RGPD) es:

[RAZÓN SOCIAL CON FORMA JURÍDICA]
[DIRECCIÓN]
Correo electrónico: [CORREO DE PRIVACIDAD]

[No hemos designado un delegado de protección de datos, ya que no estamos legalmente obligados a ello. / Delegado de protección de datos: NOMBRE, CONTACTO]

## 2. Resumen

[NOMBRE DEL SERVICIO] es una herramienta con la que los viajeros (particulares, así como empresas, p. ej. agencias de viajes o guías que preparan un viaje para sus clientes) crean una guía de viaje personalizada en PDF: con planes por día, lugares y enlaces de mapa, el entorno del alojamiento, reservas, frases útiles, consejos de seguridad, una lista de equipaje, un reparto del presupuesto y fotos.

Tratamos datos personales solo en la medida necesaria para el funcionamiento del sitio web, la cuenta, la creación de las guías de viaje, la facturación y la seguridad del servicio, o cuando usted ha dado su consentimiento. No vendemos datos ni utilizamos sus contenidos para entrenar modelos de IA.

Para los datos sobre alimentación y movilidad, que pueden ser datos de salud, rigen reglas especiales; véase el apartado 7.

## 3. Visita al sitio web y alojamiento

Cuando visita el sitio web, nuestro proveedor de alojamiento trata datos técnicamente necesarios: dirección IP, fecha y hora, dirección solicitada, volumen de datos transferido, código de estado, referente e identificador del navegador. Necesitamos estos datos para servir el sitio web, repeler ataques (incluida la limitación de solicitudes por dirección IP) y localizar errores. Para limitar las solicitudes de inicio de sesión, de contraseña y de contacto, nuestra aplicación guarda durante un máximo de dos días un hash no reversible de la dirección IP, formado con una clave secreta, y no la dirección en sí.

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (interés legítimo en un funcionamiento seguro y estable).
- Conservación: los registros del servidor se eliminan tras [30 días].
- Destinatario: Google Cloud EMEA Limited, Irlanda (Google Cloud Platform: servidores, base de datos, almacenamiento de archivos, cola de tareas en segundo plano, balanceador de carga). Los servidores están en Fráncfort del Meno (región `europe-west3`). Allí, en servidores propios, generamos también los archivos PDF de las guías de viaje.

<!-- if:turnstile -->
### Protección de los formularios contra bots (Cloudflare Turnstile)

El registro, el inicio de sesión, el restablecimiento de contraseña y el formulario de contacto están protegidos contra solicitudes automatizadas (bots) mediante Cloudflare Turnstile. Turnstile solo se carga en las páginas que contienen estos formularios. Al enviar, el servicio comprueba si la solicitud procede de una persona. Para ello, Cloudflare trata su dirección IP, el identificador del navegador (user agent), características técnicas de la conexión cifrada (huella TLS) y la clave y la dirección de nuestro sitio web, y lee información de su navegador con ese fin. La cookie de autorización persistente de Cloudflare (`cf_clearance`, «pre-clearance») está desactivada en nuestro sitio. De Cloudflare solo recibimos el resultado de la comprobación.

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (protección del servicio frente a abusos y spam); § 25, apdo. 2, n.º 2, TDDDG (estrictamente necesario para el servicio que usted solicita). No se pide consentimiento para ello; el aviso de cookies lo indica.
- Proveedor: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, EE. UU. Para la detección de bots, Cloudflare trata los datos por encargo nuestro conforme a su Data Processing Addendum. En la medida en que Cloudflare utiliza los mismos datos para mejorar su detección de bots, Cloudflare es responsable del tratamiento. A la transferencia a EE. UU. se aplica el apartado 16.
- Conservación por Cloudflare: solo el tiempo necesario para estos fines; Cloudflare no indica un plazo fijo.
<!-- endif -->

<!-- if:friendly -->
### Protección de los formularios contra bots (Friendly Captcha)

El registro, el inicio de sesión, el restablecimiento de contraseña y el formulario de contacto están protegidos contra solicitudes automatizadas (bots) mediante Friendly Captcha. Friendly Captcha solo se carga en las páginas que contienen estos formularios y funciona sin cookies y sin seguimiento: su navegador resuelve en segundo plano un pequeño problema de cálculo cuyo resultado se comprueba al enviar. Para ello se transmite su dirección IP al servicio, donde se trata únicamente para la prevención de abusos (limitación de frecuencia) de forma abreviada o seudonimizada. De Friendly Captcha solo recibimos el resultado de la comprobación.

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (protección del servicio frente a abusos y spam); § 25, apdo. 2, n.º 2, TDDDG (estrictamente necesario para el servicio que usted solicita, sin acceso a cookies). No se pide consentimiento para ello; el aviso de cookies lo indica.
- Proveedor: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Alemania. El tratamiento se realiza por encargo nuestro conforme a un contrato de encargo del tratamiento en servidores dentro de la UE; no se produce ninguna transferencia a un tercer país. [TODO: solo es cierto con el punto de acceso de la UE (`NEXT_PUBLIC_FRIENDLY_EU=true` / `FRIENDLY_CAPTCHA_EU=true`); sin ese ajuste se usa el punto de acceso global, cuya ubicación de servidores debe comprobarse.]
- Conservación: solo el tiempo necesario para la prevención de abusos.
<!-- endif -->

## 4. Registro y cuenta

Para una cuenta tratamos: dirección de correo electrónico, contraseña (solo como hash), idioma y región elegidos, y el momento del registro, de la confirmación del correo y del último inicio de sesión. Para las sesiones iniciadas guardamos un identificador de sesión, su caducidad y el identificador del navegador.

Para evitar el abuso de la guía de viaje gratuita, al registrarse guardamos un hash no reversible de su dirección IP, formado con una clave secreta. No guardamos la dirección IP en sí. El hash deja de usarse tras [12 horas] y se elimina en la siguiente comprobación.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD (contrato); para el hash de la IP, art. 6, apdo. 1, letra f), RGPD (protección frente a abusos).
- Conservación: hasta la eliminación de la cuenta, véase el apartado 17.

## 5. Inicio de sesión con Google

Puede iniciar sesión opcionalmente con su cuenta de Google. Solo cuando hace clic en el botón se le redirige a Google; antes no se transmiten datos a Google. Tras su aceptación en Google recibimos su dirección de correo electrónico, su estado de verificación y su identificador de usuario de Google. No recibimos su contraseña de Google.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Proveedor: Google Ireland Limited, Irlanda.

<!-- if:facebook -->
### Inicio de sesión con Facebook

También puede iniciar sesión con su cuenta de Facebook. Solo tras hacer clic en el botón se le redirige a Facebook; antes no se transmiten datos a Meta, y en nuestras páginas no hay ningún script de Facebook. Tras su aceptación en Facebook recibimos su identificador de usuario de Facebook y la dirección de correo electrónico verificada allí. No solicitamos otros datos del perfil ni recibimos su contraseña de Facebook. Meta sabe así que usted inicia sesión con nosotros y lo trata bajo su propia responsabilidad.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Proveedor: Meta Platforms Ireland Limited, Irlanda.
<!-- endif -->

<!-- if:apple -->
### Inicio de sesión con Apple

Asimismo, puede iniciar sesión con su ID de Apple. También aquí se le redirige a Apple solo tras hacer clic en el botón. Recibimos de Apple un identificador de usuario y una dirección de correo electrónico; si en Apple elige «Ocultar mi correo electrónico», se trata de una dirección de reenvío generada por Apple. No solicitamos su nombre ni recibimos su contraseña de Apple.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Proveedor: Apple Distribution International Ltd., Irlanda.
<!-- endif -->

## 6. Perfil, guías de viaje y archivos

Tratamos los contenidos que usted guarda en el servicio:

- Perfil: empresa, nombre, teléfono, dirección de correo electrónico pública, sitio web, dirección, texto del aviso legal, logotipo, foto, colores y estilo propio. Estos datos aparecen en la página de contacto de la guía de viaje.
- Guías de viaje: título, destino, fecha de inicio y número de días, número de viajeros, estilo de viaje, ritmo, intereses, presupuesto y moneda, nombre y dirección del alojamiento, sus coordenadas, reservas y recordatorios (p. ej. vuelos, trenes, check-in, entradas con franja horaria, cada uno con fecha y descripción), planes por día, lugares, frases útiles, consejos de seguridad, lista de equipaje, reparto del presupuesto, textos, ajustes de diseño y los resultados de la búsqueda del entorno. Los datos sobre alimentación y movilidad, solo con su consentimiento explícito, véase el apartado 7.
- Archivos: documentos PDF subidos (p. ej. confirmaciones de reserva, un itinerario o notas), imágenes que, a petición suya, tomamos de dicho PDF (hasta [20]), fotos (p. ej. del destino o del alojamiento) y los archivos PDF generados.
- Registro de tratamiento: qué pasos automáticos (extracción, planes por día, textos, búsqueda del entorno) se han ejecutado para una guía de viaje y si han tenido éxito.

Los archivos se guardan en un almacenamiento no público y solo se entregan a usuarios autorizados con sesión iniciada mediante enlaces firmados de corta duración. Lo que figura en la guía impresa o compartida (p. ej. la dirección de su alojamiento, sus reservas, cifras del presupuesto, su número de teléfono) lo decide usted; con «No imprimir la dirección exacta» la guía muestra solo la ciudad y una zona aproximada. Tras la descarga ya no tenemos influencia sobre ello.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Conservación: hasta la eliminación de la guía de viaje o de la cuenta.

Sobre los datos personales de otras personas en sus contenidos, p. ej. de sus acompañantes de viaje, véase el apartado 21.

## 7. Alimentación y movilidad (categorías especiales)

### 7.1 Qué tratamos y para qué

En el paso «El viaje» puede indicar de forma voluntaria necesidades alimentarias (p. ej. «vegetariano», «sin frutos secos») y de movilidad (p. ej. «sin subidas largas», «accesible en silla de ruedas»). Estos datos ayudan a la IA a proponer restaurantes, recorridos y planes por día adecuados. Pueden revelar datos de salud (p. ej. alergias, celiaquía, una discapacidad) o convicciones religiosas (p. ej. halal, kosher). Son categorías especiales de datos personales según el art. 9 RGPD.

Guardamos estos datos y los enviamos al proveedor de IA (apartado 8) **solo si usted ha dado su consentimiento explícito** marcando la casilla separada que hay debajo de los campos. La casilla no está premarcada. Sin consentimiento, nuestro servidor descarta los datos; no se guardan ni se envían al proveedor de IA.

- Los datos se usan solo para crear los planes por día de esta guía de viaje (apartado 8, n.º 2).
- **Nunca se imprimen** en la guía de viaje (PDF, vista previa y exportación HTML) y **no se envían** para los textos de introducción ni para las propuestas de diseño (apartado 8, n.os 3 y 4).
- El proveedor de IA puede tenerlos en cuenta en los planes por día, p. ej. proponiendo recorridos sin escalones o restaurantes vegetarianos. Esas propuestas sí aparecen en la guía. Revise los planes por día antes de imprimir o compartir la guía.

Indique solo lo que importa para el viaje (p. ej. «sin frutos secos» en lugar de un diagnóstico).

- Base jurídica: art. 9, apdo. 2, letra a), RGPD en relación con el art. 6, apdo. 1, letra a), RGPD (consentimiento explícito).
- Destinatarios: nuestro proveedor de alojamiento (apartado 3) y el proveedor de IA (apartado 8), ambos como encargados del tratamiento. La transferencia al proveedor de IA en un tercer país se basa en las garantías descritas en el apartado 16.
- Conservación: mientras exista el consentimiento, como máximo hasta la eliminación de la guía de viaje o de la cuenta (apartado 17).
- Carácter voluntario: los datos son voluntarios. Sin ellos puede usar todas las funciones; simplemente, los planes por día no los tienen en cuenta.

[TODO: (1) Actualmente el servicio solo guarda si se dio el consentimiento, no cuándo. Guardar el momento y el texto del consentimiento para poder demostrarlo (art. 7, apdo. 1, RGPD). (2) La casilla de consentimiento habla de «mis datos». Si los datos se refieren a acompañantes de viaje (p. ej. la alergia de un hijo, la silla de ruedas de la pareja), estos deben consentir por sí mismos; indicarlo junto a los campos y en las condiciones generales (§ 9). (3) Comprobar si al duplicar una guía se copian también los datos y el consentimiento. (4) Comprobar si es necesaria una evaluación de impacto (art. 35 RGPD).]

### 7.2 Retirada del consentimiento

Puede retirar su consentimiento en cualquier momento con efectos para el futuro desmarcando la casilla en el paso «El viaje». Nuestro servidor elimina entonces de inmediato los datos sobre alimentación y movilidad de la guía de viaje. También puede escribirnos ([CORREO DE PRIVACIDAD]). La retirada no afecta a la licitud del tratamiento realizado hasta ese momento. Los planes por día ya generados no se modifican automáticamente; puede editarlos o volver a generarlos. Si una guía ya es definitiva tras la primera descarga (condiciones generales, § 7), no se puede editar; en ese caso, escríbanos y eliminaremos los datos.

## 8. Tratamiento con inteligencia artificial

Para cuatro tareas enviamos contenidos a un proveedor de IA:

1. **Extracción de un PDF subido** (p. ej. confirmaciones de reserva, un itinerario o notas): el texto del documento (hasta 30 páginas o 60.000 caracteres). Antes del envío eliminamos automáticamente del texto las direcciones de correo electrónico, los números de teléfono y los datos bancarios (IBAN). Todo lo demás llega al proveedor sin cambios, incluidos nombres de viajeros y números de reserva, de vuelo o de asiento si el documento los contiene. En los PDF escaneados sin texto legible enviamos en su lugar imágenes de las primeras [4] páginas; de las imágenes no podemos eliminar nada automáticamente. Elimine antes de subirlos los números de pasaporte, fechas de nacimiento y datos similares. No extraemos de los documentos datos sobre alimentación ni movilidad.
2. **Planes por día** (planes por día, lugares, frases útiles, consejos de seguridad, lista de equipaje, reparto del presupuesto): los datos del viaje (título, destino, fechas, número de días y de viajeros, estilo de viaje, ritmo, intereses, presupuesto, nombre del alojamiento, de la dirección solo ciudad y país, reservas y recordatorios) y, **solo con su consentimiento conforme al apartado 7**, sus datos sobre alimentación y movilidad.
3. **Introducción, texto sobre el alojamiento y línea de contacto:** los datos del viaje (sin los planes por día ni los demás resultados del n.º 2 y **nunca datos sobre alimentación o movilidad**), su nombre y su empresa del perfil, los nombres y distancias de los lugares cercanos encontrados y, para la introducción, hasta [8] fotos reducidas. Si ha elegido «No imprimir la dirección exacta», omitimos la calle y el número.
4. **Propuestas de diseño:** solo datos generales sin referencia personal (destino, estilo de viaje, intereses, idioma, color de marca, número de fotos).

Indicamos al modelo que no invente direcciones, precios ni horarios de apertura. El proveedor trata los datos por encargo nuestro y no puede utilizarlos para entrenar sus modelos.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD (usted utiliza estas funciones al activarlas); para alimentación y movilidad, art. 9, apdo. 2, letra a), RGPD (apartado 7).
- Proveedor: OpenAI Ireland Limited, 1st Floor, The Liffey Trust Centre, 117-126 Sheriff Street Upper, Dublín 1, D01 YC43, Irlanda; tratamiento por OpenAI, L.L.C., EE. UU., como subencargado. [TODO: comprobar la parte contratante y la dirección. El código puede usar alternativamente Anthropic (`AI_PROVIDER`); si se usa en producción, indicarlo aquí y en el apartado 16. Comprobar si el contrato (condiciones comerciales y DPA) excluye el entrenamiento y celebrar el contrato de encargo.] El tratamiento tiene lugar [en EE. UU.]; sobre la transferencia, véase el apartado 16.
- Conservación por el proveedor: [TODO: indicar según contrato, p. ej. hasta 30 días para la detección de abusos, o conservación cero si se ha acordado].
- Los contenidos generados por IA están marcados como tales en el servicio; puede revisarlos y modificarlos antes de usarlos. No se toman decisiones automatizadas sobre personas.

## 9. Búsqueda del entorno y mapas (Google Maps Platform)

**En nuestro servidor.** Para la búsqueda de la dirección, nuestros servidores envían la dirección del alojamiento (o del destino) a Google Maps Platform (Geocoding API) y buscan después con las coordenadas lugares del entorno (Places API: lugares de interés, museos, restaurantes, cafeterías y panaderías, parques, playas y zonas de senderismo, transporte público, farmacias y hospitales). Para el mapa del PDF, nuestro generador de PDF carga una imagen de mapa (Static Maps API) con las coordenadas. Su dirección IP no se transmite a Google. Google trata estos datos conforme a las condiciones de Google Maps Platform [como responsable independiente / TODO: comprobar la función de Google].

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.

**En su navegador, solo con consentimiento.** El mapa interactivo del paso «Alojamiento y fotos» y la imagen del mapa en la vista previa y en la exportación HTML se cargan directamente desde Google. Google recibe así su dirección IP y datos del navegador. Esto solo ocurre cuando usted lo ha aceptado en el aviso de cookies o mediante «Cargar mapa de Google». Sin consentimiento verá un mapa estilizado para el que no se carga nada de Google.

- Base jurídica: art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG. Puede retirarlo en cualquier momento en «Ajustes de cookies» en el pie de página o directamente en el mapa.
- Proveedor: Google Cloud EMEA Limited, Irlanda; posible transferencia a EE. UU., véase el apartado 16.

**Enlaces de mapa en la guía de viaje.** Para cada lugar, la guía contiene un enlace a una búsqueda en Google Maps (nombre del lugar y destino). No se transmite nada a Google hasta que usted o un lector de la guía abre uno de esos enlaces. Entonces se abre Google Maps, y Google trata la búsqueda y los datos de su dispositivo bajo su propia responsabilidad (Google Ireland Limited, Irlanda; [política de privacidad](https://policies.google.com/privacy)).

## 10. Pagos

Los pagos los gestiona Stripe. Los datos de pago (p. ej. el número de tarjeta) los introduce usted directamente en Stripe; nosotros no los recibimos ni los guardamos. Transmitimos a Stripe su dirección de correo electrónico y los datos del pedido. Durante el pago, Stripe recoge su nombre, su dirección de facturación y, si la indica, su número de IVA, para calcular el IVA y emitir la factura. Guardamos el número de cliente de Stripe, los pedidos, el estado de la suscripción y las facturas. Stripe trata parte de los datos bajo su propia responsabilidad, por ejemplo para la prevención del fraude y el cumplimiento de sus propias obligaciones legales. Los contenidos de sus guías de viaje, en particular los datos sobre alimentación y movilidad, no se transmiten a Stripe.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD; para la conservación de facturas, art. 6, apdo. 1, letra c), RGPD en relación con el § 147 AO y el § 257 HGB.
- Proveedor: Stripe Payments Europe, Limited, Irlanda.
- Conservación: facturas y justificantes contables [8 o 10 años] según los plazos legales de conservación; nosotros los eliminamos a los 10 años (véase el apartado 17).

## 11. Correos electrónicos

Enviamos los correos necesarios para el servicio: confirmación de la dirección de correo, restablecimiento de la contraseña, avisos sobre el fin de una suscripción y recordatorios antes de la eliminación de la cuenta y los contenidos. No enviamos publicidad por correo electrónico sin su consentimiento específico.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Proveedor: [PROVEEDOR DE CORREO, DOMICILIO]. [TODO: la configuración actual envía a través del servidor SMTP de Resend (`smtp.resend.com`); indicar los datos de la empresa, la ubicación de los servidores y la base de la transferencia.]

## 12. Formulario de soporte y contacto

Si nos escribe a través del formulario de soporte o por correo electrónico, tratamos su nombre (opcional), dirección de correo electrónico, asunto, mensaje, idioma y, si ha iniciado sesión, la vinculación con su cuenta. Para proteger frente a abusos, el número de mensajes por dirección IP está limitado.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD para consultas relativas a un contrato; en los demás casos, art. 6, apdo. 1, letra f), RGPD (respuesta a consultas).
- Conservación: 12 meses (365 días) desde la recepción del mensaje; los mensajes vinculados a la cuenta, a más tardar hasta la eliminación de la cuenta.

## 13. Cookies y almacenamiento local

Las entradas técnicamente necesarias las establecemos sin consentimiento (§ 25, apdo. 2, n.º 2, TDDDG; art. 6, apdo. 1, letra f), RGPD). Todas las demás, solo si usted ha dado su consentimiento en el aviso de cookies (§ 25, apdo. 1, TDDDG; art. 6, apdo. 1, letra a), RGPD).

| Nombre | Tipo | Finalidad | Duración | Consentimiento |
|---|---|---|---|---|
| `session` | cookie | mantiene su sesión iniciada | 30 días | no, necesaria |
| `oauth_state` | cookie | protege el inicio de sesión con Google, Apple o Facebook | 10 minutos | no, necesaria |
| `NEXT_LOCALE` | cookie | recuerda el idioma elegido | [1 año] | no, necesaria |
| `xp-analytics-consent`, `xp-referral-consent`, `xp-maps-consent` | almacenamiento local | recuerdan su elección en el aviso de cookies y su fecha | 12 meses; después volvemos a preguntar | no, necesaria |
| `theme` | almacenamiento local | recuerda el modo claro/oscuro | hasta que usted lo borre | no, necesaria |
| `ref` | cookie | recuerda el enlace de recomendación por el que llegó | 30 días | sí |
| `_ga`, `_ga_*` | cookie | Google Analytics | hasta 2 años | sí |

Puede cambiar su elección en cualquier momento en «Ajustes de cookies» en el pie de página.

## 14. Google Analytics

Solo con su consentimiento utilizamos Google Analytics 4 para entender cómo se usa el sitio web. Para ello se instalan cookies y se transmiten a Google datos de uso (páginas visitadas, ubicación aproximada, datos del dispositivo y del navegador, dirección IP abreviada). Sin consentimiento, el script de análisis no se carga. Si retira su consentimiento, dejamos de medir y eliminamos las cookies de Analytics de este sitio. No transmitimos a Google Analytics los contenidos de sus guías de viaje, en particular los datos sobre alimentación y movilidad.

- Base jurídica: art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG.
- Proveedor: Google Ireland Limited, Irlanda.
- Conservación en Google: [2 / 14 meses según el ajuste en Analytics].
<!-- Suprimir este apartado si no se usa Google Analytics (sin ID de medición configurado). -->

## 15. Enlaces de recomendación

Si llega a nosotros a través de un enlace de recomendación (`?ref=…`), conservamos el código en la memoria de su navegador durante su visita y, si se registra, lo guardamos en su cuenta para poder atribuir la recomendación. Solo con su consentimiento guardamos además el código en una cookie durante 30 días, para que cuente también en una visita posterior. Quien recomienda conoce [solo el número de registros y clientes de pago captados, no su identidad].

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (atribución de recomendaciones); para la cookie, art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG.

## 16. Destinatarios y transferencias a terceros países

Utilizamos los proveedores de servicios indicados en los apartados 3 a 14. Con los proveedores que tratan datos por encargo nuestro existen contratos de encargo del tratamiento conforme al art. 28 RGPD.

Algunos proveedores o sus sociedades del grupo tienen su sede en EE. UU. (Google, Stripe, el proveedor de IA OpenAI, [Cloudflare], [proveedor de correo]). En particular, los contenidos que enviamos al proveedor de IA (apartado 8), incluidos los datos sobre alimentación y movilidad si ha dado su consentimiento (apartado 7), se tratan [en EE. UU.]. Basamos la transferencia en la decisión de adecuación de la Comisión Europea sobre el Marco de Privacidad de Datos UE-EE. UU., en la medida en que el destinatario esté certificado, y en los demás casos en las cláusulas contractuales tipo de la Comisión Europea (art. 46, apdo. 2, letra c), RGPD). Puede obtener una copia de las garantías previa solicitud. [TODO: comprobar e indicar para cada proveedor si está certificado conforme al Marco de Privacidad de Datos o si se han acordado cláusulas contractuales tipo. Comprobar si el texto del consentimiento en la aplicación debe mencionar también la transferencia a EE. UU.]

Para notificaciones internas sobre nuevos registros y pagos utilizamos el servicio de mensajería Telegram (Telegram FZ-LLC, Dubái, Emiratos Árabes Unidos). Allí solo transmitimos el identificador interno de la cuenta, el tipo de registro o de compra y el importe del pago, sin nombres, sin direcciones de correo electrónico y sin contenidos de guías de viaje. Base jurídica: art. 6, apdo. 1, letra f), RGPD (conocimiento puntual de las operaciones comerciales); base de la transferencia: [TODO: aclarar cláusulas contractuales tipo o similar; no existe decisión de adecuación para los EAU].
<!-- Suprimir este párrafo si no hay notificaciones de Telegram configuradas (TELEGRAM_BOT_TOKEN sin definir). Con TELEGRAM_SHOW_EMAIL=true se transmitiría también la dirección de correo: adaptar entonces el texto. -->

Por lo demás, solo comunicamos datos cuando estamos legalmente obligados o es necesario para hacer valer derechos.

## 17. Plazo de conservación y supresión

- **Cuenta con suscripción:** los datos se conservan mientras dure la suscripción. 30 días después de su fin se eliminan la cuenta, las guías de viaje y los archivos. Le informamos al terminar la suscripción y se lo recordamos de nuevo por correo 7 días antes de la eliminación.
- **Cuenta sin suscripción:** tras 6 meses sin iniciar sesión le enviamos un aviso. Si no inicia sesión en 30 días, se eliminan la cuenta, las guías de viaje y los archivos.
- **Eliminación por usted:** puede eliminar usted mismo en cualquier momento guías de viaje concretas y toda su cuenta. Antes debe cancelar una suscripción en curso.
- **Alimentación y movilidad:** se eliminan en cuanto retira su consentimiento (apartado 7.2); en otro caso, junto con la guía de viaje o la cuenta.
- **Facturas y pedidos:** se conservan durante el plazo legal de conservación, pero tras la eliminación de la cuenta ya no están vinculados a ninguna cuenta, y después se eliminan (por nosotros, a los 10 años). El registro de cliente en Stripe (correo electrónico, nombre, dirección) lo eliminamos junto con la cuenta; Stripe conserva las facturas emitidas en el marco de sus obligaciones legales.
- **Mensajes de soporte:** se eliminan a los 12 meses.
- **Contadores para limitar solicitudes:** se eliminan como máximo a los dos días.
- **Sesiones:** caducan a los 30 días. Los enlaces de confirmación del correo son válidos 48 horas; los de restablecimiento de contraseña, 60 minutos.
- **Copias de seguridad:** se sobrescriben a los [7 días]. [TODO: comprobar la conservación de las copias de seguridad de Cloud SQL en la configuración. Los datos sobre alimentación y movilidad eliminados permanecen en las copias de seguridad hasta que se sobrescriben.]

## 18. Sus derechos

Tiene derecho de acceso (art. 15 RGPD), rectificación (art. 16), supresión (art. 17), limitación del tratamiento (art. 18), portabilidad de los datos (art. 20) y oposición a los tratamientos basados en intereses legítimos (art. 21). Puede retirar en cualquier momento un consentimiento dado, con efectos para el futuro (art. 7, apdo. 3); para alimentación y movilidad, como se describe en el apartado 7.2.

Escríbanos a [CORREO DE PRIVACIDAD]. Respondemos en el plazo de un mes. Puede descargar usted mismo en cualquier momento una copia de sus datos guardados en un archivo JSON, en su perfil, en «Sus datos»; en ella figuran los archivos subidos, y los propios archivos los facilitamos previa solicitud.

## 19. Derecho a presentar una reclamación

Puede presentar una reclamación ante una autoridad de control de protección de datos (art. 77 RGPD), por ejemplo ante la autoridad competente para nosotros: [NOMBRE Y DIRECCIÓN DE LA AUTORIDAD REGIONAL DE PROTECCIÓN DE DATOS].

## 20. Obligación de facilitar datos, decisiones automatizadas

Para una cuenta es necesario indicar una dirección de correo electrónico; sin ella no podemos prestar el servicio. Todos los demás datos son voluntarios, salvo que se necesiten para la guía de viaje correspondiente; los datos sobre alimentación y movilidad son siempre voluntarios (apartado 7). No se toman decisiones automatizadas, incluida la elaboración de perfiles, en el sentido del art. 22 RGPD; los planes por día son propuestas que usted revisa.

## 21. Datos personales de terceros en sus contenidos

Sus contenidos pueden incluir datos de otras personas, como los nombres de acompañantes de viaje en confirmaciones de reserva, personas que aparecen en fotos o nombres de personas de contacto. Usted es responsable de estos datos; solo puede incluirlos si está autorizado para ello y, cuando sea necesario, debe informar usted mismo a las personas afectadas. Indique datos sobre alimentación o movilidad de acompañantes solo si ellos mismos han dado su consentimiento (apartado 7). En la medida en que utilice el servicio como empresario, p. ej. como agencia de viajes para sus clientes, tratamos estos datos por encargo suyo conforme al contrato de encargo del tratamiento (art. 28 RGPD), que forma parte de nuestras condiciones generales. [TODO: revisar jurídicamente el reparto de funciones para particulares que planifican un viaje para familiares o amigos (excepción doméstica, art. 2, apdo. 2, letra c), RGPD).] Elimine antes de subirlos los datos que no sean necesarios para la guía de viaje.

## 22. Cambios

Adaptamos esta política de privacidad cuando cambian el servicio o la situación jurídica. Rige la versión publicada aquí en cada momento.
