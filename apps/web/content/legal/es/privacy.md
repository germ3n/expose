# Política de privacidad

> BORRADOR, 14 de octubre de 2026, debe revisarlo un abogado antes de publicarse. Traducción de `../de/privacy.md`; la versión alemana es la vinculante. Los datos entre [corchetes] deben completarse; [TODO: …] señala puntos pendientes.

## 1. Responsable

El responsable del tratamiento de datos en [DOMINIO] en el sentido del Reglamento General de Protección de Datos (RGPD) es:

[RAZÓN SOCIAL CON FORMA JURÍDICA]
[DIRECCIÓN]
Correo electrónico: [CORREO DE PRIVACIDAD]

[No hemos designado un delegado de protección de datos, ya que no estamos legalmente obligados a ello. / Delegado de protección de datos: NOMBRE, CONTACTO]

## 2. Resumen

[NOMBRE DEL SERVICIO] es una herramienta con la que los anfitriones de alojamientos vacacionales (empresas y particulares) crean un libro de bienvenida impreso para sus huéspedes: con la llegada, el wifi, las normas de la casa, recomendaciones de la zona y fotos. Tratamos datos personales solo en la medida necesaria para el funcionamiento del sitio web, la cuenta, la creación de los libros de bienvenida, la facturación y la seguridad del servicio, o cuando usted ha dado su consentimiento. Sus huéspedes no utilizan el servicio; no tratamos datos suyos. No vendemos datos ni utilizamos sus contenidos para entrenar modelos de IA.

## 3. Visita al sitio web y alojamiento

Cuando visita el sitio web, nuestro proveedor de alojamiento trata datos técnicamente necesarios: dirección IP, fecha y hora, dirección solicitada, volumen de datos transferido, código de estado, referente e identificador del navegador. Necesitamos estos datos para servir el sitio web, repeler ataques (incluida la limitación de solicitudes por dirección IP) y localizar errores. Para limitar las solicitudes de inicio de sesión, de contraseña y de contacto, nuestra aplicación guarda durante un máximo de dos días un hash no reversible de la dirección IP, formado con una clave secreta, y no la dirección en sí.

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (interés legítimo en un funcionamiento seguro y estable).
- Conservación: los registros del servidor se eliminan tras [30 días].
- Destinatario: Google Cloud EMEA Limited, Irlanda (Google Cloud Platform: servidores, base de datos, almacenamiento de archivos, cola de tareas en segundo plano, balanceador de carga). Los servidores están en Fráncfort del Meno (región `europe-west3`). Allí, en servidores propios, generamos también los archivos PDF de los libros de bienvenida.

<!-- if:turnstile -->
### Protección de los formularios contra bots (Cloudflare Turnstile)

El registro, el inicio de sesión, el restablecimiento de contraseña y el formulario de contacto están protegidos contra solicitudes automatizadas (bots) mediante Cloudflare Turnstile. Turnstile solo se carga en las páginas que contienen estos formularios. Al enviar, el servicio comprueba si la solicitud procede de una persona. Para ello, Cloudflare trata su dirección IP, el identificador del navegador (user agent), características técnicas de la conexión cifrada (huella TLS) y la clave y la dirección de nuestro sitio web, y lee información de su navegador con ese fin. La cookie de autorización persistente de Cloudflare (`cf_clearance`, «pre-clearance») está desactivada en nuestro sitio. De Cloudflare solo recibimos el resultado de la comprobación.

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (protección del servicio frente a abusos y spam); § 25, apdo. 2, n.º 2, TDDDG (estrictamente necesario para el servicio que usted solicita). No se pide consentimiento para ello; el aviso de cookies lo indica.
- Proveedor: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, EE. UU. Para la detección de bots, Cloudflare trata los datos por encargo nuestro conforme a su Data Processing Addendum. En la medida en que Cloudflare utiliza los mismos datos para mejorar su detección de bots, Cloudflare es responsable del tratamiento. A la transferencia a EE. UU. se aplica el apartado 15.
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

Para evitar el abuso del libro de bienvenida gratuito, al registrarse guardamos un hash no reversible de su dirección IP, formado con una clave secreta. No guardamos la dirección IP en sí. El hash deja de usarse tras [12 horas] y se elimina en la siguiente comprobación.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD (contrato); para el hash de la IP, art. 6, apdo. 1, letra f), RGPD (protección frente a abusos).
- Conservación: hasta la eliminación de la cuenta, véase el apartado 16.

## 5. Inicio de sesión con Google

