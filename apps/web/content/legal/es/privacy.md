# Política de privacidad

> BORRADOR, 14 de octubre de 2026, debe revisarlo un abogado antes de publicarse. Traducción de `../de/privacy.md`; la versión alemana es la vinculante. Los datos entre [corchetes] deben completarse; [TODO: …] señala puntos pendientes.

## 1. Responsable

El responsable del tratamiento de datos en [DOMINIO] en el sentido del Reglamento General de Protección de Datos (RGPD) es:

[RAZÓN SOCIAL CON FORMA JURÍDICA]
[DIRECCIÓN]
Correo electrónico: [CORREO DE PRIVACIDAD]

[No hemos designado un delegado de protección de datos, ya que no estamos legalmente obligados a ello. / Delegado de protección de datos: NOMBRE, CONTACTO]

Para las listas de invitados que los organizadores llevan en el servicio rige un reparto de funciones propio; véase el apartado 7.

## 2. Resumen

[NOMBRE DEL SERVICIO] es una herramienta con la que los organizadores (parejas y otros particulares, así como empresas, p. ej. wedding planners y organizadores de eventos) crean un dosier de planificación impreso para una boda, una celebración u otro evento: con los datos clave, el calendario de planificación, el programa del día, el reparto del presupuesto, las solicitudes a proveedores, el entorno del lugar de celebración, fotos y el plano de mesas. Además, los organizadores pueden llevar una lista de invitados y, con una suscripción, enviar un enlace para invitados.

Tratamos datos personales solo en la medida necesaria para el funcionamiento del sitio web, la cuenta, la creación de los dosieres de planificación, la lista de invitados y la página de confirmación, la facturación y la seguridad del servicio, o cuando usted ha dado su consentimiento. No vendemos datos ni utilizamos sus contenidos ni los datos de sus invitados para entrenar modelos de IA.

**¿Es usted invitado y ha recibido un enlace para invitados?** La información relevante para usted está en el apartado 7.3.

## 3. Visita al sitio web y alojamiento

Cuando visita el sitio web, nuestro proveedor de alojamiento trata datos técnicamente necesarios: dirección IP, fecha y hora, dirección solicitada, volumen de datos transferido, código de estado, referente e identificador del navegador. Necesitamos estos datos para servir el sitio web, repeler ataques (incluida la limitación de solicitudes por dirección IP) y localizar errores. Para limitar las solicitudes de inicio de sesión, de contraseña y de contacto, nuestra aplicación guarda durante un máximo de dos días un hash no reversible de la dirección IP, formado con una clave secreta, y no la dirección en sí. El mismo plazo máximo de dos días rige para la limitación de respuestas en la página de confirmación (apartado 7.2). [TODO: la página de confirmación guarda actualmente la dirección IP en texto claro en la clave del contador (`services/guests.py`, `rsvp:<id>:<ip>`), no como hash como las demás limitaciones (`security.ip_token`). Corregir el código; hasta entonces la frase anterior no es exacta.]

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (interés legítimo en un funcionamiento seguro y estable).
- Conservación: los registros del servidor se eliminan tras [30 días].
- Destinatario: Google Cloud EMEA Limited, Irlanda (Google Cloud Platform: servidores, base de datos, almacenamiento de archivos, cola de tareas en segundo plano, balanceador de carga). Los servidores están en Fráncfort del Meno (región `europe-west3`). Allí, en servidores propios, generamos también los archivos PDF de los dosieres de planificación.

<!-- if:turnstile -->
### Protección de los formularios contra bots (Cloudflare Turnstile)

El registro, el inicio de sesión, el restablecimiento de contraseña, el formulario de contacto y la página de confirmación para invitados están protegidos contra solicitudes automatizadas (bots) mediante Cloudflare Turnstile. Turnstile solo se carga en las páginas que contienen estos formularios. Al enviar, el servicio comprueba si la solicitud procede de una persona. Para ello, Cloudflare trata su dirección IP, el identificador del navegador (user agent), características técnicas de la conexión cifrada (huella TLS) y la clave y la dirección de nuestro sitio web, y lee información de su navegador con ese fin. La cookie de autorización persistente de Cloudflare (`cf_clearance`, «pre-clearance») está desactivada en nuestro sitio. De Cloudflare solo recibimos el resultado de la comprobación.

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (protección del servicio frente a abusos y spam); § 25, apdo. 2, n.º 2, TDDDG (estrictamente necesario para el servicio que usted solicita). No se pide consentimiento para ello; el aviso de cookies lo indica.
- Proveedor: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, EE. UU. Para la detección de bots, Cloudflare trata los datos por encargo nuestro conforme a su Data Processing Addendum. En la medida en que Cloudflare utiliza los mismos datos para mejorar su detección de bots, Cloudflare es responsable del tratamiento. A la transferencia a EE. UU. se aplica el apartado 16.
- Conservación por Cloudflare: solo el tiempo necesario para estos fines; Cloudflare no indica un plazo fijo.
<!-- endif -->

