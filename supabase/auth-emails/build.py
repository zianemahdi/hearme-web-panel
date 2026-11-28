# HearMe — modèles des e-mails de compte Supabase (Auth), en français.
# Même mise en page que les alertes (supabase/functions/email-send/template.ts).
# Génère un fichier HTML par modèle dans ./out/ + subjects.json.
# Les variables Go ({{ .ConfirmationURL }}, {{ .Token }}, …) sont gardées telles quelles.
import json, os, html

SITE = "https://gethearme.me/"
LOGO = "https://gethearme.me/icon-192.png"
F = "Arial,Helvetica,sans-serif"
INK, INK2, VIOLET, PAGE = "#161228", "#5f5878", "#6a4cf0", "#f4f2fb"
OTHER = ("EN : Email from HearMe about your account. · ES : Correo de HearMe sobre tu cuenta."
         "<br><span dir=\"rtl\" style=\"unicode-bidi:embed\">رسالة من HearMe بخصوص حسابك.</span>")


def page(kicker, title, intro, button=None, code=None, code_label="Ton code", after=None, why=""):
    blocks = []
    if code:
        blocks.append(f"""<tr><td style="padding:6px 28px 4px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:#f1edff;border-radius:12px;padding:16px;text-align:center">
<div style="font-family:{F};font-size:13px;color:{INK2};padding-bottom:6px">{code_label}</div>
<div style="font-family:{F};font-size:32px;font-weight:700;letter-spacing:8px;color:{VIOLET}">{code}</div>
</td></tr></table></td></tr>""")
    if button:
        label, url = button
        blocks.append(f"""<tr><td style="padding:18px 28px 0">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:{VIOLET};border-radius:12px">
<a href="{url}" style="display:inline-block;padding:14px 24px;font-family:{F};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">{label}</a>
</td></tr></table></td></tr>""")
    if after:
        blocks.append(f"""<tr><td style="padding:16px 28px 0;font-family:{F};font-size:14px;line-height:1.5;color:{INK2}">{after}</td></tr>""")
    body = "\n".join(blocks)
    return f"""<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>{html.escape(title)}</title></head>
<body style="margin:0;padding:0;background:{PAGE}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:{PAGE}">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%">
<tr><td style="background:#0d0b17;border-radius:16px 16px 0 0;padding:18px 28px">
<a href="{SITE}" style="text-decoration:none"><img src="{LOGO}" width="36" height="36" alt="HearMe" style="display:inline-block;vertical-align:middle;border:0;border-radius:9px"><span style="display:inline-block;vertical-align:middle;padding-left:10px;font-family:{F};font-size:20px;font-weight:700;color:#ffffff">HearMe</span></a>
</td></tr>
<tr><td style="height:4px;line-height:4px;font-size:0;background:#7c5cff;background-image:linear-gradient(90deg,#7c5cff,#c24df0)">&nbsp;</td></tr>
<tr><td style="background:#ffffff;padding:0 0 28px;border-radius:0 0 16px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td style="padding:26px 28px 0"><span style="display:inline-block;background:#f1edff;color:#5338d8;border-radius:999px;padding:5px 12px;font-family:{F};font-size:12px;font-weight:700;letter-spacing:.6px">{kicker}</span></td></tr>
<tr><td style="padding:14px 28px 0;font-family:{F};font-size:24px;font-weight:700;line-height:1.25;color:{INK}">{title}</td></tr>
<tr><td style="padding:10px 28px 12px;font-family:{F};font-size:16px;line-height:1.55;color:{INK2}">{intro}</td></tr>
{body}
</table></td></tr>
<tr><td style="padding:20px 28px 0;text-align:center;font-family:{F};font-size:12px;line-height:1.55;color:#8a84a3">{why}<br><a href="{SITE}" style="color:{INK};font-weight:700;text-decoration:none">gethearme.me</a></td></tr>
<tr><td style="padding:10px 28px 0;text-align:center;font-family:{F};font-size:11px;line-height:1.5;color:#a29dba">{OTHER}</td></tr>
</table></td></tr></table>
</body></html>"""


NOT_YOU = "Si tu n'es pas à l'origine de cette demande, ignore simplement cet e-mail : rien ne changera."

T = {
    "confirm-sign-up": ("Confirme ton adresse e-mail – HearMe", page(
        "BIENVENUE", "Confirme ton adresse e-mail",
        "Merci d'avoir créé ton compte HearMe. Appuie sur le bouton ci-dessous pour confirmer ton adresse e-mail et terminer l'inscription.",
        button=("Confirmer mon e-mail", "{{ .ConfirmationURL }}"),
        why="Tu reçois cet e-mail parce qu'un compte HearMe a été créé avec cette adresse. " + NOT_YOU)),
    "reset-password": ("Choisis un nouveau mot de passe – HearMe", page(
        "MOT DE PASSE", "Choisis un nouveau mot de passe",
        "Nous avons reçu une demande pour changer le mot de passe de ton compte HearMe. Appuie sur le bouton pour en choisir un nouveau.",
        button=("Choisir un nouveau mot de passe", "{{ .ConfirmationURL }}"),
        after="Ce lien ne marche qu'une fois et expire bientôt.",
        why=NOT_YOU)),
    "magic-link-or-otp": ("Ton lien de connexion HearMe", page(
        "CONNEXION", "Connecte-toi à HearMe",
        "Appuie sur le bouton pour te connecter, ou entre ce code dans HearMe.",
        code="{{ .Token }}", button=("Me connecter", "{{ .ConfirmationURL }}"),
        why=NOT_YOU)),
    "invite-user": ("Tu es invité sur HearMe", page(
        "INVITATION", "Tu es invité sur HearMe",
        "Un compte HearMe t'attend. Appuie sur le bouton pour l'activer et choisir ton mot de passe.",
        button=("Activer mon compte", "{{ .ConfirmationURL }}"),
        why="Si tu ne connais pas HearMe, ignore cet e-mail.")),
    "reauthentication": ("Ton code de confirmation HearMe", page(
        "CONFIRMATION", "Confirme que c'est bien toi",
        "Pour terminer cette action sensible sur ton compte HearMe, entre ce code dans l'application.",
        code="{{ .Token }}", why=NOT_YOU)),
    "change-email-address": ("Confirme ta nouvelle adresse e-mail – HearMe", page(
        "CHANGEMENT D'E-MAIL", "Confirme ta nouvelle adresse",
        "Entre ce code dans HearMe pour confirmer le changement d'adresse e-mail de ton compte : {{ .Email }} → {{ .NewEmail }}.",
        code="{{ .Token }}",
        why=NOT_YOU)),
}

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
os.makedirs(out, exist_ok=True)
subjects = {}
for slug, (subject, body) in T.items():
    open(os.path.join(out, slug + ".html"), "w", encoding="utf-8").write(body)
    subjects[slug] = subject
json.dump(subjects, open(os.path.join(out, "subjects.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", list(T))
