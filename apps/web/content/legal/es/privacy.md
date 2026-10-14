# Política de privacidad

> BORRADOR, 14 de octubre de 2026. Traducción de `../de/privacy.md`; la versión alemana es la vinculante. Los datos entre [corchetes] deben completarse.

## 1. Responsable

El responsable del tratamiento de datos en [DOMINIO] en el sentido del Reglamento General de Protección de Datos (RGPD) es:

[RAZÓN SOCIAL CON FORMA JURÍDICA]
[DIRECCIÓN]
Correo electrónico: [CORREO DE PRIVACIDAD]

[No hemos designado un delegado de protección de datos, ya que no estamos legalmente obligados a ello. / Delegado de protección de datos: NOMBRE, CONTACTO]

## 2. Resumen

[NOMBRE DEL SERVICIO] es una herramienta con la que usted crea su currículum. Tratamos datos personales solo en la medida necesaria para el funcionamiento del sitio web, la cuenta, la creación de los currículums, la facturación y la seguridad del servicio, o cuando usted ha dado su consentimiento. No vendemos datos ni utilizamos sus contenidos para entrenar modelos de IA.

## 3. Visita al sitio web y alojamiento

Cuando visita el sitio web, nuestro proveedor de alojamiento trata datos técnicamente necesarios: dirección IP, fecha y hora, dirección solicitada, volumen de datos transferido, código de estado, referente e identificador del navegador. Necesitamos estos datos para servir el sitio web, repeler ataques (incluida la limitación de solicitudes por dirección IP) y localizar errores. Para limitar las solicitudes de inicio de sesión, de contraseña y de contacto, nuestra aplicación guarda durante un máximo de dos días un hash no reversible de la dirección IP, formado con una clave secreta, y no la dirección en sí.

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (interés legítimo en un funcionamiento seguro y estable).
- Conservación: los registros del servidor se eliminan tras [30 días].
- Destinatario: Google Cloud EMEA Limited, Irlanda (Google Cloud Platform: servidores, base de datos, almacenamiento de archivos, balanceador de carga). Los servidores están en Fráncfort del Meno (región `europe-west3`).

<!-- if:turnstile -->
### Protección de los formularios contra bots (Cloudflare Turnstile)

El registro, el restablecimiento de contraseña y el formulario de contacto están protegidos contra solicitudes automatizadas (bots) mediante Cloudflare Turnstile. Turnstile solo se carga en las páginas que contienen estos formularios. Al enviar, el servicio comprueba si la solicitud procede de una persona. Para ello, Cloudflare trata su dirección IP, el identificador del navegador (user agent), características técnicas de la conexión cifrada (huella TLS) y la clave y la dirección de nuestro sitio web, y lee información de su navegador con ese fin. La cookie de autorización persistente de Cloudflare (`cf_clearance`, «pre-clearance») está desactivada en nuestro sitio. De Cloudflare solo recibimos el resultado de la comprobación.

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (protección del servicio frente a abusos y spam); § 25, apdo. 2, n.º 2, TDDDG (estrictamente necesario para el servicio que usted solicita). No se pide consentimiento para ello; el aviso de cookies lo indica.
- Proveedor: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, EE. UU. Para la detección de bots, Cloudflare trata los datos por encargo nuestro conforme a su Data Processing Addendum. En la medida en que Cloudflare utiliza los mismos datos para mejorar su detección de bots, Cloudflare es responsable del tratamiento. A la transferencia a EE. UU. se aplica el apartado 14.
- Conservación por Cloudflare: solo el tiempo necesario para estos fines; Cloudflare no indica un plazo fijo.
<!-- endif -->

<!-- if:friendly -->
### Protección de los formularios contra bots (Friendly Captcha)

El registro, el restablecimiento de contraseña y el formulario de contacto están protegidos contra solicitudes automatizadas (bots) mediante Friendly Captcha. Friendly Captcha solo se carga en las páginas que contienen estos formularios y funciona sin cookies y sin seguimiento: su navegador resuelve en segundo plano un pequeño problema de cálculo cuyo resultado se comprueba al enviar. Para ello se transmite su dirección IP al servicio, donde se trata únicamente para la prevención de abusos (limitación de frecuencia) de forma abreviada o seudonimizada. De Friendly Captcha solo recibimos el resultado de la comprobación.

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (protección del servicio frente a abusos y spam); § 25, apdo. 2, n.º 2, TDDDG (estrictamente necesario para el servicio que usted solicita, sin acceso a cookies). No se pide consentimiento para ello; el aviso de cookies lo indica.
- Proveedor: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Alemania. El tratamiento se realiza por encargo nuestro conforme a un contrato de encargo del tratamiento en servidores dentro de la UE; no se produce ninguna transferencia a un tercer país.
- Conservación: solo el tiempo necesario para la prevención de abusos.
<!-- endif -->

