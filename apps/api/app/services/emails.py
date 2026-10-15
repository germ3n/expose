"""Transactional mail templates per users.locale (de/en; es for older accounts). Links use APP_BASE_URL (APP_DOMAIN placeholder)."""
from app.config import get_settings

_T = {
    "verify_email": {
        "de": ("Bitte bestätige deine E-Mail-Adresse", "Hallo,\n\nwillkommen bei {brand}! Bitte bestätige deine E-Mail-Adresse über diesen Link (gültig {hours} Stunden):\n{link}\n\nWar das nicht du? Dann ignoriere diese E-Mail."),
        "en": ("Please confirm your email address", "Hello,\n\nwelcome to {brand}! Please confirm your email address with this link (valid for {hours} hours):\n{link}\n\nIf this was not you, ignore this email."),
        "es": ("Confirma tu dirección de correo", "Hola,\n\n¡bienvenido a {brand}! Confirma tu dirección de correo con este enlace (válido {hours} horas):\n{link}\n\nSi no fuiste tú, ignora este correo."),
    },
    "password_reset": {
        "de": ("Passwort zurücksetzen", "Hallo,\n\nüber diesen Link kannst du ein neues Passwort setzen (gültig {minutes} Minuten):\n{link}\n\nWar das nicht du? Dann ignoriere diese E-Mail."),
        "en": ("Reset your password", "Hello,\n\nuse this link to set a new password (valid for {minutes} minutes):\n{link}\n\nIf this was not you, ignore this email."),
        "es": ("Restablecer contraseña", "Hola,\n\nusa este enlace para establecer una nueva contraseña (válido {minutes} minutos):\n{link}\n\nSi no fuiste tú, ignora este correo."),
    },
    "inactivity_warning": {
        "de": ("Dein Konto wird bald gelöscht", "Hallo,\n\nwir haben dich seit {months} Monaten nicht gesehen. Dein Konto und alle Exposés werden am {date} gelöscht. Melde dich vorher an, um das Konto zu behalten:\n{link}"),
        "en": ("Your account will be deleted soon", "Hello,\n\nwe have not seen you for {months} months. Your account and all exposés will be deleted on {date}. Log in before then to keep your account:\n{link}"),
        "es": ("Tu cuenta se eliminará pronto", "Hola,\n\nno te vemos desde hace {months} meses. Tu cuenta y todos los exposés se eliminarán el {date}. Inicia sesión antes para conservarla:\n{link}"),
    },
    "subscription_ended": {
        "de": ("Dein Abo ist beendet", "Hallo,\n\ndein Abo ist beendet. Deine Exposés und Dateien bleiben bis zum {date} gespeichert und werden danach gelöscht. Lade sie bis dahin herunter oder reaktiviere dein Abo:\n{link}"),
        "en": ("Your subscription has ended", "Hello,\n\nyour subscription has ended. Your exposés and files are kept until {date} and deleted afterwards. Download them until then or reactivate your subscription:\n{link}"),
        "es": ("Tu suscripción ha terminado", "Hola,\n\ntu suscripción ha terminado. Tus exposés y archivos se conservan hasta el {date} y luego se eliminan. Descárgalos antes o reactiva tu suscripción:\n{link}"),
    },
    "subscription_deletion": {
        "de": ("Letzte Erinnerung: Daten werden gelöscht", "Hallo,\n\nam {date} werden deine Exposés und Dateien gelöscht. Jetzt herunterladen oder Abo reaktivieren:\n{link}"),
        "en": ("Last reminder: your data will be deleted", "Hello,\n\non {date} your exposés and files will be deleted. Download them now or reactivate your subscription:\n{link}"),
        "es": ("Último aviso: se eliminarán tus datos", "Hola,\n\nel {date} se eliminarán tus exposés y archivos. Descárgalos ahora o reactiva tu suscripción:\n{link}"),
    },
    "order_confirmation": {
        "de": ("Ihre Bestellung bei {brand}", "Guten Tag,\n\nvielen Dank für Ihre Bestellung. Hiermit bestätigen wir den Vertrag über: {item}.\n\nVor der Zahlung haben Sie erklärt:\n„{consent}“\n\nAllgemeine Geschäftsbedingungen: {terms}\nWiderrufsbelehrung: {withdrawal}\n\nDie Rechnung finden Sie in Ihrem Konto unter „Abo & Rechnungen“.\n\nMit freundlichen Grüßen\n{brand}"),
        "en": ("Your order at {brand}", "Hello,\n\nthank you for your order. We hereby confirm the contract for: {item}.\n\nBefore paying, you declared:\n\"{consent}\"\n\nTerms and conditions: {terms}\nRight of withdrawal: {withdrawal}\n\nYou find the invoice in your account under \"Plan & invoices\".\n\nKind regards\n{brand}"),
    },
    "cancellation_received": {
        "de": ("Eingangsbestätigung Ihrer Kündigung", "Guten Tag {name},\n\nwir haben Ihre Kündigung erhalten. Ihre Angaben:\n\nName: {name}\nE-Mail: {email}\nVertrag: {contract}\nArt: {type}\nGrund: {reason}\nEingegangen am: {when}\nVorgangsnummer: {ref}\n\n{end}\n\nMit freundlichen Grüßen\n{brand}"),
        "en": ("Confirmation of your cancellation", "Hello {name},\n\nwe have received your cancellation. Your details:\n\nName: {name}\nEmail: {email}\nContract: {contract}\nType: {type}\nReason: {reason}\nReceived on: {when}\nReference: {ref}\n\n{end}\n\nKind regards\n{brand}"),
    },
    "cancellation_end": {
        "de": ("", "Ihr Abo endet am {date}. Bis dahin können Sie es wie gewohnt nutzen. Haben Sie die Kündigung nicht selbst geschickt, können Sie sie im Konto unter „Abo & Rechnungen“ zurücknehmen."),
        "en": ("", "Your plan ends on {date}. You can keep using it until then. If you did not send this cancellation yourself, you can take it back in your account under \"Plan & invoices\"."),
    },
    "cancellation_end_unknown": {
        "de": ("", "Zu dieser E-Mail-Adresse haben wir kein laufendes Abo gefunden. Wir prüfen Ihre Kündigung und bestätigen Ihnen den Zeitpunkt, zu dem der Vertrag endet."),
        "en": ("", "We found no active plan for this email address. We will check your cancellation and confirm the date on which the contract ends."),
    },
    "cancellation_ordinary": {"de": ("", "ordentliche Kündigung zum nächstmöglichen Zeitpunkt"), "en": ("", "ordinary cancellation at the earliest possible date")},
    "cancellation_extraordinary": {"de": ("", "außerordentliche Kündigung"), "en": ("", "extraordinary cancellation (for cause)")},
}


def render(kind: str, locale: str, **kw) -> tuple[str, str]:
    subject, body = _T[kind].get(locale, _T[kind]["en"])
    kw.setdefault("link", get_settings().app_base_url)
    kw.setdefault("brand", get_settings().app_name)
    return subject.format(**kw), body.format(**kw)
