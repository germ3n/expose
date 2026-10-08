from sqlalchemy.orm import Session

from app.models import HouseStyle, User
from app.repositories import users as users_repo
from app.schemas import ProfileOut, ProfilePatch, StyleModel


def to_out(db: Session, user: User) -> ProfileOut:
    p = users_repo.get_profile(db, user.id)
    hs = users_repo.get_house_style(db, user.id)
    return ProfileOut(
        locale=user.locale, region=user.region,  # type: ignore[arg-type]
        company=p.company, name=p.name, phone=p.phone, email_public=p.email_public, website=p.website,
        address=p.address, imprint=p.imprint, brand_color=p.brand_color,
        logo_url="/api/profile/logo" if p.logo_key else None,
        photo_url="/api/profile/photo" if p.photo_key else None,
        house_style=StyleModel.model_validate(
            {"layout": hs.layout_style, "palette": hs.palette, "fonts": hs.font_pair}
        ) if hs else None,
    )


def patch(db: Session, user: User, body: ProfilePatch) -> ProfileOut:
    p = users_repo.get_profile(db, user.id)
    sent = body.model_fields_set
    for field in ("locale", "region"):
        if field in sent and getattr(body, field) is not None:
            setattr(user, field, getattr(body, field))
    for field in ("company", "name", "phone", "email_public", "website", "address", "imprint", "brand_color"):
        if field in sent:
            setattr(p, field, getattr(body, field))
    if "house_style" in sent:
        hs = users_repo.get_house_style(db, user.id)
        if body.house_style is None:
            if hs:
                db.delete(hs)
        else:
            st = body.house_style
            if hs is None:
                hs = HouseStyle(user_id=user.id, layout_style=st.layout, palette=st.palette.model_dump(), font_pair=st.fonts)
                db.add(hs)
            else:
                hs.layout_style, hs.palette, hs.font_pair = st.layout, st.palette.model_dump(), st.fonts
    db.commit()
    return to_out(db, user)