## 4. Registro y cuenta

Para una cuenta tratamos: dirección de correo electrónico, contraseña (solo como hash), idioma y región elegidos, y el momento del registro, de la confirmación del correo y del último inicio de sesión. Para las sesiones iniciadas guardamos un identificador de sesión, su caducidad y el identificador del navegador.

Para evitar el abuso del currículum gratuito, al registrarse guardamos un hash no reversible de su dirección IP, formado con una clave secreta. No guardamos la dirección IP en sí. El hash se elimina tras [12 horas].

- Base jurídica: art. 6, apdo. 1, letra b), RGPD (contrato); para el hash de la IP, art. 6, apdo. 1, letra f), RGPD (protección frente a abusos).
- Conservación: hasta la eliminación de la cuenta, véase el apartado 15.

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

## 6. Currículums, datos de facturación y archivos

Tratamos los contenidos que usted guarda en el servicio:

- Currículums: los datos que usted introduce o que hace tomar de un documento subido, es decir, nombre, denominación profesional, datos de contacto (dirección de correo electrónico, teléfono, lugar de residencia, sitio web, dirección de LinkedIn), texto de perfil, trayectoria profesional, formación, conocimientos, idiomas y otros datos, así como el diseño elegido.
- Archivos: una foto subida y los archivos PDF generados. Un documento PDF subido (p. ej. su currículum anterior) solo lo leemos; no guardamos el archivo en sí.
- Datos de facturación: empresa, nombre y dirección, en la medida en que usted los guarde en el perfil para sus facturas.

Los archivos se guardan en un almacenamiento no público y solo se le entregan a usted como titular de la cuenta con sesión iniciada.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Conservación: hasta la eliminación del currículum o de la cuenta.

**Datos especialmente protegidos.** Un currículum puede contener datos de los que se desprendan, por ejemplo, la salud, la religión, el origen o la afiliación sindical (art. 9 RGPD); también una foto puede permitir tales deducciones. Estos datos nunca son necesarios. Introdúzcalos solo si así lo desea. Los tratamos exclusivamente para crear y guardar su currículum.

- Base jurídica: [art. 9, apdo. 2, letra a), RGPD (consentimiento). Revisar jurídicamente si para ello debe recabarse en el servicio un consentimiento explícito.]

Sobre los datos personales de terceros en sus contenidos, véase el apartado 19.

## 7. Tratamiento con inteligencia artificial

Para crear un currículum a partir de sus notas o de un documento subido y para reformular secciones concretas a petición suya, enviamos los contenidos necesarios a un proveedor de IA: sus notas, el texto de un documento PDF subido y los datos de la sección correspondiente de su currículum. Entre ellos figuran su nombre y los datos de contacto y demás datos que consten en esos textos. No enviamos su foto al proveedor de IA. El proveedor trata los datos por encargo nuestro y no puede utilizarlos para entrenar sus modelos.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD; para los datos especialmente protegidos, véase el apartado 6.
- Proveedor: [Anthropic, PBC, EE. UU. / Anthropic Ireland Limited, Irlanda] [y/o OpenAI Ireland Limited, Irlanda]. <!-- Indicar el proveedor realmente utilizado; se elige en el código con AI_PROVIDER. -->
- Conservación por el proveedor: [según contrato, p. ej. hasta 30 días para la detección de abusos].
- La IA solo redacta textos a petición suya. Revise el resultado antes de utilizar el currículum. No se toman decisiones automatizadas sobre personas.

## 8. Pagos

Los pagos los tramita Stripe. Usted introduce los datos de pago (p. ej. el número de tarjeta) directamente en Stripe; nosotros no los recibimos ni los guardamos. Transmitimos a Stripe su dirección de correo electrónico y los datos del pedido, y guardamos el número de cliente de Stripe, los pedidos, el estado de la suscripción y las facturas. Stripe trata parte de los datos bajo su propia responsabilidad, por ejemplo para la prevención del fraude y para cumplir sus propias obligaciones legales.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD; para la conservación de facturas, art. 6, apdo. 1, letra c), RGPD en relación con el § 147 AO y el § 257 HGB.
- Proveedor: Stripe Payments Europe, Limited, Irlanda.
- Conservación: facturas y justificantes contables [8 o 10 años] conforme a los plazos legales de conservación.