<!-- if:friendly -->
### Protección de los formularios contra bots (Friendly Captcha)

El registro, el inicio de sesión, el restablecimiento de contraseña, el formulario de contacto y la página de confirmación para invitados están protegidos contra solicitudes automatizadas (bots) mediante Friendly Captcha. Friendly Captcha solo se carga en las páginas que contienen estos formularios y funciona sin cookies y sin seguimiento: su navegador resuelve en segundo plano un pequeño problema de cálculo cuyo resultado se comprueba al enviar. Para ello se transmite su dirección IP al servicio, donde se trata únicamente para la prevención de abusos (limitación de frecuencia) de forma abreviada o seudonimizada. De Friendly Captcha solo recibimos el resultado de la comprobación.

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (protección del servicio frente a abusos y spam); § 25, apdo. 2, n.º 2, TDDDG (estrictamente necesario para el servicio que usted solicita, sin acceso a cookies). No se pide consentimiento para ello; el aviso de cookies lo indica.
- Proveedor: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Alemania. El tratamiento se realiza por encargo nuestro conforme a un contrato de encargo del tratamiento en servidores dentro de la UE; no se produce ninguna transferencia a un tercer país. [TODO: solo es cierto con el punto de acceso de la UE (`NEXT_PUBLIC_FRIENDLY_EU=true` / `FRIENDLY_CAPTCHA_EU=true`); sin ese ajuste se usa el punto de acceso global, cuya ubicación de servidores debe comprobarse.]
- Conservación: solo el tiempo necesario para la prevención de abusos.
<!-- endif -->

## 4. Registro y cuenta

Para una cuenta tratamos: dirección de correo electrónico, contraseña (solo como hash), idioma y región elegidos, y el momento del registro, de la confirmación del correo y del último inicio de sesión. Para las sesiones iniciadas guardamos un identificador de sesión, su caducidad y el identificador del navegador.

Para evitar el abuso del dosier de planificación gratuito, al registrarse guardamos un hash no reversible de su dirección IP, formado con una clave secreta. No guardamos la dirección IP en sí. El hash deja de usarse tras [12 horas] y se elimina en la siguiente comprobación.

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

## 6. Perfil del organizador, dosieres de planificación y archivos

Tratamos los contenidos que usted guarda en el servicio:

- Perfil del organizador: empresa, nombre, teléfono, dirección de correo electrónico pública, sitio web, dirección, texto del aviso legal, logotipo, foto, colores y estilo propio. Estos datos aparecen en la página de contacto del dosier de planificación.
- Dosieres de planificación: nombre y tipo del evento, anfitriones o personas homenajeadas (p. ej. los nombres de la pareja), fecha, hora de inicio y de fin, número previsto de invitados, presupuesto y moneda, estilo y deseos, nombre y dirección del lugar de celebración, tamaño de las mesas, fechas clave, proveedores deseados o contratados (categoría, nombre, nota), calendario de planificación, programa del día, reparto del presupuesto, plantillas de solicitud a proveedores, textos, ajustes de diseño, coordenadas del lugar de celebración y los resultados de la búsqueda del entorno.
- Archivos: documentos PDF subidos (p. ej. un briefing o una oferta del lugar de celebración), imágenes que, a petición suya, tomamos de dicho PDF (hasta [20]), fotos (p. ej. del lugar o un moodboard), planos y los archivos PDF generados.
- Registro de tratamiento: qué pasos automáticos (extracción, planificación, textos, búsqueda del entorno) se han ejecutado para un dosier de planificación y si han tenido éxito.

