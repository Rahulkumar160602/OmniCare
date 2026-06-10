from app.database import (
    SessionLocal
)

from app.models.consultation import (
    Consultation
)

from app.agents.formatter_agent import (
    generate_final_report
)

from app.rag.store_history import (
    store_history
)


def finalize_report(

    consultation_id,

    doctor_diagnosis,

    doctor_prescription,

    doctor_notes

):

    db = SessionLocal()

    try:

        consultation = (

            db.query(
                Consultation
            )

            .filter(
                Consultation.consultation_id
                == consultation_id
            )

            .first()

        )

        if not consultation:

            raise Exception(
                "Consultation Not Found"
            )

        report = generate_final_report(

            patient_id=
            consultation.patient_id,

            soap=
            consultation.soap_note,

            doctor_diagnosis=
            doctor_diagnosis,

            doctor_prescription=
            doctor_prescription,

            doctor_notes=
            doctor_notes

        )

        consultation.final_report = report

        consultation.doctor_diagnosis = (
            doctor_diagnosis
        )

        consultation.doctor_prescription = (
            doctor_prescription
        )

        consultation.doctor_notes = (
            doctor_notes
        )

        db.commit()

        # --------------------------------
        # Store Doctor Validated History
        # --------------------------------

        store_history(

            patient_id=
            consultation.patient_id,

            diagnosis=
            doctor_diagnosis,

            prescription=
            doctor_prescription,

            notes=
            doctor_notes

        )

        print(
            f"Doctor History Stored For {consultation.patient_id}"
        )

        return report

    finally:

        db.close()