## 9. Correos electrónicos

Enviamos los correos necesarios para el servicio: confirmación de la dirección de correo, restablecimiento de la contraseña, avisos sobre la suscripción y los pagos, y recordatorios antes de eliminar la cuenta y los contenidos. No enviamos publicidad por correo electrónico sin su consentimiento específico.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD.
- Proveedor: [PROVEEDOR DE CORREO, SEDE].

## 10. Formulario de soporte y contacto

Cuando nos escribe mediante el formulario de soporte o por correo electrónico, tratamos el nombre (opcional), la dirección de correo electrónico, el tema, el mensaje, el idioma y, si ha iniciado sesión, la vinculación con su cuenta. Como protección frente a abusos, el número de mensajes por dirección IP está limitado.

- Base jurídica: art. 6, apdo. 1, letra b), RGPD para consultas relativas a un contrato; en los demás casos, art. 6, apdo. 1, letra f), RGPD (respuesta a consultas).
- Conservación: 12 meses desde la recepción del mensaje; los mensajes vinculados a una cuenta, a más tardar al eliminarse la cuenta.

## 11. Cookies y almacenamiento local

Las entradas técnicamente necesarias se establecen sin consentimiento (§ 25, apdo. 2, n.º 2, TDDDG; art. 6, apdo. 1, letra f), RGPD). Todas las demás, solo si usted ha aceptado en el aviso de cookies (§ 25, apdo. 1, TDDDG; art. 6, apdo. 1, letra a), RGPD).

| Nombre | Tipo | Finalidad | Duración | Consentimiento |
|---|---|---|---|---|
| `session` | cookie | mantiene su sesión iniciada | 30 días | no, necesaria |
| `oauth_state` | cookie | protege el inicio de sesión con Google | 10 minutos | no, necesaria |
| `NEXT_LOCALE` | cookie | recuerda el idioma elegido | [1 año] | no, necesaria |
| `xp-analytics-consent`, `xp-referral-consent` | almacenamiento local | recuerdan su elección en el aviso de cookies y cuándo la hizo | 12 meses; después volvemos a preguntar | no, necesarias |
| [ajuste claro/oscuro] | almacenamiento local | recuerda la apariencia | hasta que lo borre | no, necesaria |
| `ref` | cookie | recuerda el enlace de recomendación por el que ha llegado | 30 días | sí |
| `_ga`, `_ga_*` | cookie | Google Analytics | hasta 2 años | sí |

Puede cambiar su elección en cualquier momento en «Ajustes de cookies» en el pie de página.

## 12. Google Analytics

Solo con su consentimiento utilizamos Google Analytics 4 para entender cómo se usa el sitio web. Se instalan cookies y se transmiten a Google datos de uso (páginas visitadas, ubicación aproximada, datos del dispositivo y del navegador, dirección IP abreviada). Sin consentimiento, el script de análisis no se carga. Si retira el consentimiento, detenemos la medición y eliminamos las cookies de Analytics de este sitio web.

- Base jurídica: art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG.
- Proveedor: Google Ireland Limited, Irlanda.
- Conservación por Google: [2 / 14 meses según el ajuste de Analytics].
<!-- Suprimir este apartado si no se utiliza Google Analytics (sin id de medición). -->

## 13. Enlaces de recomendación

Si llega a nosotros a través de un enlace de recomendación (`?ref=…`), mantenemos el código en la memoria de su navegador durante la visita y, si se registra, lo guardamos en su cuenta para poder atribuir la recomendación. Solo con su consentimiento guardamos además el código en una cookie durante 30 días para que también cuente en una visita posterior. Quien recomienda conoce [solo el número de registros y de clientes de pago conseguidos, no su identidad].

- Base jurídica: art. 6, apdo. 1, letra f), RGPD (atribución de recomendaciones); para la cookie, art. 6, apdo. 1, letra a), RGPD; § 25, apdo. 1, TDDDG.

## 14. Destinatarios y transferencias a terceros países

Recurrimos a los proveedores indicados en los apartados 3 a 12. Con los proveedores que tratan datos por encargo nuestro existen contratos de encargo del tratamiento conforme al art. 28 RGPD.