Los archivos se guardan en un almacenamiento no público y solo se entregan a usuarios autorizados con sesión iniciada mediante enlaces firmados de corta duración. Lo que figura en el dosier impreso o compartido (p. ej. los nombres de sus invitados en el plano de mesas, su número de teléfono, cifras del presupuesto) lo decide usted; tras la descarga ya no tenemos influencia sobre ello.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Conservación: hasta la eliminación del dosier de planificación o de la cuenta.

Sobre la lista de invitados, véase el apartado 7; sobre otros datos personales de terceros en sus contenidos, el apartado 21.

## 7. Lista de invitados y página de confirmación

### 7.1 Lista de invitados

Para cada dosier de planificación puede llevar una lista de invitados (hasta [1.000] entradas por evento). De cada invitado tratamos: nombre, dirección de correo electrónico (opcional), grupo (p. ej. familia, amigos, compañeros), número de acompañantes, información sobre alimentación (p. ej. vegetariano, alergias), estado de la respuesta (pendiente, sí, no), una nota, el origen de la entrada (creada por usted o a través de la página de confirmación) y el momento del último cambio.

Usamos la lista de invitados para la vista general en el servicio, para el plano de mesas y para contar plazas y necesidades alimentarias. En el dosier de planificación (PDF, vista previa y exportación HTML) los nombres de los invitados y de sus acompañantes aparecen en el plano de mesas; la información sobre alimentación aparece **solo en totales**, sin nombres (p. ej. «vegetariano (3)»). Las direcciones de correo electrónico y las notas no se imprimen nunca. La lista de invitados sigue siendo editable tras la primera descarga del dosier; sin embargo, los cambios no aparecen en el PDF ya generado y guardado. Si duplica un dosier de planificación, se copia también la lista de invitados (las respuestas vuelven a «pendiente»).

Al proveedor de IA no le transmitimos de la lista de invitados **ningún nombre, dirección de correo electrónico ni nota**, solo cifras y denominaciones: el número de personas invitadas, el número por grupo (con la denominación de grupo que usted haya asignado) y el número de invitados con necesidades alimentarias (nunca las indicaciones en sí) (véase el apartado 8). Por ello, no utilice nombres como denominación de grupo.

### 7.2 Página de confirmación (enlace para invitados)

Con una suscripción puede crear un enlace para invitados para un evento y facilitarlo a sus invitados. Quien abre el enlace ve el nombre y el tipo del evento, los anfitriones, la fecha, la hora de inicio, el nombre del lugar de celebración y la localidad, pero ningún dato de otros invitados. La página está excluida de los buscadores.

En la página, el invitado indica: nombre, dirección de correo electrónico (opcional), si asistirá, el número de acompañantes, información sobre alimentación (solo si asiste) y un mensaje para los anfitriones (opcional). La respuesta se incorpora a la lista de invitados del organizador. Si la dirección de correo electrónico o, sin ella, el nombre coincide con una entrada de la lista, se actualiza esa entrada; en caso contrario se crea una nueva. [TODO: como la coincidencia también se hace solo por nombre, cualquiera que conozca el enlace puede sobrescribir la respuesta de otro invitado introduciendo su nombre. Revisar la coincidencia y la protección contra sobrescritura (art. 5, apdo. 1, letra f), y art. 32 RGPD).] No enviamos correos electrónicos a los invitados.

La página está protegida por una comprobación antibots (apartado 3) y por un límite de respuestas por dirección IP y evento ([30] por hora). El organizador puede desactivar el enlace en cualquier momento; las respuestas ya dadas se conservan en la lista de invitados. Un enlace existente sigue siendo válido tras el fin de la suscripción hasta que el organizador lo desactive o se elimine el dosier de planificación.

### 7.3 Información para invitados

Esta información se dirige a las personas cuyos datos ha incluido un organizador en su lista de invitados o que han respondido a través de la página de confirmación (arts. 13 y 14 RGPD).