Puede iniciar sesión opcionalmente con su cuenta de Google. Solo cuando hace clic en el botón se le redirige a Google; antes no se transmiten datos a Google. Tras su aceptación en Google recibimos su dirección de correo electrónico, su estado de verificación y su identificador de usuario de Google. No recibimos su contraseña de Google.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Proveedor: Google Ireland Limited, Irlanda.

<!-- if:facebook -->
### Inicio de sesión con Facebook

También puede iniciar sesión con su cuenta de Facebook. Solo cuando hace clic en el botón se le redirige a Facebook; antes no se transmiten datos a Meta y en nuestras páginas no hay ningún script de Facebook. Tras su aceptación en Facebook recibimos su identificador de usuario de Facebook y la dirección de correo electrónico que haya confirmado allí. No solicitamos más datos del perfil ni recibimos su contraseña de Facebook. En ese proceso, Meta sabe que usted inicia sesión con nosotros y lo trata bajo su propia responsabilidad.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Proveedor: Meta Platforms Ireland Limited, Irlanda.
<!-- endif -->

<!-- if:apple -->
### Inicio de sesión con Apple

También puede iniciar sesión con su ID de Apple. Igualmente, solo se le redirige a Apple cuando hace clic en el botón. De Apple recibimos un identificador de usuario y una dirección de correo electrónico; si en Apple elige «Ocultar mi correo electrónico», se trata de una dirección de reenvío creada por Apple. No solicitamos su nombre ni recibimos su contraseña de Apple.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Proveedor: Apple Distribution International Ltd., Irlanda.
<!-- endif -->

## 6. Perfil de anfitrión, libros de bienvenida y archivos

Tratamos los contenidos que usted guarda en el servicio:

- Perfil de anfitrión: empresa, nombre, teléfono, correo electrónico público, sitio web, dirección, texto de aviso legal, logotipo, foto, colores y estilo propio. Estos datos aparecen en la página de contacto del libro de bienvenida.
- Libros de bienvenida: datos del alojamiento (nombre, tipo, dirección, número de huéspedes, dormitorios y baños), horarios e instrucciones de entrada y salida (pueden contener códigos de puerta o de caja de llaves), nombre y contraseña del wifi, aparcamiento, número de emergencias, normas de la casa, información útil («bueno saber»), hasta 10 lugares favoritos propios con recomendaciones, textos, ajustes de diseño, coordenadas del alojamiento y resultados de la búsqueda de lugares cercanos.
- Archivos: documentos PDF subidos (p. ej., un manual de la casa), fotos del alojamiento y planos, imágenes que usted incorpora desde un PDF o un anuncio, y los archivos PDF generados.
- Registro de procesamiento: qué pasos automáticos (extracción, importación, textos, búsqueda de lugares cercanos) se han ejecutado para un libro de bienvenida y si han tenido éxito.

Los archivos se guardan en un almacenamiento no público y solo se entregan a usuarios autorizados con sesión iniciada mediante enlaces firmados de corta duración. Lo que figure en el libro de bienvenida impreso o compartido (p. ej., códigos de acceso, contraseña del wifi, su número de teléfono) lo decide usted; tras la descarga, ya no tenemos influencia sobre ello.

**Importación desde un anuncio.** Si introduce la dirección de un anuncio público, nuestro servidor descarga esa única página, lee su texto y, si usted lo desea, sus imágenes, e incorpora hasta [12] imágenes como fotos.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Conservación: hasta la eliminación del libro de bienvenida o de la cuenta.

Sobre los datos personales de terceros en sus contenidos, véase el apartado 20.

## 7. Tratamiento con inteligencia artificial

Para tres tareas enviamos contenidos a un proveedor de IA:

1. **Extracción de un PDF subido e importación de un anuncio:** el texto del documento o de la página del anuncio (hasta 60.000 caracteres). Antes del envío eliminamos automáticamente del texto las direcciones de correo electrónico, los números de teléfono y los datos bancarios (IBAN). Todo lo demás llega al proveedor sin cambios, incluidos nombres y, si el documento los contiene, códigos de acceso o contraseñas de wifi. En los PDF escaneados sin texto legible enviamos en su lugar imágenes de las primeras [4] páginas; de las imágenes no podemos eliminar nada automáticamente.
2. **Mensaje de bienvenida, guía del entorno y línea de contacto:** los datos del alojamiento, su nombre y su empresa del perfil de anfitrión, los nombres y distancias de los lugares cercanos encontrados, sus lugares favoritos con recomendaciones y, para el mensaje de bienvenida, hasta [8] fotos reducidas del alojamiento. **Nunca** enviamos para ello la contraseña del wifi, las instrucciones de entrada y salida ni el número de emergencias. Si ha elegido «No imprimir la dirección exacta», omitimos la calle y el número.
3. **Propuestas de diseño:** solo datos generales sin referencia personal (tipo de alojamiento, número de huéspedes, localidad, idioma, color de marca, número de fotos).

