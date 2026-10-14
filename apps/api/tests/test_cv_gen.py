"""CV AI drafting (services/cv_gen.py) on the fake AI client — the three input paths produce valid CVs."""
from app.cv import CvData, Experience, Language, SkillGroup, normalise
from app.services import cv_gen


def test_generate_from_a_brief_fills_the_cv():
    cv = cv_gen.generate_from_brief("Product designer, 8 years, Northwind and Contoso.", "en")
    assert isinstance(cv, CvData)
    assert cv.full_name and cv.summary
    assert cv.experience and cv.experience[0].bullets      # jobs with achievements
    assert cv.education and cv.skills and cv.languages


def test_extract_from_a_document_returns_a_cv():
    cv = cv_gen.extract_from_document("Alex Morgan. Senior Product Designer at Northwind since 2021.", "en")
    assert cv.full_name and cv.experience


def test_draft_one_section_changes_only_that_section():
    cv = CvData(full_name="Sam Lee", email="sam@example.com", summary="Old profile.")
    out = cv_gen.draft_section(cv, "experience", notes="Designer at Northwind since 2021", language="en")
    assert out.experience                                   # the drafted section landed
    assert out.full_name == "Sam Lee" and out.email == "sam@example.com" and out.summary == "Old profile."
    assert not out.education                                # nothing outside the section was taken from the draft


def test_contact_cannot_be_drafted():
    import pytest
    with pytest.raises(ValueError):
        cv_gen.draft_section(CvData(), "contact", notes="x", language="en")


def test_normalise_drops_empty_rows():
    messy = CvData(
        experience=[Experience(), Experience(role="Designer", bullets=["Shipped X", " "])],
        skills=[SkillGroup(name="Empty", items=[" "]), SkillGroup(name="Tools", items=["Figma", ""])],
        languages=[Language(name=" "), Language(name="German")],
    )
    out = normalise(messy)
    assert [e.role for e in out.experience] == ["Designer"] and out.experience[0].bullets == ["Shipped X"]
    assert [(g.name, g.items) for g in out.skills] == [("Tools", ["Figma"])]
    assert [lang.name for lang in out.languages] == ["German"]


def test_a_model_answer_is_cut_to_the_storage_limits():
    from app.cv import CvDraft
    job = {"role": "R" * 500, "company": "", "location": "", "start": "", "end": "", "bullets": ["b" * 900, " "] + ["x"] * 20}
    draft = CvDraft(full_name="  Sam Lee ", title="", email="", phone="1" * 100, location="", website="", linkedin="",
                    summary="s" * 5000, experience=[job] * 30, education=[], skills=[{"name": "", "items": [" ", "Figma"]}],
                    languages=[{"name": " ", "level": "C1"}], extras=[])
    cv = draft.to_cv()
    assert cv.full_name == "Sam Lee" and cv.title is None and len(cv.phone) == 60 and len(cv.summary) == 2000
    assert len(cv.experience) == 20 and len(cv.experience[0].role) == 200
    assert len(cv.experience[0].bullets) == 8 and len(cv.experience[0].bullets[0]) == 400
    assert cv.skills[0].name is None and cv.skills[0].items == ["Figma"] and cv.languages == []
    CvData.model_validate(cv.model_dump())   # fits the storage schema