- **Responsable** de sus datos en la lista de invitados es el organizador que le ha invitado o que lleva la lista de invitados en el servicio (puede ser también un wedding planner u organizador de eventos contratado). La página de confirmación indica los anfitriones del evento, pero no la cuenta que lleva la lista. [TODO: comprobar si la página de confirmación debe indicar el responsable con sus datos de contacto (art. 13, apdo. 1, letra a), RGPD), p. ej. a partir del perfil del organizador.] Ponemos el servicio a su disposición y tratamos sus datos [por su encargo (art. 28 RGPD)]. [TODO: aclarar el reparto de funciones. (1) Empresas como organizadores (p. ej. organizadores de eventos): el organizador es responsable y nosotros encargados; se necesita contrato de encargo (véanse las condiciones generales, § 19). (2) Particulares (p. ej. una pareja): por lo general se les aplica la excepción doméstica (art. 2, apdo. 2, letra c), RGPD), por lo que no son responsables en el sentido del RGPD; un contrato de encargo con ellos carece de objeto, y para nuestro propio tratamiento (considerando 18) podríamos ser nosotros los responsables. (3) Para la página de confirmación, que diseñamos y operamos y en la que recogemos los datos directamente de los invitados, cabe también la corresponsabilidad (art. 26 RGPD). Según el resultado, adaptar este apartado, el apartado 1 y el aviso de la página de confirmación.]
- **Origen de los datos:** o bien el organizador le ha incluido él mismo en la lista (nombre y, en su caso, dirección de correo electrónico, grupo, acompañantes, alimentación, nota), o bien usted ha respondido a través de la página de confirmación.
- **Fines:** planificación del evento por el organizador, en particular la vista general de confirmaciones y cancelaciones, el plano de mesas y el catering.
- **Base jurídica:** [art. 6, apdo. 1, letra f), RGPD (interés legítimo del organizador en planificar su evento); para los datos facilitados a través de la página de confirmación, también art. 6, apdo. 1, letra b), RGPD (gestión de la invitación a petición suya)]. Para la información sobre alimentación que revele datos de salud o religión, véase 7.4. [TODO: fijar las bases jurídicas una vez aclaradas las funciones.]
- **Destinatarios:** el organizador y, en la medida en que facilite el dosier de planificación, las personas a las que se lo muestre (en el plano de mesas solo su nombre, sin dirección de correo electrónico). Por nuestra parte: nuestro proveedor de alojamiento Google Cloud (apartado 3) y el proveedor de la comprobación antibots (apartado 3). El proveedor de IA no recibe nombres, solo cifras y denominaciones de grupo y, de la alimentación, solo cuántos invitados indicaron algo (apartado 8).
- **Conservación:** hasta que el organizador elimine su entrada, el dosier de planificación o su cuenta, a más tardar con la eliminación automática de la cuenta (apartado 17). Actualmente no hay eliminación automática tras el día del evento. [TODO: fijar e implantar un plazo de supresión de los datos de invitados tras la fecha del evento (limitación del plazo de conservación, art. 5, apdo. 1, letra e), RGPD), p. ej. [3] meses después del día del evento.]
- **Sus derechos:** tiene los derechos indicados en el apartado 18. Lo mejor es dirigirse al organizador. También puede dirigirse a nosotros ([CORREO DE PRIVACIDAD]); en ese caso trasladaremos su solicitud al organizador [y le ayudaremos a responderla]. Puede cambiar su respuesta en la página de confirmación respondiendo de nuevo con el mismo nombre o la misma dirección de correo electrónico. Tiene además derecho a presentar una reclamación (apartado 19).
- **Obligación de facilitar datos:** los datos son voluntarios. Para responder a través de la página de confirmación es necesario su nombre; todos los demás campos pueden quedar vacíos.

[TODO: el aviso de la página de confirmación (`messages/*.json`, `rsvp.privacy`, mostrado en `components/common/RsvpForm.tsx`) no enlaza esta política de privacidad y dice «No se comparte con nadie más». Eso no es exacto (proveedor de alojamiento, comprobación antibots, información agregada al proveedor de IA). Adaptar el aviso y añadir un enlace a este apartado (ancla 7.3); el aviso debería verse antes de enviar y nombrar al organizador como responsable. Para los invitados que el propio organizador introduce, la obligación de información del art. 14 RGPD recae en el responsable; ofrecer a los organizadores en el servicio una plantilla para esa información.]

### 7.4 Información sobre alimentación (categorías especiales)

