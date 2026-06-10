from app.database import SessionLocal

from app.models.session import (
    Session
)

from app.models.consultation import (
    Consultation
)

from app.rag.store_report import (
    store_report
)


def save_consultation(
    patient_id,
    transcript,
    soap_note,
    ai_insights,
    validation
):

    db = SessionLocal()

    try:

        # -----------------------------
        # Patient Specific Session Count
        # -----------------------------

        previous_sessions = (
            db.query(
                Consultation
            )
            .filter(
                Consultation.patient_id
                == patient_id
            )
            .count()
        )

        session_number = (
            previous_sessions + 1
        )

        # -----------------------------
        # Create Session Table Entry
        # -----------------------------

        session = Session(
            patient_id=patient_id
        )

        db.add(session)

        db.commit()

        db.refresh(session)

        # -----------------------------
        # Create Consultation Record
        # -----------------------------

        consultation = Consultation(

            session_id=
            session.session_id,

            session_number=
            session_number,

            patient_id=
            patient_id,

            transcript=
            transcript,

            soap_note=
            soap_note,

            ai_insights=
            ai_insights,

            validation=
            validation

        )

        db.add(
            consultation
        )

        db.commit()

        db.refresh(
            consultation
        )

        # -----------------------------
        # Store Clinical Memory
        # -----------------------------

        clinical_memory = f"""
SOAP SUMMARY

{soap_note}
"""

        store_report(
            patient_id,
            clinical_memory
        )

        print(
            f"Patient {patient_id} -> Session {session_number} Stored"
        )

        return {

            "consultation_id":
            consultation.consultation_id,

            "session_id":
            session.session_id,

            "session_number":
            session_number

        }

    finally:

        db.close()