Indicamos al modelo que no devuelva nombres ni datos de contacto. El proveedor trata los datos por encargo nuestro y no puede utilizarlos para entrenar sus modelos.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD (usted utiliza estas funciones al activarlas).
- Proveedor (uno, según la configuración): [Anthropic, PBC, 548 Market Street, San Francisco, CA 94104, EE. UU., o Anthropic Ireland, Limited, Irlanda] [y/o OpenAI Ireland Limited, Irlanda / OpenAI, L.L.C., EE. UU.]. [TODO: indicar el proveedor y la parte contratante realmente utilizados (seleccionable en el código mediante `AI_PROVIDER`; la configuración de producción actual usa Anthropic). Comprobar que el contrato (condiciones comerciales y DPA) excluye el entrenamiento.] El tratamiento se realiza [en EE. UU.]; sobre la transferencia, véase el apartado 15.
- Conservación por el proveedor: [TODO: indicar según el contrato, p. ej. hasta 30 días para detectar abusos, o conservación cero si se ha acordado].
- Los contenidos generados por IA están señalados como tales en el servicio; puede revisarlos y modificarlos antes de usarlos. No se toman decisiones automatizadas sobre personas.

## 8. Búsqueda de lugares cercanos y mapas (Google Maps Platform)

**En nuestro servidor.** Para localizar la dirección, nuestros servidores envían la dirección del alojamiento a Google Maps Platform (Geocoding API) y después buscan lugares cercanos con las coordenadas (Places API: compras, comida, transporte, salud, lugares de interés, naturaleza, ocio nocturno). Para el mapa del PDF, nuestro generador de PDF carga una imagen de mapa (Static Maps API) con las coordenadas. En este proceso no se transmite su dirección IP a Google. Google trata estos datos conforme a las condiciones de Google Maps Platform [como responsable propio / TODO: comprobar el papel de Google].

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.

**En su navegador, solo con consentimiento.** El mapa interactivo del paso «Entorno» y la imagen del mapa en la vista previa y en la exportación HTML se cargan directamente desde Google. Google recibe su dirección IP y datos del navegador. Esto solo ocurre después de que usted haya aceptado en el aviso de cookies o mediante «Cargar mapa de Google». Sin consentimiento verá un mapa estilizado para el que no se carga nada de Google.

- Base jurídica: art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG. Puede retirarlo en cualquier momento en «Ajustes de cookies» en el pie de página o directamente en el mapa.
- Proveedor: Google Cloud EMEA Limited, Irlanda; es posible una transferencia a EE. UU., véase el apartado 15.

## 9. Pagos

Los pagos los gestiona Stripe. Los datos de pago (p. ej., el número de tarjeta) los introduce usted directamente en Stripe; nosotros no los recibimos ni los guardamos. Transmitimos a Stripe su dirección de correo electrónico y los datos del pedido. Durante el pago, Stripe recoge su nombre, su dirección de facturación y, si la indica, su número de IVA, para calcular el IVA y emitir la factura. Guardamos el número de cliente de Stripe, los pedidos, el estado de la suscripción y las facturas. Stripe trata parte de los datos bajo su propia responsabilidad, por ejemplo para prevenir el fraude y cumplir sus propias obligaciones legales.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD; para la conservación de facturas, art. 6, apdo. 1, letra c), RGPD en relación con el § 147 AO y el § 257 HGB.
- Proveedor: Stripe Payments Europe, Limited, Irlanda.
- Conservación: facturas y justificantes contables [8 o 10 años] según los plazos legales de conservación; en nuestros sistemas se eliminan a los 10 años (véase el apartado 16).

## 10. Correos electrónicos

Enviamos los correos necesarios para el servicio: confirmación de la dirección de correo, restablecimiento de la contraseña, avisos sobre el fin de una suscripción y recordatorios antes de la eliminación de la cuenta y los contenidos. No enviamos publicidad por correo electrónico sin su consentimiento específico.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Proveedor: [PROVEEDOR DE CORREO, SEDE]. [TODO: la configuración actual envía a través del servidor SMTP de Resend (`smtp.resend.com`); indicar datos de la empresa, ubicación de los servidores y base de la transferencia.]

## 11. Formulario de soporte y contacto