La información sobre alimentación puede contener datos de salud (p. ej. alergias, celiaquía, diabetes) o indicios de convicciones religiosas (p. ej. halal, kosher). Son categorías especiales de datos personales según el art. 9 RGPD. Tratamos esta información solo para que el organizador pueda planificar el catering. En el dosier de planificación aparece solo en totales y sin nombres; al proveedor de IA solo llega el número de invitados que han indicado algo, nunca las indicaciones en sí. En eventos pequeños, una indicación puede aun así atribuirse a una persona.

Indique solo lo que importa para la comida (p. ej. «sin frutos secos» en lugar de un diagnóstico).

- Base jurídica: [art. 9, apdo. 2, letra a), RGPD (consentimiento explícito) para la información que un invitado facilita él mismo a través de la página de confirmación.] La página de confirmación pide para ello un consentimiento separado, con una casilla no premarcada; sin él, la indicación no se guarda. Guardamos el momento del consentimiento. Si el organizador modifica después la indicación, deja de estar cubierta por el consentimiento. [TODO: para la información que introduce el propio organizador, aclarar la base jurídica (excepción doméstica para particulares; en empresas suele ser necesario el consentimiento de los invitados; la aplicación se lo indica al organizador). Comprobar si es necesaria una evaluación de impacto (art. 35 RGPD).]
- Retirada: los invitados pueden retirar su consentimiento en cualquier momento con efectos para el futuro: respondiendo de nuevo en la página de confirmación sin esta indicación (con el mismo correo electrónico), o frente al organizador o frente a nosotros. La indicación se elimina entonces de la lista de invitados. No asistir también la elimina.

## 8. Tratamiento con inteligencia artificial

Para cuatro tareas enviamos contenidos a un proveedor de IA:

1. **Extracción de un PDF subido** (p. ej. un briefing, una oferta del lugar de celebración): el texto del documento (hasta 30 páginas o 60.000 caracteres). Antes del envío eliminamos automáticamente del texto las direcciones de correo electrónico, los números de teléfono y los datos bancarios (IBAN). Todo lo demás llega al proveedor sin cambios, incluidos nombres (p. ej. de los homenajeados, de personas de contacto o, si el documento los contiene, de invitados). En los PDF escaneados sin texto legible enviamos en su lugar imágenes de las primeras [4] páginas; de las imágenes no podemos eliminar nada automáticamente.
2. **Planificación** (calendario de planificación, programa del día, reparto del presupuesto, plantillas de solicitud): los datos del evento (nombre, tipo, anfitriones, fecha, horas, invitados previstos, presupuesto, estilo, nombre del lugar, de la dirección solo localidad y país, fechas clave, proveedores con nombres y notas) y de la lista de invitados solo cifras, denominaciones de grupo y el número de invitados con necesidades alimentarias (nunca las indicaciones en sí), **nunca nombres, direcciones de correo electrónico ni notas de invitados** (véase el apartado 7).
3. **Introducción, texto sobre el lugar y línea de contacto:** los datos del evento (sin el plan del n.º 2), su nombre y su empresa del perfil del organizador, los nombres y distancias de los lugares cercanos encontrados y, para la introducción, hasta [8] fotos reducidas. Si ha elegido «No imprimir la dirección exacta», omitimos la calle y el número. Para ello no enviamos ningún dato de la lista de invitados.
4. **Propuestas de diseño:** solo datos generales sin referencia personal (tipo de evento, número de invitados, estilo, localidad, idioma, color de marca, número de fotos).

Indicamos al modelo que no invente nombres de proveedores, precios ni direcciones. El proveedor trata los datos por encargo nuestro y no puede utilizarlos para entrenar sus modelos.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD (usted utiliza estas funciones al activarlas). Para la información sobre alimentación, véase el apartado 7.4.
- Proveedor (uno, según la configuración): [Anthropic, PBC, 548 Market Street, San Francisco, CA 94104, EE. UU., o Anthropic Ireland, Limited, Irlanda] [y/o OpenAI Ireland Limited, Irlanda / OpenAI, L.L.C., EE. UU.]. [TODO: indicar el proveedor y la parte contratante realmente utilizados (seleccionable en el código mediante `AI_PROVIDER`; la configuración de producción actual usa Anthropic). Comprobar si el contrato (condiciones comerciales y DPA) excluye el entrenamiento.] El tratamiento tiene lugar [en EE. UU.]; sobre la transferencia, véase el apartado 16.
- Conservación por el proveedor: [TODO: indicar según contrato, p. ej. hasta 30 días para la detección de abusos, o conservación cero si se ha acordado].
- Los contenidos generados por IA están marcados como tales en el servicio; puede revisarlos y modificarlos antes de usarlos. No se toman decisiones automatizadas sobre personas.

