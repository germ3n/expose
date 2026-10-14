from sqlalchemy.orm import Session

from app.models import User
from app.repositories import users as users_repo
from app.schemas import ProfileOut, ProfilePatch


def to_out(db: Session, user: User) -> ProfileOut:
    p = users_repo.get_profile(db, user.id)
    return ProfileOut(locale=user.locale, region=user.region,  # type: ignore[arg-type]
                      company=p.company, name=p.name, address=p.address)


def patch(db: Session, user: User, body: ProfilePatch) -> ProfileOut:
    p = users_repo.get_profile(db, user.id)
    sent = body.model_fields_set
    for field in ("locale", "region"):
        if field in sent and getattr(body, field) is not None:
            setattr(user, field, getattr(body, field))
    for field in ("company", "name", "address"):
        if field in sent:
            setattr(p, field, getattr(body, field))
    db.commit()
    return to_out(db, user)