Si nos escribe mediante el formulario de soporte o por correo electrónico, tratamos su nombre (opcional), su dirección de correo electrónico, el asunto, el mensaje, el idioma y, si ha iniciado sesión, la vinculación con su cuenta. Para evitar abusos, el número de mensajes por dirección IP está limitado.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD para consultas relativas a un contrato; en los demás casos, art. 6, apdo. 1, letra f), RGPD (respuesta a consultas).
- Conservación: 12 meses (365 días) desde la recepción del mensaje; los mensajes vinculados a una cuenta, a más tardar al eliminarse la cuenta.

## 12. Cookies y almacenamiento local

Las entradas técnicamente necesarias se establecen sin consentimiento (§ 25, apdo. 2, n.º 2, TDDDG; art. 6, apdo. 1, letra f), RGPD). Todas las demás, solo si usted ha aceptado en el aviso de cookies (§ 25, apdo. 1, TDDDG; art. 6, apdo. 1, letra a), RGPD).

| Nombre | Tipo | Finalidad | Duración | Consentimiento |
|---|---|---|---|---|
| `session` | cookie | mantiene su sesión iniciada | 30 días | no, necesaria |
| `oauth_state` | cookie | protege el inicio de sesión con Google, Apple o Facebook | 10 minutos | no, necesaria |
| `NEXT_LOCALE` | cookie | recuerda el idioma elegido | [1 año] | no, necesaria |
| `xp-analytics-consent`, `xp-referral-consent`, `xp-maps-consent` | almacenamiento local | recuerdan su elección en el aviso de cookies y cuándo la hizo | 12 meses; después volvemos a preguntar | no, necesarias |
| `theme` | almacenamiento local | recuerda la apariencia clara u oscura | hasta que lo borre | no, necesaria |
| `ref` | cookie | recuerda el enlace de recomendación por el que ha llegado | 30 días | sí |
| `_ga`, `_ga_*` | cookie | Google Analytics | hasta 2 años | sí |

Puede cambiar su elección en cualquier momento en «Ajustes de cookies» en el pie de página.

## 13. Google Analytics

Solo con su consentimiento utilizamos Google Analytics 4 para entender cómo se usa el sitio web. Se instalan cookies y se transmiten a Google datos de uso (páginas visitadas, ubicación aproximada, datos del dispositivo y del navegador, dirección IP abreviada). Sin consentimiento, el script de análisis no se carga. Si retira el consentimiento, detenemos la medición y eliminamos las cookies de Analytics de este sitio web.

- Base jurídica: art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG.
- Proveedor: Google Ireland Limited, Irlanda.
- Conservación por Google: [2 / 14 meses según el ajuste de Analytics].
<!-- Suprimir este apartado si no se utiliza Google Analytics (sin id de medición). -->

## 14. Enlaces de recomendación

Si llega a nosotros a través de un enlace de recomendación (`?ref=…`), mantenemos el código en la memoria de su navegador durante la visita y, si se registra, lo guardamos en su cuenta para poder atribuir la recomendación. Solo con su consentimiento guardamos además el código en una cookie durante 30 días para que también cuente en una visita posterior. Quien recomienda conoce [solo el número de registros y de clientes de pago conseguidos, no su identidad].

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (atribución de recomendaciones); para la cookie, art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG.

## 15. Destinatarios y transferencias a terceros países

Recurrimos a los proveedores indicados en los apartados 3 a 13. Con los proveedores que tratan datos por encargo nuestro existen contratos de encargo del tratamiento conforme al art. 28 RGPD.

Algunos proveedores o sociedades de su grupo tienen su sede en EE. UU. (Google, Stripe, el proveedor de IA [Anthropic / OpenAI], [Cloudflare], [proveedor de correo]). En particular, los contenidos que enviamos al proveedor de IA (apartado 7) se tratan [en EE. UU.]. Basamos las transferencias a ese país en la decisión de adecuación de la Comisión Europea sobre el Marco de Privacidad de Datos UE-EE. UU., cuando el destinatario está certificado, y en los demás casos en las cláusulas contractuales tipo de la Comisión Europea (art. 46, apdo. 2, letra c), RGPD). Puede solicitar una copia de las garantías. [TODO: comprobar e indicar para cada proveedor si está certificado en el Marco de Privacidad de Datos o si se han acordado cláusulas contractuales tipo.]