## 9. Búsqueda del entorno y mapas (Google Maps Platform)

**En nuestro servidor.** Para la búsqueda de la dirección, nuestros servidores envían la dirección del lugar de celebración a Google Maps Platform (Geocoding API) y buscan después con las coordenadas lugares del entorno (Places API: alojamiento para invitados, floristerías, panaderías y pastelerías, peluquería y estética, restaurantes, transporte público, aparcamiento). Para el mapa del PDF, nuestro generador de PDF carga una imagen de mapa (Static Maps API) con las coordenadas. Su dirección IP no se transmite a Google. Google trata estos datos conforme a las condiciones de Google Maps Platform [como responsable independiente / TODO: comprobar la función de Google].

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.

**En su navegador, solo con consentimiento.** El mapa interactivo del paso «Lugar y fotos» y la imagen del mapa en la vista previa y en la exportación HTML se cargan directamente desde Google. Google recibe así su dirección IP y datos del navegador. Esto solo ocurre cuando usted lo ha aceptado en el aviso de cookies o mediante «Cargar mapa de Google». Sin consentimiento verá un mapa estilizado para el que no se carga nada de Google. La página de confirmación para invitados no contiene ningún mapa.

- Base jurídica: art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG. Puede retirarlo en cualquier momento en «Ajustes de cookies» en el pie de página o directamente en el mapa.
- Proveedor: Google Cloud EMEA Limited, Irlanda; posible transferencia a EE. UU., véase el apartado 16.

## 10. Pagos

Los pagos los gestiona Stripe. Los datos de pago (p. ej. el número de tarjeta) los introduce usted directamente en Stripe; nosotros no los recibimos ni los guardamos. Transmitimos a Stripe su dirección de correo electrónico y los datos del pedido. Durante el pago, Stripe recoge su nombre, su dirección de facturación y, si la indica, su número de IVA, para calcular el IVA y emitir la factura. Guardamos el número de cliente de Stripe, los pedidos, el estado de la suscripción y las facturas. Stripe trata parte de los datos bajo su propia responsabilidad, por ejemplo para la prevención del fraude y el cumplimiento de sus propias obligaciones legales. Los datos de sus invitados no se transmiten a Stripe.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD; para la conservación de facturas, art. 6, apdo. 1, letra c), RGPD en relación con el § 147 AO y el § 257 HGB.
- Proveedor: Stripe Payments Europe, Limited, Irlanda.
- Conservación: facturas y justificantes contables [8 o 10 años] según los plazos legales de conservación; nosotros los eliminamos a los 10 años (véase el apartado 17).

## 11. Correos electrónicos

Enviamos los correos necesarios para el servicio: confirmación de la dirección de correo, restablecimiento de la contraseña, avisos sobre el fin de una suscripción y recordatorios antes de la eliminación de la cuenta y los contenidos. No enviamos publicidad por correo electrónico sin su consentimiento específico. No enviamos correos a los invitados de su lista.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Proveedor: [PROVEEDOR DE CORREO, DOMICILIO]. [TODO: la configuración actual envía a través del servidor SMTP de Resend (`smtp.resend.com`); indicar los datos de la empresa, la ubicación de los servidores y la base de la transferencia.]

## 12. Formulario de soporte y contacto

Si nos escribe a través del formulario de soporte o por correo electrónico, tratamos su nombre (opcional), dirección de correo electrónico, asunto, mensaje, idioma y, si ha iniciado sesión, la vinculación con su cuenta. Para proteger frente a abusos, el número de mensajes por dirección IP está limitado.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD para consultas relativas a un contrato; en los demás casos, art. 6, apdo. 1, letra f), RGPD (respuesta a consultas).
- Conservación: 12 meses (365 días) desde la recepción del mensaje; los mensajes vinculados a la cuenta, a más tardar hasta la eliminación de la cuenta.

## 13. Cookies y almacenamiento local

