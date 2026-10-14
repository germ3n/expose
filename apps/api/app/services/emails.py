"""Transactional mail templates per users.locale (de/en/es). Links use APP_BASE_URL (APP_DOMAIN placeholder)."""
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
        "de": ("Dein Konto wird bald gelöscht", "Hallo,\n\nwir haben dich seit {months} Monaten nicht gesehen. Dein Konto und alle Gästemappen werden am {date} gelöscht. Melde dich vorher an, um das Konto zu behalten:\n{link}"),
        "en": ("Your account will be deleted soon", "Hello,\n\nwe have not seen you for {months} months. Your account and all welcome books will be deleted on {date}. Log in before then to keep your account:\n{link}"),
        "es": ("Tu cuenta se eliminará pronto", "Hola,\n\nno te vemos desde hace {months} meses. Tu cuenta y todas las guías de bienvenida se eliminarán el {date}. Inicia sesión antes para conservarla:\n{link}"),
    },
    "subscription_ended": {
        "de": ("Dein Abo ist beendet", "Hallo,\n\ndein Abo ist beendet. Deine Gästemappen und Dateien bleiben bis zum {date} gespeichert und werden danach gelöscht. Lade sie bis dahin herunter oder reaktiviere dein Abo:\n{link}"),
        "en": ("Your subscription has ended", "Hello,\n\nyour subscription has ended. Your welcome books and files are kept until {date} and deleted afterwards. Download them until then or reactivate your subscription:\n{link}"),
        "es": ("Tu suscripción ha terminado", "Hola,\n\ntu suscripción ha terminado. Tus guías de bienvenida y archivos se conservan hasta el {date} y luego se eliminan. Descárgalas antes o reactiva tu suscripción:\n{link}"),
    },
    "subscription_deletion": {
        "de": ("Letzte Erinnerung: Daten werden gelöscht", "Hallo,\n\nam {date} werden deine Gästemappen und Dateien gelöscht. Jetzt herunterladen oder Abo reaktivieren:\n{link}"),
        "en": ("Last reminder: your data will be deleted", "Hello,\n\non {date} your welcome books and files will be deleted. Download them now or reactivate your subscription:\n{link}"),
        "es": ("Último aviso: se eliminarán tus datos", "Hola,\n\nel {date} se eliminarán tus guías de bienvenida y archivos. Descárgalas ahora o reactiva tu suscripción:\n{link}"),
    },
}


def render(kind: str, locale: str, **kw) -> tuple[str, str]:
    subject, body = _T[kind].get(locale, _T[kind]["en"])
    kw.setdefault("link", get_settings().app_base_url)
    kw.setdefault("brand", get_settings().app_name)
    return subject, body.format(**kw)