Para las notificaciones internas sobre nuevos registros y pagos utilizamos el servicio de mensajería Telegram (Telegram FZ-LLC, Dubái, Emiratos Árabes Unidos). Solo le transmitimos el identificador interno de la cuenta, el tipo de registro o de compra y el importe del pago, sin nombres ni direcciones de correo electrónico. Base jurídica: art. 6, apdo. 1, letra f), RGPD (conocimiento inmediato de las operaciones); base de la transferencia: [TODO: aclarar cláusulas contractuales tipo u otra; no existe decisión de adecuación para los EAU].
<!-- Suprimir este párrafo si no hay notificaciones de Telegram configuradas (TELEGRAM_BOT_TOKEN sin definir). Con TELEGRAM_SHOW_EMAIL=true se transmitiría también el correo electrónico: en ese caso, adaptar el texto. -->

Aparte de ello, solo comunicamos datos cuando estamos legalmente obligados o cuando es necesario para hacer valer reclamaciones.

## 16. Conservación y eliminación

- **Cuenta con suscripción:** los datos se conservan mientras la suscripción esté activa. 30 días después de su finalización se eliminan la cuenta, los libros de bienvenida y los archivos. Le avisamos al terminar la suscripción y se lo recordamos de nuevo por correo electrónico 7 días antes de la eliminación.
- **Cuenta sin suscripción:** tras 6 meses sin iniciar sesión enviamos un aviso. Si no inicia sesión en un plazo de 30 días, se eliminan la cuenta, los libros de bienvenida y los archivos.
- **Eliminación por usted:** puede eliminar libros de bienvenida concretos y toda su cuenta en cualquier momento. Una suscripción en curso debe cancelarse antes.
- **Facturas y pedidos:** se conservan durante el plazo legal de conservación, pero tras eliminar la cuenta ya no están vinculados a ninguna cuenta, y después se eliminan (en nuestros sistemas, a los 10 años). El registro de cliente en Stripe (correo electrónico, nombre, dirección) lo eliminamos junto con la cuenta; Stripe conserva las facturas emitidas conforme a sus obligaciones legales.
- **Mensajes de soporte:** se eliminan a los 12 meses.
- **Sesiones:** caducan a los 30 días. Los enlaces de confirmación del correo son válidos durante 48 horas; los de restablecimiento de contraseña, 60 minutos.
- **Copias de seguridad:** se sobrescriben tras [7 días]. [TODO: comprobar en la configuración la conservación de las copias de seguridad de Cloud SQL.]

## 17. Sus derechos

Tiene derecho de acceso (art. 15 RGPD), rectificación (art. 16), supresión (art. 17), limitación del tratamiento (art. 18), portabilidad de los datos (art. 20) y oposición a los tratamientos basados en intereses legítimos (art. 21). Puede retirar un consentimiento en cualquier momento con efectos para el futuro (art. 7, apdo. 3).

Escríbanos a [CORREO DE PRIVACIDAD]. Respondemos en el plazo de un mes. Puede descargar usted mismo en cualquier momento una copia de sus datos guardados en un archivo JSON, en su perfil, en «Sus datos»; en ella figuran los archivos subidos, y los propios archivos los facilitamos previa solicitud.

## 18. Derecho a presentar una reclamación

Puede presentar una reclamación ante una autoridad de control de protección de datos (art. 77 RGPD), por ejemplo la competente para nosotros: [NOMBRE Y DIRECCIÓN DE LA AUTORIDAD DE PROTECCIÓN DE DATOS DEL ESTADO FEDERADO].

## 19. Obligación de facilitar datos, decisiones automatizadas

Para una cuenta es necesaria una dirección de correo electrónico; sin ella no podemos prestar el servicio. Todos los demás datos son voluntarios, salvo que se necesiten para el libro de bienvenida correspondiente. No se toman decisiones automatizadas, incluida la elaboración de perfiles, en el sentido del art. 22 RGPD.

## 20. Datos personales de terceros en sus contenidos

Sus contenidos pueden contener datos de otras personas, por ejemplo nombres y teléfonos de coanfitriones, personal de limpieza o vecinos, personas que aparecen en fotos o datos de un manual de la casa subido. De esos datos es responsable usted, y solo puede incluirlos si está autorizado a ello. Si utiliza el servicio como empresario, los tratamos por encargo suyo conforme al contrato de encargo del tratamiento (art. 28 RGPD) que forma parte de nuestras condiciones generales. [TODO: revisar jurídicamente el reparto de funciones para anfitriones particulares (consumidores).] Elimine antes de la subida los datos que no sean necesarios para el libro de bienvenida.

## 21. Cambios

Actualizamos esta política de privacidad cuando cambian el servicio o la situación jurídica. Se aplica la versión publicada aquí en cada momento.