Las entradas técnicamente necesarias las establecemos sin consentimiento (§ 25, apdo. 2, n.º 2, TDDDG; art. 6, apdo. 1, letra f), RGPD). Todas las demás, solo si usted ha dado su consentimiento en el aviso de cookies (§ 25, apdo. 1, TDDDG; art. 6, apdo. 1, letra a), RGPD). El aviso de cookies aparece también en la página de confirmación para invitados.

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

Solo con su consentimiento utilizamos Google Analytics 4 para entender cómo se usa el sitio web. Para ello se instalan cookies y se transmiten a Google datos de uso (páginas visitadas, ubicación aproximada, datos del dispositivo y del navegador, dirección IP abreviada). Sin consentimiento, el script de análisis no se carga. Si retira su consentimiento, dejamos de medir y eliminamos las cookies de Analytics de este sitio. [TODO: comprobar si Analytics debe funcionar en la página de confirmación; la dirección de la página contiene la clave de acceso del enlace para invitados (`/rsvp/<token>`), que así se transmitiría a Google. Recomendación: no medir en esta página o acortar la ruta antes del envío.]

- Base jurídica: art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG.
- Proveedor: Google Ireland Limited, Irlanda.
- Conservación en Google: [2 / 14 meses según el ajuste en Analytics].
<!-- Suprimir este apartado si no se usa Google Analytics (sin ID de medición configurado). -->

## 15. Enlaces de recomendación

Si llega a nosotros a través de un enlace de recomendación (`?ref=…`), conservamos el código en la memoria de su navegador durante su visita y, si se registra, lo guardamos en su cuenta para poder atribuir la recomendación. Solo con su consentimiento guardamos además el código en una cookie durante 30 días, para que cuente también en una visita posterior. Quien recomienda conoce [solo el número de registros y clientes de pago captados, no su identidad].

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (atribución de recomendaciones); para la cookie, art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG.

## 16. Destinatarios y transferencias a terceros países

Utilizamos los proveedores de servicios indicados en los apartados 3 a 14. Con los proveedores que tratan datos por encargo nuestro existen contratos de encargo del tratamiento conforme al art. 28 RGPD. [En la medida en que tratamos datos de invitados por encargo de un organizador, estos proveedores son nuestros subencargados.]

Algunos proveedores o sus sociedades del grupo tienen su sede en EE. UU. (Google, Stripe, el proveedor de IA [Anthropic / OpenAI], [Cloudflare], [proveedor de correo]). En particular, los contenidos que enviamos al proveedor de IA (apartado 8) se tratan [en EE. UU.]. Basamos la transferencia en la decisión de adecuación de la Comisión Europea sobre el Marco de Privacidad de Datos UE-EE. UU., en la medida en que el destinatario esté certificado, y en los demás casos en las cláusulas contractuales tipo de la Comisión Europea (art. 46, apdo. 2, letra c), RGPD). Puede obtener una copia de las garantías previa solicitud. [TODO: comprobar e indicar para cada proveedor si está certificado conforme al Marco de Privacidad de Datos o si se han acordado cláusulas contractuales tipo.]

Para notificaciones internas sobre nuevos registros y pagos utilizamos el servicio de mensajería Telegram (Telegram FZ-LLC, Dubái, Emiratos Árabes Unidos). Allí solo transmitimos el identificador interno de la cuenta, el tipo de registro o de compra y el importe del pago, sin nombres, sin direcciones de correo electrónico y sin datos de invitados. Base jurídica: art. 6, apdo. 1, letra f), RGPD (conocimiento puntual de las operaciones comerciales); base de la transferencia: [TODO: aclarar cláusulas contractuales tipo o similar; no existe decisión de adecuación para los EAU].
<!-- Suprimir este párrafo si no hay notificaciones de Telegram configuradas (TELEGRAM_BOT_TOKEN sin definir). Con TELEGRAM_SHOW_EMAIL=true se transmitiría también la dirección de correo: adaptar entonces el texto. -->

Por lo demás, solo comunicamos datos cuando estamos legalmente obligados o es necesario para hacer valer derechos.

## 17. Plazo de conservación y supresión