Algunos proveedores o sociedades de su grupo tienen su sede en EE. UU. (Google, Stripe, [proveedor de IA], [proveedor de correo]). Basamos las transferencias a ese país en la decisión de adecuación de la Comisión Europea sobre el Marco de Privacidad de Datos UE-EE. UU., cuando el destinatario está certificado, y en los demás casos en las cláusulas contractuales tipo de la Comisión Europea (art. 46, apdo. 2, letra c), RGPD). Puede solicitar una copia de las garantías.

Para las notificaciones internas sobre nuevos registros y pagos utilizamos el servicio de mensajería Telegram (Telegram FZ-LLC, Dubái, Emiratos Árabes Unidos). Solo le transmitimos el identificador interno de la cuenta y el importe del pago, sin nombres ni direcciones de correo electrónico. Base jurídica: art. 6, apdo. 1, letra f), RGPD (conocimiento inmediato de las operaciones); base de la transferencia: [cláusulas contractuales tipo / por aclarar].
<!-- Suprimir este párrafo si no hay notificaciones de Telegram configuradas (TELEGRAM_BOT_TOKEN sin definir). -->

Aparte de ello, solo comunicamos datos cuando estamos legalmente obligados o cuando es necesario para hacer valer reclamaciones.

## 15. Conservación y eliminación

- **Cuenta con suscripción:** los datos se conservan mientras la suscripción esté activa. 30 días después de su finalización se eliminan la cuenta, los currículums y los archivos. Antes enviamos un recordatorio por correo electrónico.
- **Cuenta sin suscripción:** tras 6 meses sin iniciar sesión enviamos un aviso. Si no inicia sesión en un plazo de 30 días, se eliminan la cuenta, los currículums y los archivos.
- **Eliminación por usted:** puede eliminar currículums concretos, mientras aún no se hayan descargado, y toda su cuenta en cualquier momento. Una suscripción en curso debe cancelarse antes.
- **Facturas:** se conservan durante el plazo legal de conservación, pero tras eliminar la cuenta ya no están vinculadas a ninguna cuenta, y después se eliminan (en nuestros sistemas, a los 10 años). El registro de cliente en Stripe (correo electrónico, nombre, dirección) lo eliminamos junto con la cuenta; Stripe conserva las facturas emitidas conforme a sus obligaciones legales.
- **Sesiones:** caducan a los 30 días. Los enlaces de confirmación del correo son válidos durante 48 horas.
- **Copias de seguridad:** se sobrescriben tras [7 días].

## 16. Sus derechos

Tiene derecho de acceso (art. 15 RGPD), rectificación (art. 16), supresión (art. 17), limitación del tratamiento (art. 18), portabilidad de los datos (art. 20) y oposición a los tratamientos basados en intereses legítimos (art. 21). Puede retirar un consentimiento en cualquier momento con efectos para el futuro (art. 7, apdo. 3).

Escríbanos a [CORREO DE PRIVACIDAD]. Respondemos en el plazo de un mes. Puede descargar usted mismo en cualquier momento una copia de sus datos guardados en un archivo JSON, en su perfil, en «Sus datos»; los archivos subidos los facilitamos previa solicitud.

## 17. Derecho a presentar una reclamación

Puede presentar una reclamación ante una autoridad de control de protección de datos (art. 77 RGPD), por ejemplo la competente para nosotros: [NOMBRE Y DIRECCIÓN DE LA AUTORIDAD DE PROTECCIÓN DE DATOS DEL ESTADO FEDERADO].

## 18. Obligación de facilitar datos, decisiones automatizadas

Para una cuenta es necesaria una dirección de correo electrónico; sin ella no podemos prestar el servicio. Todos los demás datos son voluntarios, salvo que se necesiten para su currículum. No se toman decisiones automatizadas, incluida la elaboración de perfiles, en el sentido del art. 22 RGPD.

## 19. Datos personales de terceros en sus contenidos

Un currículum puede contener datos de otras personas, por ejemplo los nombres y datos de contacto de personas de referencia o de antiguos superiores. Introduzca esos datos solo si las personas afectadas están de acuerdo y omita lo que no sea necesario para el currículum.

## 20. Cambios

Actualizamos esta política de privacidad cuando cambian el servicio o la situación jurídica. Se aplica la versión publicada aquí en cada momento.