- **Cuenta con suscripción:** los datos se conservan mientras dure la suscripción. 30 días después de su fin se eliminan la cuenta, los dosieres de planificación, las listas de invitados y los archivos. Le informamos al terminar la suscripción y se lo recordamos de nuevo por correo 7 días antes de la eliminación.
- **Cuenta sin suscripción:** tras 6 meses sin iniciar sesión le enviamos un aviso. Si no inicia sesión en 30 días, se eliminan la cuenta, los dosieres de planificación, las listas de invitados y los archivos.
- **Eliminación por usted:** puede eliminar usted mismo en cualquier momento invitados concretos, dosieres de planificación concretos (con su lista de invitados) y toda su cuenta. Antes debe cancelar una suscripción en curso.
- **Listas de invitados:** se eliminan junto con el dosier de planificación o la cuenta. [TODO: véase el apartado 7.3, plazo de supresión tras el día del evento.]
- **Facturas y pedidos:** se conservan durante el plazo legal de conservación, pero tras la eliminación de la cuenta ya no están vinculados a ninguna cuenta, y después se eliminan (por nosotros, a los 10 años). El registro de cliente en Stripe (correo electrónico, nombre, dirección) lo eliminamos junto con la cuenta; Stripe conserva las facturas emitidas en el marco de sus obligaciones legales.
- **Mensajes de soporte:** se eliminan a los 12 meses.
- **Contadores para limitar solicitudes:** se eliminan como máximo a los dos días.
- **Sesiones:** caducan a los 30 días. Los enlaces de confirmación del correo son válidos 48 horas; los de restablecimiento de contraseña, 60 minutos.
- **Copias de seguridad:** se sobrescriben a los [7 días]. [TODO: comprobar la conservación de las copias de seguridad de Cloud SQL en la configuración.]

## 18. Sus derechos

Tiene derecho de acceso (art. 15 RGPD), rectificación (art. 16), supresión (art. 17), limitación del tratamiento (art. 18), portabilidad de los datos (art. 20) y oposición a los tratamientos basados en intereses legítimos (art. 21). Puede retirar en cualquier momento un consentimiento dado, con efectos para el futuro (art. 7, apdo. 3).

Escríbanos a [CORREO DE PRIVACIDAD]. Respondemos en el plazo de un mes. Puede descargar usted mismo en cualquier momento una copia de sus datos guardados en un archivo JSON, en su perfil, en «Sus datos»; en ella figuran los archivos subidos, y los propios archivos los facilitamos previa solicitud. [TODO: las listas de invitados no están incluidas actualmente en este archivo (`services/data_export.py`); añadirlas u ofrecer una exportación propia de la lista de invitados.]

Si es usted invitado, diríjase para ejercer sus derechos al organizador (véase el apartado 7.3).

## 19. Derecho a presentar una reclamación

Puede presentar una reclamación ante una autoridad de control de protección de datos (art. 77 RGPD), por ejemplo ante la autoridad competente para nosotros: [NOMBRE Y DIRECCIÓN DE LA AUTORIDAD REGIONAL DE PROTECCIÓN DE DATOS].

## 20. Obligación de facilitar datos, decisiones automatizadas

Para una cuenta es necesario indicar una dirección de correo electrónico; sin ella no podemos prestar el servicio. Todos los demás datos son voluntarios, salvo que se necesiten para el dosier de planificación correspondiente. No se toman decisiones automatizadas, incluida la elaboración de perfiles, en el sentido del art. 22 RGPD; el plano de mesas es una propuesta que el organizador revisa él mismo.

## 21. Datos personales de terceros en sus contenidos

Además de la lista de invitados (apartado 7), sus contenidos pueden incluir datos de otras personas, como los nombres de los homenajeados, nombres y notas sobre proveedores y personas de contacto, personas que aparecen en fotos o datos de un documento subido. Usted es responsable de estos datos; solo puede incluirlos si está autorizado para ello y, cuando sea necesario, debe informar usted mismo a las personas afectadas. En la medida en que utilice el servicio como empresario, tratamos estos datos por encargo suyo conforme al contrato de encargo del tratamiento (art. 28 RGPD), que forma parte de nuestras condiciones generales. [TODO: revisar jurídicamente el reparto de funciones para organizadores particulares (consumidores), véase el apartado 7.3.] Elimine antes de subirlos los datos que no sean necesarios para el dosier de planificación.

## 22. Cambios

Adaptamos esta política de privacidad cuando cambian el servicio o la situación jurídica. Rige la versión publicada aquí en cada momento.
